# PadhoBadho relaunch execution status

Date: 23 December 2026  
Target: padhobadho.com (owner confirmed domain control)  
Release decision: **NO-GO — source hardening completed in part; production verification blocked.**

The master plan is the scope and product roadmap. This document is the execution record for this local code snapshot. It does not certify production readiness. The released site and production database were not accessed, modified, or redeployed.

## Implemented in the current source

| Area | Implemented | Verification status |
|---|---|---|
| Mock testing | Server-assigned question snapshots; ownership and membership checks; persistent selections and review marks; server-enforced deadline; atomic, idempotent final grading; owner-only results; honest generic marking | Pure grading tests passed; DB/browser test written, not run |
| Practice | Sessions store assigned questions; server grades answers; validated choices; idempotent per question per attempt; first-question XP only; honest guest sample content | Source and pure tests checked; integration pending |
| Mistake review | Reattempt is server-graded and records evidence through practice flow; no preloaded answer key | Integration pending |
| Authentication | No fallback auth secret, dangerous OAuth linking removed, normalized credentials, bounded passwords, hashed reset and email-verification tokens at rest, single-use consumption, DB rate limit, password change session-version check | Token tests passed; credentials/OAuth/email/reset flow pending |
| Data exposure | User/client and admin directory queries explicitly select needed fields, rather than serializing entire user records; debugging DB route removed | Source checked; inspect real response payloads before release |
| Daily challenge | Stable per-user/day assignment with snapshot and a persisted result; same-day duplicate submissions rejected; IST date; only legitimate one-time bonus | Database behavior pending |
| Weekly progress | Counts distinct graded questions rather than assigned rows; server-persisted claim key; atomic bonus; lesson progress account-bound, no fabricated reading XP | Database behavior pending |
| Analytics | Correct latest-answer denominator, graded-only activity, genuine completed mock counts, no fabricated heatmap activity, readiness labeled heuristic study index | Database reconciliation pending |
| Admin | Validated question options and subject/topic relationship; referenced questions protected from delete; transactional reset; real completed mocks instead of estimated revenue; CSV quoting/formula safety; direct free premium mutation blocked | CSV tests passed; DB/admin UI pending |
| Product truthfulness | Removed fabricated percentiles, fake question counts, misleading resource download placeholders, unverified official exam claims and simulated ranked competitions; only available material shown | UI inspection pending |
| CI | Disposable PostgreSQL service, Prisma validation, generation, unit and ingestion tests, type check, build, desktop and mobile Playwright; mock ownership/reload test with isolated fixture | Workflow authored; unexecuted |
| Migration | Additive SQL proposal in prisma/upgrade-p0-review.sql, with legacy nullable snapshot fields | Not executed; compare with actual deployed schema first |

## Intentionally paused, not complete

- Live peer battles, contests, public leaderboard and friend ranking: the old scoring was browser-trusted or historical XP could be inflated. Restore only after audited scores, durable matchmaking/contest state, privacy opt-in and anti-cheat tests.
- Streak freeze: old cookie did not implement reliable protection. Streak counting remains active; freeze reward is unavailable.
- Paid premium: no authenticated payment/entitlement flow. Practice is free; do not claim a fabricated revenue or accept checkout.
- Course delivery: sample lessons remain; completion persisted, but there is no full reviewed curriculum, lesson CMS, or author/publisher workflow.
- Phone verification: removed from user-facing controls until a real SMS provider and abuse protections exist.
- Guest trial: per-browser cookie is a convenience quota, not a billing/security boundary. Its limit can be reset; authenticated practice is not affected.
- Old in-progress mock attempts without original question snapshots cannot be reliably resumed; new attempts use fixed snapshots. Historical completed results are labelled legacy. Do not migrate invented snapshots.
- Account deletion with discussion/comment dependencies is blocked until reviewed anonymization workflow. Student reset remains destructive only when explicitly selected and confirmed.
- No claim of official or current exam alignment: the initial test blueprint is a generic 45 minute, up to 40 question, +5/-1 subject drill.

## Verification evidence from this workspace

- PASS: npm run test:unit — **10/10** (assessment 3, token 2, question CSV 3, CSV export 2).
- PASS: python -m unittest discover -s scripts -p "test_scrape*.py" — **9/9**.
- PASS: Node type stripping + SourceTextModule parsing — **48** non-JSX TypeScript files (src + e2e), zero syntax failures. This is NOT a TypeScript type check.
- BLOCKED: npm ci — registry lookup ENOTFOUND (registry.npmjs.org) and cleanup permission error; dependencies not installed.
- BLOCKED: npm run build — Next.js executable unavailable because dependencies cannot be installed.
- BLOCKED: Prisma schema validation/generation, TypeScript type-check, ESLint, Playwright desktop/mobile, actual DB migration and browser smoke testing. Do not mark these green.
- BLOCKED: npm run security:scan — Gitleaks executable missing. No secret-scan result.
- Local archive has no Git metadata or configured .env/.env.local. No deployment credentials have been supplied.

## Production prerequisites (order matters)

