"""Extract four-option, text-only MCQs from an authorized static HTML source."""
import argparse
import csv
import io
import json
import re
import sys
import time
from html.parser import HTMLParser
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener
from urllib.robotparser import RobotFileParser

MAX_BYTES = 2 * 1024 * 1024
AGENT = "PadhoBadhoQuestionImporter/1.0"
VOID = set("area base br col embed hr img input link meta param source track wbr".split())


# shortcut: class-based, well-formed static HTML only; use a browser adapter for rendered or malformed pages.
class HTML(HTMLParser):
    def __init__(self):
        super().__init__()
        self.root = ("root", set(), [])
        self.stack = [self.root]

    def handle_starttag(self, tag, attrs):
        node = (tag, set((dict(attrs).get("class") or "").split()), [])
        self.stack[-1][2].append(node)
        if tag not in VOID:
            if len(self.stack) >= 100:
                raise ValueError("HTML nesting exceeds the supported limit")
            self.stack.append(node)

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in VOID:
            self.handle_endtag(tag)

    def handle_endtag(self, tag):
        for i in range(len(self.stack) - 1, 0, -1):
            if self.stack[i][0] == tag:
                del self.stack[i:]
                break

    def handle_data(self, data):
        self.stack[-1][2].append(data)


def descendants(node):
    for child in node[2]:
        if not isinstance(child, str) and child[0] not in {"script", "style", "template"}:
            yield child
            yield from descendants(child)


def content(node):
    parts = [child if isinstance(child, str) else f" {content(child)} " if child[0] in {"br", "p", "div", "li"} else content(child)
             for child in node[2]
             if isinstance(child, str) or child[0] not in {"script", "style", "template"}]
    return " ".join("".join(parts).split())


def extract(html, config, source):
    for key in ("subject", "topic", "permission", "block", "question", "option", "answer"):
        if not isinstance(config.get(key), str) or not config[key].strip():
            raise ValueError(f"Source configuration needs a non-empty {key}")
    classes = [config[k] for k in ("block", "question", "option", "answer")]
    if config.get("explanation"):
        classes.append(config["explanation"])
    if any(not isinstance(name, str) or not name or name.startswith(".") or any(c.isspace() for c in name) for name in classes) or len(set(classes)) != len(classes):
        raise ValueError("Use distinct single HTML class names (without a leading dot)")
    difficulty = config.get("difficulty", "MEDIUM")
    if difficulty not in {"EASY", "MEDIUM", "HARD"}:
        raise ValueError("Invalid configured difficulty")

    parser = HTML()
    parser.feed(html)
    parser.close()
    rows, errors, seen = [], [], set()
    for number, block in enumerate((n for n in descendants(parser.root) if config["block"] in n[1]), 1):
        nodes = list(descendants(block))
        def fields(key):
            return [content(n) for n in nodes if config.get(key) in n[1]]
        question, options, answers, explanation = (fields(k) for k in ("question", "option", "answer", "explanation"))
        if any(n[0] in {"img", "svg", "math", "canvas", "video", "sup", "sub", "table", "audio"} for n in nodes):
            errors.append(f"Question {number}: unsupported visual or mathematical markup")
            continue
        if len(question) != 1 or not question[0] or len(options) != 4 or not all(options) or len({o.casefold() for o in options}) != 4:
            errors.append(f"Question {number}: expected one question and four distinct options")
            continue
        answer = answers[0].upper() if len(answers) == 1 else ""
        if not re.fullmatch(r"[A-D1-4]", answer) or len(explanation) > 1:
            errors.append(f"Question {number}: expected one answer (A-D or 1-4) and at most one explanation")
            continue
        if question[0].casefold() in seen:
            errors.append(f"Question {number}: duplicate question skipped")
            continue
        seen.add(question[0].casefold())
        rows.append(dict(subject=config["subject"], topic=config["topic"], difficulty=difficulty,
                         question=question[0], **{f"option{i+1}": value for i, value in enumerate(options)},
                         correctOption=answer, explanation=explanation[0] if explanation else "",
                         sourceUrl=source, sourcePermission=config["permission"]))
    if not rows and not errors:
        errors.append("No matching question blocks; check your source configuration")
    return rows, errors


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def fetch(url, expected_type):
    with build_opener(NoRedirect()).open(Request(url, headers={"User-Agent": AGENT}), timeout=20) as response:
        if response.headers.get_content_type() not in expected_type:
            raise ValueError("Unexpected response content type")
        body = response.read(MAX_BYTES + 1)
        if len(body) > MAX_BYTES:
            raise ValueError("Response exceeds 2 MB")
        return body.decode(response.headers.get_content_charset() or "utf-8")


