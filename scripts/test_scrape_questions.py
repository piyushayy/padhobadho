import csv
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from scrape_questions import collect, extract, fetch


FIXTURE = Path(__file__).parent / "fixtures/question-sources.json"


class ScraperTest(unittest.TestCase):
    def test_fixture_and_answer_mapping(self):
        rows = collect(FIXTURE)
        self.assertEqual(len(rows), 2)
        self.assertEqual([r[f"option{'ABCD'.index(r['correctOption']) + 1}"] for r in rows], ["126", "₹105"])
        self.assertEqual(collect(FIXTURE), rows)

    def test_unsupported_question_is_skipped(self):
        source = json.loads(FIXTURE.read_text())[0]
        html = '<script type="application/ld+json">{"@type":"Quiz","hasPart":[{"@type":"Question","name":"Missing options","acceptedAnswer":{"text":"Yes"}}]}</script>'
        self.assertEqual(extract(html, source), ([], 1))

    def test_ordinary_qa_thread_is_not_a_quiz(self):
        source = json.loads(FIXTURE.read_text())[0]
        html = (FIXTURE.parent / "question-source.html").read_text(encoding="utf-8").replace('"Quiz"', '"QAPage"')
        self.assertEqual(extract(html, source), ([], 0))

    def test_robots_disallow(self):
        with patch("scrape_questions.read_response", return_value="User-agent: *\nDisallow: /private") as request:
            with self.assertRaisesRegex(ValueError, "robots.txt"):
                fetch("https://example.invalid/private", {})
            request.assert_called_once_with("https://example.invalid/robots.txt")

    def test_robots_wildcard_rules_fail_closed(self):
        with patch("scrape_questions.read_response", return_value="User-agent: *\nDisallow: /private/*") as request:
            with self.assertRaisesRegex(ValueError, "wildcard"):
                fetch("https://example.invalid/private/page", {})
            request.assert_called_once_with("https://example.invalid/robots.txt")

    def test_cli_creates_csv_and_refuses_overwrite(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory) / "questions.csv"
            command = [sys.executable, str(FIXTURE.parent.parent / "scrape_questions.py"), str(FIXTURE), str(output)]
            subprocess.run(command, check=True, capture_output=True)
            before = output.read_bytes()
            with output.open(encoding="utf-8", newline="") as file:
                rows = list(csv.DictReader(file))
            self.assertEqual(len(rows), 2)
            self.assertIn("₹45 and a pen", rows[1]["question"])
            self.assertNotEqual(subprocess.run(command, capture_output=True).returncode, 0)
            self.assertEqual(output.read_bytes(), before)


if __name__ == "__main__":
    unittest.main()
