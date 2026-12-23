# Question ingestion — first working version

The ingestion worker stages MCQs locally. PadhoBadho's existing admin CSV workflow validates, previews and publishes the approved rows to the existing `Question` table. No new database, paid AI service or browser automation is required. An older database must be upgraded to the current question provenance schema before publishing; see [database migration guide](DATABASE_MIGRATION_GUIDE.md). The local collector itself needs no database.

## 1. Try the original offline fixture

From the repository root, with Python 3 installed:

```powershell
New-Item -ItemType Directory -Force question-batches
python scripts/scrape_questions.py scripts/fixtures/question-sources.json question-batches/demo.csv
```

The two original sample questions are not official PYQs. This command makes no network requests and does not write to the database. It refuses to overwrite an existing CSV; use another filename on subsequent runs.

## 2. Add an authorized source

Create a local `question-batches/sources.json`, using this structure. Replace the example URL, taxonomy, difficulty and permission details with verified values. The example domain is intentionally not a live source.

```json
[
  {
    "url": "https://example.invalid/your-owned-quiz",
    "subject": "General Test (CUET)",
    "topic": "Arithmetic",
    "difficulty": "EASY",
    "permission": "Record the applicable license or written permission to republish here"
  }
]
```

Run a new staging batch:

```powershell
$batch = Get-Date -Format 'yyyyMMdd-HHmmss'
python scripts/scrape_questions.py question-batches/sources.json "question-batches/$batch.csv"
```

Multiple explicitly authorized URLs may appear in the same list. The collector fetches only those URLs and robots.txt, does not follow redirects, does not sign in or bypass access controls, and observes robots.txt rules and a minimum delay between requests. A local `htmlFile` property (relative to the config file) can be used for an authorized saved UTF-8 HTML page instead of fetching it. A permission entry is the operator's record, not independent verification of rights. Do not enable Testbook, Adda247, PW, or any other publisher without checking permission to collect and republish their content.

**Supported HTML:** an inline Schema.org `Quiz` JSON-LD object (`hasPart` with `Question` objects), one `acceptedAnswer` and exactly three `suggestedAnswer` texts. It deliberately does not infer answers from arbitrary Q&A pages, rendered-only markup, PDFs, images, or inaccessible content. Unsupported rows are reported; an entirely unsupported source fails the batch. Do not change this behavior to guess answers. The original option order is not guaranteed by JSON-LD; the collector assigns stable varied positions and the editor must reject any question whose wording depends on option position.

## 3. Review and integrate with PadhoBadho

1. Start the application's **development** environment with its configured database (`npm ci`, configure `.env.local`, `npx prisma generate`, `npm run dev` if not already set up).
2. Sign in as an admin and open `/admin/questions/bulk-upload`.
3. Confirm that the batch's subject and topic already exist in the library. The fixture uses `General Test (CUET)` / `Arithmetic`; create the topic in your development database if necessary, or update the fixture config to match an existing topic.
4. Select the generated CSV and click **Preview questions**. Preview does not insert rows. Check every question, all four options, the highlighted correct answer, taxonomy and source permission. Invalid and duplicate rows are listed as skipped.
5. Correct any questionable row in the source or CSV and preview again. Check the approval box, then click **Publish approved questions**. If the eligible batch changed since the preview, publication is rejected until you preview it again.
6. Verify the imported questions in Question Library and student practice. The existing mock engine reads the same bank, but currently takes the oldest 40 questions per subject; imports do not automatically create a new fixed mock paper or guarantee inclusion in an existing mock.

Keep the **exact reviewed CSV** and config as supporting provenance. New reviewed imports store the source URL, permission attestation, reviewer identifier and review time in the database. Legacy and manually authored questions may have no recorded review; they must be reviewed before release. Do not open untrusted CSV in a spreadsheet that evaluates formulas; review it in PadhoBadho or a plain-text editor.

