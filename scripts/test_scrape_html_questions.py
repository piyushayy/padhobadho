import json
import unittest
from pathlib import Path
from unittest.mock import patch

import scrape_html_questions as scraper

ROOT = Path(__file__).parent
CONFIG = json.loads((ROOT / "question-source.example.json").read_text(encoding="utf-8"))
HTML = (ROOT / "question-source.example.html").read_text(encoding="utf-8")


class HtmlScraperTest(unittest.TestCase):
    def test_valid_source(self):
        rows, errors = scraper.extract(HTML, CONFIG, CONFIG["url"])
        self.assertEqual(errors, [])
        self.assertEqual([r["correctOption"] for r in rows], ["B", "3"])
        self.assertEqual(rows[0]["option2"], "Stack")
        self.assertEqual(rows[0]["sourceUrl"], CONFIG["url"])
        self.assertEqual(rows[0]["sourcePermission"], CONFIG["permission"])

    def test_invalid_answer_and_image(self):
        rows, errors = scraper.extract(HTML.replace('>B</p>', '>Unknown</p>').replace('>3</p>', '><img src="diagram.png">3</p>'), CONFIG, CONFIG["url"])
        self.assertEqual(rows, [])
        self.assertEqual(len(errors), 2)

    def test_duplicate_and_missing_content(self):
        rows, errors = scraper.extract(HTML + HTML, CONFIG, CONFIG["url"])
        self.assertEqual(len(rows), 2)
        self.assertEqual(len(errors), 2)
        self.assertEqual(scraper.extract("<p>No questions</p>", CONFIG, CONFIG["url"])[0], [])

    def test_robots_blocks_before_page_request(self):
        with patch.object(scraper, "fetch", return_value="User-agent: *\nDisallow: /") as fetch:
            with self.assertRaisesRegex(ValueError, "does not permit"):
                scraper.fetch_authorized_page("https://example.invalid/questions")
            self.assertEqual(fetch.call_count, 1)


if __name__ == "__main__":
    unittest.main()
