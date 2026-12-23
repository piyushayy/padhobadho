"""Stage explicitly authorized, single-answer Quiz JSON-LD pages as PadhoBadho CSV."""

import argparse
import csv
import hashlib
import io
import json
import sys
import time
from html.parser import HTMLParser
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener
from urllib.robotparser import RobotFileParser

AGENT = "PadhoBadhoImporter"
MAX_BYTES = 2_000_000
FIELDS = ("subject", "topic", "difficulty", "question", "option1", "option2",
          "option3", "option4", "correctOption", "explanation", "sourceUrl", "sourcePermission")


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def read_response(url):
    with build_opener(NoRedirect()).open(Request(url, headers={"User-Agent": AGENT}), timeout=20) as response:
        data = response.read(MAX_BYTES + 1)
        if len(data) > MAX_BYTES:
            raise ValueError("Response exceeds 2 MB")
        return data.decode(response.headers.get_content_charset() or "utf-8")


def fetch(url, robots_cache):
    parts = urlsplit(url)
    origin = f"{parts.scheme}://{parts.netloc}"
    if origin not in robots_cache:
        robots = RobotFileParser()
        try:
            rules = read_response(f"{origin}/robots.txt").splitlines()
            # shortcut: urllib.robotparser does not support wildcard paths; reject until supported.
            for line in rules:
                directive, _, path = line.split("#", 1)[0].partition(":")
                if directive.strip().lower() in {"allow", "disallow"} and ("*" in path or "$" in path):
                    raise ValueError("Robots rules use unsupported wildcard syntax; use an authorized export instead")
            robots.parse(rules)
        except HTTPError as exc:
            if exc.code not in (404, 410):
                raise
            robots.parse([])
        robots_cache[origin] = robots
    robots = robots_cache[origin]
    if not robots.can_fetch(AGENT, url):
        raise ValueError("Blocked by robots.txt")
    rate = robots.request_rate(AGENT)
    time.sleep(max(2, robots.crawl_delay(AGENT) or 0, rate.seconds / rate.requests if rate and rate.requests else 0))
    return read_response(url)


class JsonLD(HTMLParser):
    def __init__(self):
        super().__init__()
        self.blocks = []
        self.capture = False

    def handle_starttag(self, tag, attrs):
        if tag == "script" and dict(attrs).get("type") == "application/ld+json":
            self.capture = True
            self.blocks.append("")

    def handle_data(self, data):
        if self.capture:
            self.blocks[-1] += data

    def handle_endtag(self, tag):
        if tag == "script":
            self.capture = False


def nodes_of_type(node, kind):
    if isinstance(node, dict):
        types = node.get("@type", [])
        if types == kind or isinstance(types, list) and kind in types:
            yield node
        for value in node.values():
            yield from nodes_of_type(value, kind)
    elif isinstance(node, list):
        for value in node:
            yield from nodes_of_type(value, kind)


def clean(value):
    return value.strip() if isinstance(value, str) else ""


def answer_text(answer):
    return clean(answer.get("text")) if isinstance(answer, dict) else ""


def extract(html, source):
    parser = JsonLD()
    parser.feed(html)
    rows = []
    skipped = 0
    for block in parser.blocks:
        try:
            data = json.loads(block)
        except json.JSONDecodeError:
            print(f"Warning: malformed JSON-LD block in {source['url']}", file=sys.stderr)
            continue
        # shortcut: inline Quiz/Question JSON-LD only, add adapters for authorized custom markup or linked nodes.
        quizzes = nodes_of_type(data, "Quiz")
        for question in (q for quiz in quizzes for q in nodes_of_type(quiz.get("hasPart"), "Question")):
            content = clean(question.get("text")) or clean(question.get("name"))
            accepted = question.get("acceptedAnswer")
            if isinstance(accepted, list) and len(accepted) == 1:
                accepted = accepted[0]
            correct = answer_text(accepted)
            suggested = question.get("suggestedAnswer", [])
            wrong = [answer_text(a) for a in suggested] if isinstance(suggested, list) else []
            options = [correct, *wrong]
            if not content or len(options) != 4 or not all(options) or len({o.casefold() for o in options}) != 4:
                skipped += 1
                continue
            # Keep answer positions varied without changing them between repeated runs.
            options.sort(key=lambda option: hashlib.sha256(f"{content}\0{option}".encode()).digest())
            rows.append({
                "subject": source["subject"], "topic": source["topic"], "difficulty": source["difficulty"],
                "question": content, **{f"option{i+1}": option for i, option in enumerate(options)},
                "correctOption": "ABCD"[options.index(correct)], "explanation": "",
                "sourceUrl": source["url"], "sourcePermission": source["permission"],
            })
    return rows, skipped


def collect(config_path):
    sources = json.loads(config_path.read_text(encoding="utf-8-sig"))
    if not isinstance(sources, list) or not sources:
        raise ValueError("Config must be a non-empty list of sources")
    unique = {}
    robots_cache = {}
    for source in sources:
        if not isinstance(source, dict) or not all(clean(source.get(k)) for k in ("url", "subject", "topic", "difficulty", "permission")):
            raise ValueError("Each source needs url, subject, topic, difficulty and permission")
        parts = urlsplit(source["url"])
        if parts.scheme != "https" or not parts.hostname or parts.username or parts.password or parts.fragment:
            raise ValueError("Use an explicit HTTPS URL without credentials or fragments")
        if source["difficulty"] not in ("EASY", "MEDIUM", "HARD"):
            raise ValueError("Difficulty must be EASY, MEDIUM or HARD")
        if "htmlFile" in source:
            with (config_path.parent / source["htmlFile"]).open("rb") as file:
                html = file.read(MAX_BYTES + 1)
            if len(html) > MAX_BYTES:
                raise ValueError("HTML file exceeds 2 MB")
            html = html.decode("utf-8-sig")
        else:
            html = fetch(source["url"], robots_cache)
        rows, skipped = extract(html, source)
        print(f"{source['url']}: {len(rows)} candidates, {skipped} unsupported questions skipped")
        if not rows:
            raise ValueError("No supported four-option questions found; a source-specific adapter may be needed")
        for row in rows:
            key = tuple(row[k].casefold() for k in ("subject", "topic", "question"))
            if key in unique:
                previous = unique[key]
                if any(previous[k] != row[k] for k in ("option1", "option2", "option3", "option4", "correctOption")):
                    raise ValueError(f"Conflicting duplicate: {row['question']}")
            else:
                unique[key] = row
    return list(unique.values())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("config", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    try:
        rows = collect(args.config)
        if len(rows) > 100:
            raise ValueError("Split sources into batches of at most 100 questions")
        # Validate output size before creating the file; never overwrite a reviewed batch.
        buffer = io.StringIO(newline="")
        writer = csv.DictWriter(buffer, fieldnames=FIELDS)
        writer.writeheader()
        writer.writerows(rows)
        data = buffer.getvalue().encode("utf-8")
        if len(data) > 750_000:
            raise ValueError("CSV exceeds 750 KB; split the batch")
        with args.output.open("xb") as file:
            file.write(data)
        print(f"Staged {len(rows)} unique questions in {args.output}. Review before uploading; no database writes.")
    except (OSError, ValueError, TypeError, KeyError) as exc:
        sys.exit(f"Import staging failed: {exc}")


if __name__ == "__main__":
    main()
