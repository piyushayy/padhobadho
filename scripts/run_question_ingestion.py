"""Run configured question collectors and stage successful CSVs for admin review."""

import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile
from datetime import datetime, timezone
from pathlib import Path


def run_jobs(manifest, inbox):
    jobs = json.loads(manifest.read_text(encoding="utf-8-sig"))
    if not isinstance(jobs, list) or not jobs:
        raise ValueError("Manifest must contain a non-empty list of jobs")
    names = set()
    for job in jobs:
        if not isinstance(job, dict) or not isinstance(job.get("name"), str) or not re.fullmatch(r"[a-z0-9][a-z0-9-]{0,49}", job["name"]):
            raise ValueError("Each job needs a name of 1-50 lowercase letters, digits or hyphens")
        if job["name"] in names or job.get("adapter") not in ("jsonld", "html"):
            raise ValueError("Job names must be unique and adapter must be jsonld or html")
        if not isinstance(job.get("config"), str) or not job["config"].strip():
            raise ValueError("Each job needs a config path")
        if "htmlFile" in job and (job["adapter"] != "html" or not isinstance(job["htmlFile"], str) or not job["htmlFile"].strip()):
            raise ValueError("htmlFile is an optional path for the html adapter only")
        names.add(job["name"])

    inbox.mkdir(parents=True, exist_ok=True)
    reports = []
    scripts = Path(__file__).resolve().parent
    for job in jobs:
        report = {"name": job["name"], "status": "failed"}
        try:
            config = (manifest.parent / job["config"]).resolve()
            with tempfile.TemporaryDirectory(dir=inbox) as directory:
                output = Path(directory) / "batch.csv"
                command = [sys.executable, "-B"]
                if job["adapter"] == "jsonld":
                    command += [str(scripts / "scrape_questions.py"), str(config), str(output)]
                else:
                    command += [str(scripts / "scrape_html_questions.py"), "--config", str(config), "--output", str(output)]
                    if "htmlFile" in job:
                        command += ["--html", str((manifest.parent / job["htmlFile"]).resolve())]
                    else:
                        source = json.loads(config.read_text(encoding="utf-8-sig"))
                        command += ["--url", source["url"]]
                process = subprocess.run(command, capture_output=True, encoding="utf-8", errors="replace",
                                         env={**os.environ, "PYTHONIOENCODING": "utf-8"}, timeout=300)
                report["message"] = (process.stdout + process.stderr).strip()
                if process.returncode or not output.is_file():
                    raise ValueError("Collector did not complete successfully; no CSV staged")
                digest = hashlib.sha256(output.read_bytes()).hexdigest()
                destination = inbox / f"{job['name']}-{digest}.csv"
                # Publish the completed file atomically without replacing a prior reviewed batch.
                try:
                    if os.name == "nt":
                        output.rename(destination)  # Windows rename refuses an existing destination.
                    else:
                        os.link(output, destination)
                    report["status"] = "staged"
                except FileExistsError:
                    if hashlib.sha256(destination.read_bytes()).hexdigest() != digest:
                        raise ValueError("Existing batch differs from its filename hash; restore or move it before retrying")
                    report["status"] = "unchanged"
                report["batch"] = destination.name
        except (OSError, ValueError, KeyError, TypeError, subprocess.TimeoutExpired) as error:
            report["message"] = f"{report.get('message', '')}\n{error}".strip()
        reports.append(report)
        print(f"{report['name']}: {report['status']} {report.get('batch', '')}\n{report.get('message', '')}")

    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S%fZ")
    with (inbox / f"run-{stamp}.json").open("x", encoding="utf-8") as file:
        json.dump(reports, file, ensure_ascii=False, indent=2)
    return reports


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest", type=Path)
    parser.add_argument("--inbox", type=Path, required=True)
    args = parser.parse_args()
    try:
        reports = run_jobs(args.manifest.resolve(), args.inbox.resolve())
        return int(any(report["status"] == "failed" for report in reports))
    except (OSError, ValueError) as error:
        print(f"Ingestion failed: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
