import csv
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from run_question_ingestion import run_jobs


ROOT = Path(__file__).resolve().parent
MANIFEST = ROOT / "ingestion-jobs.example.json"


class IngestionTest(unittest.TestCase):
    def test_both_adapters_repeat_without_duplicate_batches(self):
        with tempfile.TemporaryDirectory() as directory:
            inbox = Path(directory)
            first = run_jobs(MANIFEST, inbox)
            self.assertEqual([r["status"] for r in first], ["staged", "staged"])
            batches = {p.name: p.read_bytes() for p in inbox.glob("*.csv")}
            self.assertEqual(len(batches), 2)
            for name in batches:
                with (inbox / name).open(encoding="utf-8", newline="") as file:
                    self.assertEqual(len(list(csv.DictReader(file))), 2)
            second = run_jobs(MANIFEST, inbox)
            self.assertEqual([r["status"] for r in second], ["unchanged", "unchanged"])
            self.assertEqual({p.name: p.read_bytes() for p in inbox.glob("*.csv")}, batches)
            self.assertEqual(len(list(inbox.glob("run-*.json"))), 2)

    def test_failed_job_does_not_stage_partial_csv_or_block_other_jobs(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            source = root / "partial.html"
            source.write_text((ROOT / "question-source.example.html").read_text(encoding="utf-8").replace('>B</p>', '>Unknown</p>'), encoding="utf-8")
            manifest = root / "jobs.json"
            manifest.write_text(json.dumps([
                {"name": "partial", "adapter": "html", "config": str(ROOT / "question-source.example.json"), "htmlFile": str(source)},
                {"name": "valid", "adapter": "jsonld", "config": str(ROOT / "fixtures/question-sources.json")},
            ]), encoding="utf-8")
            inbox = root / "inbox"
            process = subprocess.run([sys.executable, "-B", str(ROOT / "run_question_ingestion.py"), str(manifest), "--inbox", str(inbox)], capture_output=True)
            self.assertEqual(process.returncode, 1)
            self.assertEqual(len(list(inbox.glob("valid-*.csv"))), 1)
            self.assertEqual(list(inbox.glob("partial-*.csv")), [])
            report = json.loads(next(inbox.glob("run-*.json")).read_text(encoding="utf-8"))
            self.assertEqual([r["status"] for r in report], ["failed", "staged"])

    def test_changed_existing_batch_is_not_overwritten(self):
        with tempfile.TemporaryDirectory() as directory:
            inbox = Path(directory)
            first = run_jobs(MANIFEST, inbox)
            batch = inbox / first[0]["batch"]
            batch.write_bytes(b"reviewed edits")
            second = run_jobs(MANIFEST, inbox)
            self.assertEqual([r["status"] for r in second], ["failed", "unchanged"])
            self.assertEqual(batch.read_bytes(), b"reviewed edits")


if __name__ == "__main__":
    unittest.main()
