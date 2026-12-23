# HTML question scraper for PadhoBadho

Use this adapter when an authorized question page uses regular static HTML classes rather than the structured Quiz JSON-LD supported by `scripts/scrape_questions.py`. Both adapters stage CSV for the same admin review flow; neither writes to the database.

## 1. Run the original sample locally (no dependencies)

From the project root:

```powershell
python scripts/scrape_html_questions.py --html scripts/question-source.example.html --config scripts/question-source.example.json --output questions-review.csv
python scripts/test_scrape_html_questions.py
```

The two sample questions are original demonstrations. The example `.invalid` source URL is deliberately not a real website. Do not use it as an actual remote source.

## 2. Configure one authorized page

Copy `scripts/question-source.example.json` to a local config. Record the source's actual HTTPS URL and redistribution permission. Inspect the source HTML and set the five class names: `block`, `question`, `option`, `answer`, `explanation` (optional). Use class names without a leading dot. Select the exact subject and topic names already present in the PadhoBadho library.

```powershell
python scripts/scrape_html_questions.py --url "https://your-authorized-site.example/questions" --config my-source.json --output questions-review-2.csv
```

The script uses the public HTML, checks robots.txt before requesting the page, waits at least 2 seconds, refuses redirects and does not bypass login or other restrictions. The config records your permission; it does not independently verify permission. Do not enable a commercial provider without its authorization to redistribute the content. If the provider supplies an authorized HTML export, you can use `--html` instead.

## 3. Publish through the admin panel

1. Create the subject/topic in **Subjects & Topics** if it does not exist.
2. Open `/admin/questions/bulk-upload` and select the generated CSV.
3. Click **Preview questions**, check every question, option, answer and source permission, and approve the batch.
4. Click **Publish approved questions**. The existing database question bank supplies practice and subject mock tests; the current mock engine selects up to 40 oldest questions, so a new question may not appear in every mock.

Keep the reviewed CSV as supporting evidence. The upgraded Question table records source URL, permission statement, reviewer ID and timestamp after publication; apply and verify the proposed schema migration before using this workflow. These fields do not independently prove editorial or redistribution permission. Review CSV as text or through the admin preview rather than opening untrusted content in a spreadsheet application that could execute cell formulas.

## Limits

- Text-only, four distinct options, explicit answer A-D or 1-4 (one-based). No guessed answers. Image-based, superscript/subscript and other visual questions are rejected. The adapter is intended for well-formed static HTML with explicit class markers, not a JavaScript-rendered app or a general crawler.
- Output matches the admin limits (100 questions, 750 KB per batch). Existing output files are never overwritten. Invalid rows are reported, and a non-zero exit status indicates rows were skipped or extraction failed. Review the report before importing.
- No official Testbook, Adda247 or PW adapter is enabled. Need an authorized source and representative HTML to configure and test each provider. Do not schedule unattended publication until question quality and source rights have been independently verified.