1. **Verify incident exposure.** The pre-change AppLayout and admin directory fetched entire user rows and serialized them into browser-facing components, potentially including password hashes. Inspect the code/version actually deployed and representative response payloads using authorized accounts. If exposure is confirmed, follow an incident response process, invalidate sessions/reset affected passwords as appropriate, review logs, and notify affected users when required. This status record does not assert there was an actual leak.
2. Obtain the real Git working copy or connect the intended repository; compare this local archive's edits carefully. Do not push unreviewed concurrent changes. Use a release branch and reviewed PR.
3. Restore registry connectivity, install supported Node.js 22 and npm, run npm ci. Keep secrets out of Git. Configure a **disposable staging database**, Auth.js strong secret, staging OAuth redirect URI, email sender and staging URL. No credentials should be pasted into chat.
4. Back up the real production DB and test restore. Inspect schema and row counts. Review the proposed additive SQL against a staging clone. Establish a proper Prisma migration baseline because this archive has no migration history. Confirm old auth token expiry, normalized email collisions, legacy scores and historical accuracy scale. Never run db push --accept-data-loss or migrate reset on production.
5. Run npx prisma validate; npx prisma generate; npm run test:unit; Python ingestion tests; npx tsc --noEmit; npm run lint; npm run build; install Playwright Chromium and run both profiles. Resolve every failure. Also run dependency vulnerability and secret scans using approved tooling.
6. Exercise staging: two students and one admin; sign-up, login/logout, OAuth if enabled, email verification, password reset, session invalidation, quiz start/reload/skip/clear/review/timeout/submit/results, cross-user access rejection, repeated submission and concurrent requests, daily midnight IST rollover, duplicate weekly claims, lesson progress, profile reset, feedback, CSV ingest/export, rejected destructive deletes.
7. Review mobile and desktop in the browser, keyboard/screen-reader behavior, contrast, slow connections, error states, and responsive test engine. Validate no answer keys are serialized before submission, no private user fields appear in client content, and no false resource/metric claims remain.
8. Review real questions for answer accuracy, syllabus mapping, permission/license, source link, duplicates, topic and difficulty. Import only approved content. Do not assume competitors' question banks are freely republishable; the ingestion pipeline needs provenance and review, not unrestricted copying.
9. Enable monitoring with error and uptime alerting after privacy review; telemetry CDN scripts now opt-in. Establish a support channel, responsible maintainer, rate-limit monitoring, incident response and rollback plan.
10. Deploy to a staging URL first. Pass acceptance checks and a small beta with real students. Only then review production env, apply the reviewed migration, deploy and smoke-test padhobadho.com. Keep a rollback window and backup.

## Remaining master plan work after launch gate

P0: production migration baseline; integration/authorization/concurrency tests; content review; production environment, incident review, backups, observability, verified SMTP; robust anonymous abuse mitigation; security audit of remaining routes; privacy/terms policy review and user data handling, content moderation and takedowns; restore tested build.

P1: reviewed exam blueprints (UGC NET/CS, DSSSB and chosen exam tracks only if product/content approved), sectional tests, full-length papers, real PYQ mapping, content lifecycle (draft/review/publish/retire), versioned corrections, durable source/licensing provenance, accessible math/media, tag/search/filter, bookmarks and notes, persistent practice resumption, study plans and mastery estimates, spaced repetition scheduling, admin audit trail, analytics by topic and time, email/account preferences, self-service data export/deletion.

P2: actual interactive problem-solving lessons with progressive hints, full course authoring and assessments, accessible mobile/PWA, adaptive recommendations with explainability, optional consent-based leaderboard/following, verified contests and real multiplayer, moderated community, notifications, multi-language content, scalable background jobs/cache, performance and load tests. Paid products only if future business policy explicitly changes and payment/refund/entitlement model is designed.

## Local commands (do not run migration or fixtures against production)

    npm ci
    npx prisma validate
    npx prisma generate
    npm run test:unit
    python -m unittest discover -s scripts -p "test_scrape*.py"
    npx tsc --noEmit
    npm run lint
    npm run build
    npx playwright install chromium
    npm run test:e2e

For a fresh disposable test DB only, use prisma db push --skip-generate and node scripts/seed-exams.js first. E2E_TEST_DATABASE=1 opts into tests that create and remove temporary fixture users/questions. Fixture tests refuse any DB except a local disposable database named padhobadho_ci. The CI workflow sets it only for the disposable PostgreSQL service.

**Release condition:** all P0 gates passed with evidence, staging accepted, verified content, and explicit production release decision. Do not relaunch solely because the unit tests passed.



## Verification and hardening follow-up

- Confirmed an accessible GitHub repository exists, but no remote source changes, PR, CI run or deployment occurred. Upload is blocked pending explicit authorization for the public repository. A dedicated verification branch is configured in local CI and excluded from Vercel automatic deployment; production settings remain unverified.
- Removed unused destructive question actions and unchecked alternative bulk import. Manual and CSV question validation now rejects malformed/oversized fields and invalid taxonomy.
- CSV import now preserves HTTPS source reference, permission statement, reviewer ID and review timestamp; rechecks duplicate content and a preview fingerprint inside a serialized publication transaction. This does not replace license verification, an audit ledger, versioned publication or a database-wide uniqueness constraint.
- Admin mobile navigation and sign-out have functional controls, and the fictional running status has been removed.
- Added mock, daily/weekly reward and question-publication browser/database gates. Tests only write to a local disposable database named padhobadho_ci after explicit opt-in.
- **Local verification:** 11 Node tests and 9 Python tests passed (20 total); 51 non-TSX TypeScript files syntax-parsed. Full dependency install, TS/TSX typecheck, Prisma generation, lint, browser E2E and production build still require dependencies and the disposable database. Local source-only checks do not certify release.
- No production migration, database seed, deletion, merge or deployment performed.
