# PadhoBadho

Free exam-preparation platform for Indian students.

**Release status:** Relaunch candidate in verification. Do not treat this branch as ready for production. See [launch readiness](launch_readiness.md).

## Included in the candidate

- Account-based MCQ practice, guest sample practice, mistake review and question explanations.
- Server-assigned timed subject tests with saved responses, review marks and server-side marking.
- Daily challenges, weekly goals, activity history and sample lessons.
- Administration for exam taxonomy, questions, students and reviewed CSV ingestion.
- Resource browser showing uploaded learning materials.

Content coverage depends on the approved question bank. The current generic timed drill is not an official exam simulation. Competitive rankings, multiplayer, contests, streak freeze, payment and phone verification are intentionally paused.

## Local setup

Use Node.js 22, npm and a **local or disposable staging PostgreSQL database**. Copy `.env.example` to `.env.local`, set database URL and a unique auth secret (never commit secrets). Configure Google OAuth and email only if available.

```sh
npm ci
npx prisma validate
npx prisma generate
# Fresh disposable development database ONLY:
npx prisma db push --skip-generate
node scripts/seed-exams.js
npm run dev
```

Open http://localhost:3000. Existing production databases require a reviewed, backed-up migration; never run `db push --accept-data-loss` against them.

## Verification

```sh
npm run test:unit
python -m unittest discover -s scripts -p "test_scrape*.py"
npx tsc --noEmit
npm run lint
npm run build
npx playwright install chromium
npm run test:e2e
```

GitHub Actions provisions disposable PostgreSQL for the build and browser tests. The internal verification branch disables automatic Vercel deployments. Production release is gated on integration, content and migration checks.

## Content ingestion

Import only material you have permission to use. Stage and review questions before publishing. See [question ingestion setup](docs/QUESTION_INGESTION.md) for the local synthetic fixture, source configuration, automated batch runner and optional Windows schedule.

## Project structure

- `src/app`: Next.js routes
- `src/actions`: server-side application operations
- `src/components`: reusable user interface
- `src/lib`: application helpers
- `prisma`: database schema and proposed migration
- `scripts`: tests and reviewed ingestion utilities
- `e2e`: browser tests
- `docs`: product, development and release documentation

See [Contributing](CONTRIBUTING.md), [Security](SECURITY.md), and [MIT License](LICENSE).