CSV batches are capped at 100 questions / 750 KB. Answers use A–D (preferred) or numbers 1–4 (one-based); zero-based numeric files must be converted. Existing manual CSV templates work with the new validation when they have four distinct options. The importer checks duplicates within the batch and against existing questions by exact trimmed content in the same subject/topic. CSV publication uses a database transaction and table write lock to recheck the reviewed batch before inserting. This serializes concurrent CSV imports. A bank-wide unique fingerprint for other authoring paths and revision history remain future work.

## 4. Local checks

```powershell
python -B -m unittest discover -s scripts -p test_scrape_questions.py -v
node --test scripts/test-question-csv.mjs
```

The Node test uses built-in TypeScript stripping (Node 22.18+; the app itself can still use its supported Node version). Tests cover original fixture extraction, Unicode and answer mapping, missing options, ordinary Q&A rejection, robots.txt denial, no-overwrite behavior, and CSV row validation. Run the usual TypeScript check, production build and a preview/publish smoke test against a disposable database before deployment.

## 5. Run both adapters automatically

The local ingestion runner uses the existing collectors and stages the resulting CSVs for review. It does not require the application, database or internet for the original fixtures.

```powershell
python -B scripts/run_question_ingestion.py scripts/ingestion-jobs.example.json --inbox question-batches/inbox
```

The example manifest produces two batches (four original demonstration questions). Run the same command again: the results should be `unchanged`, not two new CSVs. Batch names include the SHA-256 digest of their exact bytes. Keep these original files in the inbox for duplicate-batch detection; if corrections are required, make a separate copy. Changed source data creates a new batch, and the admin preview checks individual questions against the database. Completed files are staged without overwriting existing files (using Windows rename, or a hard link on other platforms).

For real usage, copy the example manifest to `question-batches/jobs.json`. Each named job selects `jsonld` (its config is a list of sources as in section 2) or `html` (its config is a single source as described in [HTML question source](HTML_QUESTION_SOURCE.md)). Paths are relative to the manifest directory; `htmlFile` is optional for an HTML job and uses a local export instead of fetching the configured URL. For a JSON-LD local export, specify `htmlFile` inside the source config instead. Replace the demonstration sources with expressly authorized sources before scheduling.

The runner writes a separate `run-*.json` report on each run, with job status (`staged`, `unchanged`, `failed`), batch filename and collector messages. A failed collector does not stage its temporary output or prevent other jobs running; the command exits nonzero if any job failed. Each job has a five-minute timeout. The JSON-LD collector can stage its supported subset and reports skipped rows; the HTML collector returns failure on any invalid row, so its partial output is not staged. Review all reports and CSV content before publishing. Duplicate detection is by exact whole batch, not a persistent question-level history; the admin workflow remains responsible for question-level deduplication and publication.

### Optional Windows Task Scheduler setup

After you have tested your own authorized manifest manually, run this from the repository root to register a daily collection task (7 AM local time is just an example):

```powershell
$root = (Get-Location).Path
$python = (Get-Command python.exe).Source
$arguments = '-B "{0}\scripts\run_question_ingestion.py" "{0}\question-batches\jobs.json" --inbox "{0}\question-batches\inbox"' -f $root
$action = New-ScheduledTaskAction -Execute $python -Argument $arguments -WorkingDirectory $root
$trigger = New-ScheduledTaskTrigger -Daily -At 7am
Register-ScheduledTask -TaskName 'PadhoBadho Question Collection' -Action $action -Trigger $trigger
```

The computer and user session must be available for the registered task to run. Inspect the inbox reports after the scheduled time. To pause collection, disable the task in Task Scheduler. No task is registered by the Python runner itself. Upload staged batches through section 3 as an admin; no scheduler publishes them automatically.

## Next milestone

Provide one explicit authorized live question page so its actual markup can be tested. Add a source-specific adapter only if neither existing adapter can parse it. Verify the collection and admin publication against a disposable development database before connecting a live schedule; automatic publication of unchecked scraped content is not enabled.