def fetch_authorized_page(url):
    parsed = urlsplit(url)
    if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password:
        raise ValueError("Use an explicit HTTPS URL without credentials")
    robots_url = f"{parsed.scheme}://{parsed.netloc}/robots.txt"
    try:
        rules = fetch(robots_url, {"text/plain"})
    except HTTPError as error:
        if error.code not in {404, 410}:
            raise
        rules = ""
    # shortcut: Python's robots parser does not implement wildcard paths; reject such rules until supported.
    for line in rules.splitlines():
        directive, _, path = line.split("#", 1)[0].partition(":")
        if directive.strip().lower() in {"allow", "disallow"} and ("*" in path or "$" in path):
            raise ValueError("Robots rules use unsupported wildcard syntax; use an authorized export instead")
    robots = RobotFileParser()
    robots.parse(rules.splitlines())
    if not robots.can_fetch(AGENT, url):
        raise ValueError("Source robots.txt does not permit this request")
    rate = robots.request_rate(AGENT)
    time.sleep(max(2, robots.crawl_delay(AGENT) or 0, rate.seconds / rate.requests if rate and rate.requests else 0))
    return fetch(url, {"text/html", "application/xhtml+xml"})


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--html", type=Path, help="Authorized local HTML export")
    source.add_argument("--url", help="Authorized public HTTPS page")
    parser.add_argument("--config", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    try:
        config = json.loads(args.config.read_text(encoding="utf-8-sig"))
        if not isinstance(config, dict) or not isinstance(config.get("permission"), str) or not config["permission"].strip():
            raise ValueError("Document your source permission in the config before scraping")
        if args.output.exists():
            raise ValueError("Output already exists; choose a new filename")
        if args.html and args.html.stat().st_size > MAX_BYTES:
            raise ValueError("HTML exceeds 2 MB")
        source_url = config.get("url")
        if not isinstance(source_url, str):
            raise ValueError("Configure the authorized source HTTPS URL")
        if args.url and args.url != source_url:
            raise ValueError("Remote URL must match the configured authorized source URL")
        parsed = urlsplit(source_url)
        if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password or parsed.fragment:
            raise ValueError("Use a source HTTPS URL without credentials or fragments")
        html = args.html.read_text(encoding="utf-8-sig") if args.html else fetch_authorized_page(source_url)
        rows, errors = extract(html, config, source_url)
        for error in errors:
            print(error, file=sys.stderr)
        if rows:
            buffer = io.StringIO(newline="")
            writer = csv.DictWriter(buffer, fieldnames=list(rows[0]))
            writer.writeheader()
            writer.writerows(rows)
            data = buffer.getvalue().encode("utf-8")
            if len(rows) > 100 or len(data) > 750_000:
                raise ValueError("Split source into batches of at most 100 questions and 750 KB")
            with args.output.open("xb") as file:
                file.write(data)
            print(f"Extracted {len(rows)} questions to {args.output}. Review before publishing.")
        return 1 if errors else 0
    except (ValueError, OSError, TypeError, UnicodeError) as error:
        print(f"Scrape failed: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
