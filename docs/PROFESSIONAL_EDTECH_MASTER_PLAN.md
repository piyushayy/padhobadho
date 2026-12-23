# PadhoBadho — Production Readiness Audit & EdTech Master Plan

**Assessment date:** 23 December 2026  
**Scope:** Local source snapshot in `padhobadho-main/`, not a live penetration test.  
**Recommendation:** Launch one excellent, free exam-preparation experience before attempting to cover every Indian exam.

## 1. Executive decision

PadhoBadho already has a substantial application shell. The problem is not too few pages. The problem is that some attractive pages promise learning, competitive or persistence capabilities which their underlying implementation does not yet deliver reliably.

**Do not rewrite the stack.** Keep Next.js App Router, React, TypeScript, Tailwind, Auth.js, Prisma and PostgreSQL. Build a modular monolith with a trustworthy question bank, assessment engine and editorial process. Replace fake success paths with real data or unmistakably labelled demos. Launch on CUET-UG first (proposed based on the existing project), and expand exam-by-exam only when content and assessment gates pass.

### Proposed positioning

> Free, exam-specific practice for Indian students. Learn a concept, solve questions, understand mistakes, and return with a clear study plan.

Not a video-first marketplace, a social network, an AI chatbot wrapper, or a clone of an existing service. Keep the README's free-forever principle and the existing no-payments rule. A professional platform is one students can trust with their time, answers, progress and privacy.

### Scope, assumptions and confidence

- [Certain] The source snapshot has authentication, exam selection, practice, mock tests, basic question history, subjects/topics, resources, onboarding, courses, community, analytics, ranking, achievements, admin screens, and five Playwright spec files.
- [Certain] Routes are not proof of a complete backend. Several features are local-state or cookie-based simulations.
- [Likely] Initial audience: Indian CUET-UG aspirants, primarily mobile users, including minors. Class XII, JEE, NEET, SSC and DSSSB remain candidate expansion tracks; choose these based on verified content and demand, not the number of cards on the homepage.
- [Guessing] Planning load: a private beta of 50–100 students, then 1,000 daily active students and 100 concurrent test attempts. A larger contest needs a separate load-test gate. These are targets, not observed users.
- [Guessing] Roadmap assumes one developer working roughly 15–25 focused hours/week and access to content reviewers. Calendar estimates exclude major content production, legal review and vendor delays.
- [Certain] This folder is a source export; no usable Git metadata, installed node_modules, configured environment or migration directory was present at audit time. I inspected code rather than running the app, tests or production DB. Production may differ. No production records, secrets, DNS or deployments were modified.

## 2. Four development disciplines applied

| Skill | Application to PadhoBadho | Acceptance gate |
| --- | --- | --- |
| [Taste Skill — Leonxlnx](https://github.com/leonxlnx/taste-skill/blob/main/skills/taste-skill/SKILL.md) | Set a product-specific visual direction; offer and action immediately clear; use factual content and actual product views; thoughtful mobile compositions. Reviewed Testbook, Brilliant and LeetCode as functional peers, not designs to copy. | Review genuine screenshots at phone, tablet and desktop sizes; main task and keyboard flow work; no generic AI ornament. |
| [Unslop — Damir Sokolovsky](https://github.com/heydamir/unslop/blob/main/skills/unslop/SKILL.md) (CC BY 4.0) | Audit current components; preserve the brand, calm the chrome, make learning content prominent, and improve spacing, color, icons, copy, typography, layout, details and motion in successive passes. | Before/after screenshot review of each selected screen; every visible claim and figure is supportable. |
| [Karpathy-inspired guidelines — multica-ai](https://github.com/multica-ai/andrej-karpathy-skills/blob/main/skills/karpathy-guidelines/SKILL.md) | Explicit assumptions, narrow patches, no speculative abstractions, success criteria before implementation. | Every changed line ties to a ticket; regression test fails before a nontrivial fix and passes after. |
| [Ponytail — Dietrich Gebert](https://github.com/dietrichgebert/ponytail) | Reuse the existing architecture and UI patterns, consolidate duplicate mutations, remove unused revenue/demo scaffolding only after checking usages; protect security, data and accessibility. The repository's AGENTS.md already contains Ponytail rules. | Small, reversible release; independent checks for risky logic, callers, migrations, and rollback. |

These instructions informed this plan; no third-party skill scripts or installation commands were executed. This is not an actual implementation of the changes.

## 3. Current product capability map

Status: **Present** = relevant code/data model exists, not necessarily production-verified. **Partial** = meaningful implementation but incomplete or unsafe. **Demo** = simulated or hard-coded path. **Missing** = no supporting implementation found in inspected scope. **Verify** = requires live data/configuration or runtime evidence.

| Area | Current state | Production gap |
| --- | --- | --- |
| Landing, About, Contact, Careers | Present | Factual messaging, targeted funnel, correct domain, fast mobile page |
| Exam selection / onboarding | Partial | Input validation, optional school, privacy-safe age/guardian approach, diagnostic, target date and schedule |
| Google/credentials auth | Partial | Hardening, reliable email verification/reset, session policy, lifecycle and abuse controls |
| Practice guest trial | Partial | Consistent transparent limit, real subject content, conversion without losing progress; enforcement on server |
| Question bank | Partial | Versioned question identity, approved source, taxonomy, language, question-type support, review workflow |
| Practice engine | Partial | Assigned-question validation, answer synchronization, hints, configurable filters, verified explanations |
| Mock test | Partial | Immutable paper, exam/year-specific marking and sections, reliable save/submit, proper timer, full review |
| Exam catalog | Partial | Six broad tracks seeded, not proof of full syllabus/content; split exam variants and years |
| PYQ / resources vault | Partial | Dead/placeholder links, real paper metadata, answer key, rights, last verification, usable search |
| Course / chapter / lesson | Demo/partial | Hard-coded demo curricula only; active schema lacks durable chapters, lessons and progress |
| Daily challenge | Partial | Stable exam-specific daily question, IST boundary, one completion/reward, real stats |
| Mistake bank | Partial | Retest with validated answer, error cause, scheduling, saved questions and history preservation |
| Learner analytics | Partial | Correct definitions, topic granularity, real timestamps and denominators, reliable data |
| XP / streak / achievements | Partial | Persist reward ledger and activity days, dedupe awards, consistent dates, honest badges |
| Friends / leaderboard | Partial | Cookie-only following, lifetime XP vs weekly claim, privacy, stable ranking and opt-in |
| Battle | Demo | Random computer opponent shown as person; server trusts client result; label practice bot or disable rating |
| Sunday contest | Demo | Local registration UI, local clock, no durable competition, actual notification or scoring |
| Community | Partial | Posting/comments are present; moderation, reporting, blocking, rate limits, safety and accepted solution missing |
| Share results | Partial | Accuracy uses real local results in places, but percentiles not based on measured comparison; privacy opt-in |
| Admin | Partial | Questions, uploads, subjects, courses, resources, students, jobs, tickets are present; audit log, editorial RBAC, safe deletion, operation validation needed |
| Support | Partial | Feedback and contact exist; need ticket workflow, response SLA and owner, status, escalation |
| Payments/premium | Conflicting legacy | Free product policy; old checkout/premium mutation and assumed revenue metric remain. Decommission after usage/data review |
| Analytics/SEO | Partial | Metadata, robots/sitemap, scripts exist; wrong canonical host risk, no verified capture, synthetic metrics |
| PWA/offline | Partial | Manifest exists, but no verified offline runtime or full installability; don't promise offline exams |
| Deployment / CI | Partial/verify | Build/test config exists; no test DB migration in CI, no proven staging, backup restore, load or production checks |

## 4. Ranked engineering audit

### Must fix before public beta

1. **Account ownership and assessment integrity** — `src/actions/mock-test.ts` (recordMockAnswer, submitMockTest); `src/actions/practice.ts` (submitQuestionAnswer); `src/app/mock-test/results/[sessionId]/page.tsx`. Authentication is present, but these paths do not consistently require the requested attempt to belong to the current user. The result page reads by session ID alone; mock mutations use session IDs and question IDs without a durable assigned-paper check. A normal authenticated user could potentially access or modify another student's attempt if given its identifier. Scope every read/write to authenticated owner, active attempt, assigned question and allowed option; test student A vs B and anonymous access.
2. **Mock grading can be wrong and data can be lost** — `src/actions/mock-test.ts`. Missing question is treated as correct at finalization; answers and timeLeft supplied by client drive scoring; deleteMany/createMany/update/summary are not atomic; several errors are swallowed. A failed DB read can produce positive marks, a retry can inflate summaries, and an interruption between delete and recreate can lose answers. Grade stored assigned answers on server; reject unknown IDs; finalize in one transaction and return an existing result on duplicate request. Replace false-success fallback IDs with explicit retryable failure.
3. **Mock schedule and recovery are not authoritative yet** — `src/components/mock-test-engine.tsx`, `src/app/mock-test/[subjectId]/page.tsx`, `src/actions/mock-test.ts`, `prisma/schema.prisma`. Paper fetched separately; 40 oldest questions, 45-minute clock and +5/-1 rules hard-coded; local backup key uses subject only; review state is local; duplicate/late submissions not guarded. Snapshot ordered question versions and scoring at start; absolute server deadline; unique attempt/question; server-confirmed answer saves with visible pending/failed states. Scope local queue by user+attempt and discard only after confirmation. No silent restoration of another attempt's data. Use published exam/year blueprints, not one universal pattern.
4. **Authentication defaults and verification** — `src/auth.ts`, `src/auth.config.ts`, `src/actions/auth.ts`, `otp.ts`, `reset-password.ts`, `src/lib/mail.ts`. Static secret fallback, dangerous email-account linking flag, weak minimum password policy, OTP generated by Math.random, OTP/reset not properly separated or limited, and email action can report success when mail helper returns failure. A missing production secret must fail startup; review provider linking; validate identities with Zod; use cryptographically secure, hashed, expiry-bound, purpose-bound, single-use reset/verification tokens and atomic consumption; rate-limit sending and verification; do not log OTPs; handle mail failures. Rotate any configured secrets where exposure is suspected, using provider controls.
5. **Abuse and error disclosure** — `src/proxy.ts`, `src/lib/rate-limit.ts`, `src/app/api/test-db/route.ts`. API branch bypasses auth middleware and public test-db returns user count and error stack; two process-memory rate limiters reset and don't coordinate across server instances. Remove diagnostic route or use authenticated restricted tooling and minimal health response. Use a shared store/DB-backed limiter for relevant public mutations, auth, OTP, imports and posts; never depend on page middleware alone. Log server errors privately and expose generic safe diagnostics.
6. **Reward integrity and fake competitors** — `src/actions/battle.ts`, `src/app/battle/battle-client.tsx`, `src/actions/lessons.ts`, `src/actions/daily-challenge.ts`, `src/actions/gamification.ts`. Battle accepts client-reported scores; daily parameter can be any question; lesson completion can be repeated; weekly reward/freeze state is cookies; client result can be inflated. Disable ranked rewards until validated, server-owned attempts and transactionally unique reward events exist. Explicitly label the current battle as an AI/computer practice opponent, not live peers; no fabricated rank.
7. **Fabricated percentiles and claims** — mock results derive percentile from accuracy, daily challenge has a formula and copy comparing an unmeasured peer population, battle share cards use fixed percentile, landing claims verified official PYQs. Replace with real accuracy/score; label benchmarks as internal estimates with cohort/sample size only when calculated from eligible actual attempts. Do not claim official endorsement, verified PYQs, national counts, prediction or outcomes without evidence.
8. **Question import silently corrupts answer keys** — `src/actions/bulk-upload.ts` parseCorrectOption and clean; `src/actions/admin.ts` alternate imports; `src/actions/questions.ts`. Numeric options use overlapping conventions (zero- and one-based); invalid answer text falls back to first option; String(undefined) can become a literal option; separate write paths validate inconsistently. Adopt one documented A/B/C/D or explicit index convention, reject invalid rows, validate option count and index range, subject/topic relation and duplicate fingerprint; show dry-run row errors and require approval. Test CSV blanks, quotes, non-Latin text, duplicate rows and each valid/invalid correct-option mapping.
9. **Destructive edits erase learning history** — `src/actions/questions.ts` deleteQuestions/deleteAllQuestions explicitly delete historical rows; `src/actions/profile.ts` resetProgress removes parents without explicit dependent session-question handling; schema has no specified cascading deletion for these relations. Use archived/unpublished questions and question versions, retain historical attempts, require audited admin confirmation; make student reset/deletion deliberate and transactionally correct, distinguish reset, account erasure and export. Back up and test against staging before changes.
10. **Content/product mismatch** — `src/actions/lessons.ts` queries DB courses but builds catalog from DEFAULT_CURRICULA; unknown course falls back to science. Optional `(prisma as any).lessonProgress` masks absence of model, and cookie progresses by browser. `prisma/schema-proposal.prisma` contains a proposal, not active schema. Migrate reviewed chapter/lesson/progress models, link genuine courses; real 404 for invalid course; track published, reviewed lessons and completions. No silent DB failure presented as completed lesson.
11. **Contest is a sign-up demonstration, not a live test** — `src/app/contest/contest-client.tsx` only sets React state, countdown uses browser local time, promises notification, same questions, ELO and AIR without durable backing. Hide national contest promises or relabel preview. Implement a persisted schedule, registered participant, fixed paper, exam-engine reuse, start/end eligibility, once-only submission, real private-beta cohort results before opening a national contest.
12. **Domain and data trust** — README, `src/app/layout.tsx`, `sitemap.ts`, `robots.ts`, support email and share cards hard-code padhobadho.com. Public web retrieval on 23 December 2026 at that domain showed a differently described KG–PG/commerce-oriented educational site, rather than the local application. This does not establish domain ownership. Confirm registrar/DNS/Vercel project, verified deployment and official support inbox. Make origin configuration consistent; verify OAuth callbacks, emails, canonical URLs, sharing, sitemap and HTTPS on that verified host; do not modify a third party's domain.
13. **Privacy and minors** — `src/actions/onboarding.ts`, active User fields, `src/app/(marketing)/privacy/page.tsx`, `src/actions/discussion.ts`, `src/actions/leaderboard.ts` and telemetry. Age, school, tracking data, public names and open community create real safeguarding obligations. Minimize identity collection, opt-in pseudonymous ranks, default-private profiles, prohibit unrestricted minor-to-adult DMs, add reporting/blocking/moderation, retention and consent/guardian flow as applicable. Review actual processing and vendor settings with counsel before enrolling minors. India's DPDP Act/2025 Rules have phased commencement; verify scope and effective dates before launch.

### Should fix during core development

14. **Analytics is not actual topic mastery** — `src/actions/analytics.ts` groups subjects and divides latest-correct count by all occurrences. A student answering one question correctly twice may appear to have 50% mastery. Compute attempt accuracy from immutable answer events, mastery from recent reviewed concept evidence, coverage from unique questions or syllabus objectives, explain each denominator and show insufficient-data states. Recompute/backfill only from trustworthy data.
15. **Mistake review can be marked correct without an answer** — `src/actions/mistakes.ts` changes isCorrect directly. Don't overwrite past evidence; record a new attempt, determine correctness server-side, then advance review due date. Keep status (resolved/learned) separate from attempt result.
16. **Syllabus and study resources are not verified assets** — `src/app/resources/page.tsx` placeholder links route to /practice and generic official homepages under exact-sounding PDF titles. `scripts/seed-exams.js` seeds broad subjects, not verified questions or full curricula. Keep truthful labels, granular source and release metadata. Only publish complete resources and verified links; show unavailable content honestly.
17. **Dependability of the delivery pipeline** — `.github/workflows/ci.yml` runs only Chromium against a dummy DB URL; no disposable DB migration or lint/security steps and no authenticated assessment regressions. `prisma/migrations/` absent in export. Establish schema baseline against an authorized staging snapshot; use disposable Postgres in CI, migrations/seed, unit and integration tests plus both configured browsers. Verify build, deployment, monitoring, incident response and restoration.
18. **Operational visibility** — `src/components/telemetry-provider.tsx` references window.Sentry but no Sentry dependency/init in package; provider scripts exist but production receipt is unverified. Add controlled server/client error capture, no private answers or identities in logs, request/attempt correlation ID, uptime and critical event alerts. Track actual funnel metrics, not revenue inferred from premiumCount × 499 in `src/actions/admin.ts`.
19. **Navigation and UI consistency** — `src/app/globals.css`, `src/components/landing-page.tsx`, `src/components/navigation.tsx`. Repeating deep rounding/pills, colored glows, animated blobs, gradient text, tiny uppercase labels, heavy headings and extra items compete with learning. Preserve existing green accent and useful UI, consolidate semantic tokens and core nav. Use a calmer interface; render and test before release.
20. **Scale hotspots** — `src/actions/leaderboard.ts` loads all students to calculate rank; practice excludes all mastered IDs and chooses from first 500; imports query/write per row; auth JWT callback frequently queries role. Measure SQL and latency, add indexes around ownership/status/date/assigned entries, use pagination and ranking count with deterministic tie-break; batch imports; avoid unnecessary fetches. Introduce caching only for public, safe content; do not share-cache student data.

**Verdict:** Promising prototype with identifiable real foundations; not ready to be marketed as a fully reliable national assessment platform before P0 remediation and verified content. No line-count savings estimate because this is not a measured diff.

## 5. Product spec: the minimum professional learning system

### Core student journey

1. Public exam page with actual coverage, sample question, syllabus, exam year and free-access explanation.
2. Try a practice question without signing in; explain what saving progress requires.
3. Free Google/email signup with verified identity where needed; short, privacy-minimal onboarding: exam, subjects, target date, current level, daily time.
4. Short diagnostic of 10–20 reviewed questions; optional skip. Initial personalized plan uses rules based on evidence, not unverifiable AI claims.
5. Student dashboard: today's target, next recommended topic, continue last lesson/test, due revisions and one meaningful progress visualization.
6. Learn -> practice -> feedback (why each option is wrong/right) -> record mistake -> revisit on schedule -> show progress.
7. Mock at the appropriate verified exam level and blueprint. Afterward show score, accuracy, attempted/unattempted, sectional/time breakdown, question review, next study recommendations.
8. Week-by-week progress and self-selected study reminders. Return to exactly where they left off after refresh/login on another device.

### Feature and backlog matrix

P0 = safety, integrity, production foundation. P1 = viable first release. P2 = growth after core behavior and retention are measured. P3 = only after clear evidence of demand/capacity.

| Module / Feature | Status | Priority | Minimum acceptance |
| --- | --- | --- | --- |
| Secure signup/login, verification, password reset/logout | Partial | P0 | Works in staging, rate-limited, reliable callback/expiry, no account crossover |
| Access-control matrix and DB ownership | Partial | P0 | Anonymous/student A/student B/editor/admin tests cover each sensitive mutation and page |
| Validated question bank, review/publish | Partial | P0 | Invalid keys/duplicate/mismatched topics rejected; published questions traceable to source/reviewer |
| Exam-specific test blueprint and engine | Partial | P0 | Versioned rules, question order, duration, sections, marks, server assignment/finalization |
| Answer save/resume/clear/mark review | Partial | P0 | Refresh/disconnect/retry/timeout/additional browser tabs do not lose acknowledged answers or award extra |
| Result analysis and historical attempts | Partial | P0 | Correct/incorrect/skipped score agrees with fixtures; attempt access restricted; reviewed answers only after submit |
| Delete/archive and data repair rules | Partial | P0 | Old score and exam history survive new question content versions |
| Support/contact + privacy, terms, account data control | Partial | P0 | Visible accurate support, export/delete procedure, consent/retention, real ticket ownership |
| Age-appropriate safeguards | Missing/verify | P0 | Reviewed consent rules, private defaults, opt-out public data, reporting and escalation |
| Staff/editor/admin roles and audit trail | Missing granular roles | P0/P1 | Only approved publisher can publish; restricted access, sensitive exports logged |
| Exam landing pages and catalog | Partial | P1 | Real searchable catalog, year, syllabus and coverage; accurate links, no fake counts |
| Course/chapter/lesson CMS | Demo | P1 | DB-backed curriculum, Markdown/KaTeX, lesson editing/versioning/publishing/preview |
| Progress sync / continue learning | Partial | P1 | Real progress across devices; no double XP; next lesson correct |
| Subject/topic/difficulty/year filters | Partial | P1 | Selection actually filters assigned questions, reliable counts and empty state |
| Custom topic drill / quiz | Partial | P1 | Topic selection, question count, time mode, repeat-mistakes option; clear rationale |
| Question explanations and progressive hints | Partial | P1 | Reviewed worked solution and optional hints; solution hidden until the allowed step |
| Bookmark / saved revision list | Missing | P1 | One unique user/question save; private filter by topic/exam |
| Mistake notebook and retest | Partial | P1 | New attempt, mistake tags, due date/review schedule (1/3/7 days initially); resolved meaning defined |
| Diagnostic and daily plan | Missing full flow | P1 | Uses stated time and date, suggests weak syllabus objectives, allows user override; no evidence → neutral |
| Analytics | Partial | P1 | Real attempt accuracy, topic proficiency with sample sizes, syllabus coverage, trend/time and next action |
| Resource vault / PYQs | Partial | P1 | Exam/year/shift/source, actual paper or direct official source, reviewed key, language and checked link |
| Question error report | Partial general feedback | P1 | Report attached to question version + attempt, review queue, audit and resolution |
| Mobile-first accessible UI | Partial | P1 | 320–1440px, keyboard and touch, contrast AA target, labelled controls, no color-only states, reduced motion |
| Hindi/English content | Missing systematic mapping | P1/P2 | Human-reviewed translations paired to one question/version, language choice, script fonts and fallback |
| Notifications/calendar | Missing true delivery | P2 | Explicit consent, timezone, frequency controls, deduped reminders and unsubscribe |
| Habit engine, weekly goals, streak freeze | Partial | P2 | One reward ledger, accurate IST days and real progress; rewards support learning, not manipulation |
| Weekly ranked practice contest | Demo | P2 | Durable registration, eligibility, schedule, same paper, repeat prevention, cohorts/leaderboard, dispute process |
| Opt-in rank/friend leaderboard | Partial | P2 | Pseudonymous opt-in, reporting/blocking, DB follow and time-windowed rankings |
| Moderated question discussion / doubt support | Partial | P2 | Thread associated with topic/question, reviewed answer, reports, moderation and permission test |
| Skill/concept interactives | Missing | P2 | A few high-value guided diagrams/sliders with keyboard/screen-reader alternative; validate learning outcome |
| Installable experience and safe offline revision | Manifest only | P2 | Test install and offline read on Android/iOS; no sensitive cache leaks; exams show explicit online/sync state |
| Real peer 1v1 matches | Demo | P3 | Matchmaking, server questions/time/score, reconnect/timeout/dispute, no fake peers; start with labelled unranked computer practice |
| Grounded AI tutor / doubt hints | Missing verified implementation | P3 | Answer grounded in approved content, citations, review/feedback, budgets and safety for minors; no arbitrary answers marked authoritative |
| New exam variants (JEE Main/Advanced, NEET, boards, SSC and DSSSB post-specific) | Catalog exists | P2/P3 | Each exam has validated official current syllabus, rules, sufficient content and reviewer coverage |
| Teacher/cohort assignments and dashboard | Missing | P3 | Only after demand from educators; invited members, permission isolation and relevant reports |
| Native Android/iOS, fully hosted video or live classes, payments | Not planned | Defer | Not required to validate initial study outcome; retain free core |

## 6. Product content model and editorial operations

An education platform without high-quality content is a dashboard with nothing reliable to teach. This is a recurring human operation, not a one-time data import.

### Syllabus and question bank

- Exam + annual syllabus version + variant/paper/subject + ordered unit/topic/subtopic + learning objective.
- Question ID stable across revisions. Version number, stem, structured options with stable IDs, answer key, explanation, hints, diagram/alt text, difficulty, language, question type, estimated time and mapped objective.
- Support single-choice first; add numeric answer, multi-select, assertion/reason, passage or case-set only when the chosen exam requires them. Do not pretend MCQs cover written board exams; provide reviewed descriptive exemplars and rubrics as separate later work.
- Provenance: original/authored vs licensed vs past paper, authority, source URL, exam/year/date/shift/paper/question number, license/reuse permission, answer-key version and reviewer.
- Workflow: draft → validation → editor review → published → archived. Flag invalid/contested key, version correction; freeze historical attempts; document corrected rescoring policy before applying it.
- Keep external official resources as truthful links where redistribution rights are uncertain. Do not scrape or republish copyrighted coaching PDFs, user data or commercial question banks without authorization. Track license for diagrams and images.

### Editorial operating sequence

1. Content lead defines syllabus coverage and paper templates from verified official current sources.
2. Author/editor creates question and solution or imports authorized content using row-level CSV validation + dry-run summary.
3. Independent reviewer solves it, confirms answer, language, diagram and mapping, then approves; automated checks independently validate structure and duplicates.
4. Publish selected batch into staging; content quality sampling, wrong-answer reports, change log.
5. Monitor unresolved errors and correct within a defined response time; notify affected learners when correction changes interpretation.

Suggested pilot target (planning targets, not inventory): one CUET paper/subject cluster; 100% of its chosen syllabus objectives represented, 500–1,000 **reviewed** questions total to start, at least 3–5 distinct full mocks built to a confirmed year/blueprint, 30–50 concise high-value lessons if relevant, verified solutions and bilingual priority topics. Scale quantity only when quality and reviewer capacity support it. Count real published content from DB. Coverage = reviewed questions/lessons per objective, not a hard-coded marketing count.

### Admin workspace

- Editorial queue with roles: admin (operations), editor/author, reviewer/publisher; support/moderator roles only when needed. Server actions enforce permission. Admin account creation/role changes are restricted and audited.
- Question list: search by ID/source/topic/quality state, pagination, bulk validation preview, import history, downloadable row errors, draft/review, revision comparison, archive; no unsafe delete-all shortcut.
- Exam management: annual syllabus and pattern, section configuration, question coverage map, paper assembly, publish/retire with stable version.
- Course editor: chapters/lesson order, content + LaTeX preview, image alt text, objective mapping, published and draft states.
- Moderation and support: linked question error reports, ticket status/assignment/severity, response timestamps, action audit, safe data access.
- Real operational reporting: active students, new practice starts, completed attempts, question report rate, unresolved cases, reviewer throughput; avoid exposing full PII in bulk views.

## 7. Target technical design (incremental, not a rewrite)

### Architecture

```text
Phone / web browser
  -> Next.js App Router (public cached catalog, authenticated learner/admin UI)
      -> Auth.js session + server-side authorization
      -> Typed server actions with Zod input validation
          -> Assessment / practice rules
          -> Curriculum / publishing rules
          -> Progress / rewards / analytics
          -> Moderation / support
          -> PostgreSQL via Prisma (source of truth, transactions, indexes)
      -> Optional signed object storage for approved files and diagrams
      -> Email delivery / scheduled jobs (only as needed)
      -> Privacy-safe metrics + error logging/alerts
```

Reuse server actions and existing components; do not introduce a separate API server, event bus, microservices, Redux or real-time backend before need is measured. For logic shared between actions, extract one small tested pure grading/selection/time helper in the existing `src/lib` pattern. A narrowly bounded data access helper for current-user lookup and ownership is appropriate; never hide auth behind client state.

### Data model evolution

Review active `prisma/schema.prisma` and proposal together. Design migrations in dependency order. Illustrative entities, not a final executable Prisma schema:

| Entity | Purpose and invariants |
| --- | --- |
| Exam / ExamVersion / Subject / Topic | Extends existing hierarchy with current syllabus/board variant; exam code + version unique; objective coverage |
| Question / QuestionVersion | Stable question ID and immutable approved revisions; source and status; valid structured answer/options; locale mapping |
| TestPaper / PaperQuestion | Frozen paper version, ordered assigned question versions and sections; unique order/question within paper |
| MockSession (extend) / SessionQuestion (extend) | Owner + paper version, server start/deadline, status, unique attempt-question, answer, mark/review, save sequence, server submit and final result |
| PracticeSession (extend) / attempt history | Assigned question, validated responses, append-only attempts with timestamps; no mixing demo and real rows |
| Course / Chapter / Lesson / LessonProgress | Reuse existing Course, migrate proposal; unique user-lesson; reviewed lesson version, completion evidence |
| UserQuestionHistory / ReviewSchedule / Bookmark | Retain aggregate as derived data; separate last response from due date, notes, resolved state and saved items |
| RewardEvent / ActivityDay | Unique idempotency key per user, source event, XP, server-defined IST day; streak and weekly goals derived or updated transactionally |
| ContentReport / AuditEvent | Linked item version/actor/timestamp/action/status; minimal sensitive payload, access control |
| Contest / ContestRegistration | Server schedule and actual paper version; unique participant/contest; results derived from finished eligible attempts |
| UserFollow / user privacy settings | Persist only if feature is retained; unique pair, opt-in ranks, pseudonym/block/report |

Add only entities required for the next release. Preserve existing IDs and old sessions; backfill proven facts, not imaginary historical pureness. Unique keys at DB layer, useful foreign keys and indexes (userId + time/status, test ID + participant, subject/topic + publish state, source ID); explain index benefit with query plans. Prefer typed Prisma client without `any`/optional phantom model access.

### Assessment rules

- At start: verify published blueprint and eligibility; persist immutable paper membership/order, scoring rules and start/deadline using server clock. Never send correct options before an active mock allows them.
- While attempting: validate owner, attempt live state, assigned question, option type/format and revision; write an upsert with a unique key and optimistic sequence/client retry token. Display saved/pending/failed, not false success. Resume same attempt across devices; choose a clear policy for concurrent tabs and conflicting answers.
- On finish: server checks deadline, finalizes exactly once in transaction, grades stored answers against stored paper/version, treats blanks as zero if blueprint specifies; updates history/summary once. Keep detailed revision and score record. Recover from retry by returning same result. Corrections after publication follow a transparent, audited policy.
- Timer: display server-derived absolute deadline and resync on visibility/network changes; server rejects invalid late mutations. Explicit handling for approved accommodations and scheduled contest windows. Define pause only for untimed practice unless blueprint supports it.
- Show marks, correct, inaccurate, skipped, time and cohort only when recorded. Percentile = relative comparison among comparable **eligible** attempts on the same paper/version using a documented tie policy and cohort size; suppress tiny cohorts, never equate accuracy to national rank.
- Guest: a clearly stated trial; anonymous demo/rate-limited identifier, no personal telemetry tied to unidentified learner unless needed. Keep resource reading free; post-sign-in unlimited normal study subject to abuse limits. Guest answers never contaminate ranked records.

### Learning analytics definitions

| Metric | Definition / decision |
| --- | --- |
| Accuracy | Correct graded responses ÷ graded answered responses, with time window and denominator |
| Score | Sum of blueprint marks/penalties over assigned questions; display max attainable and skipped count |
| Coverage | Distinct syllabus objectives practiced / assigned objectives, not percentage of arbitrary database rows |
| Topic proficiency | Recent first/review attempts per learning objective, sample-size aware; separate attempts from repeated accidental taps |
| Revision due | Wrong or flagged concepts with due date at agreed interval; mark learned only after successful evidence |
| Study streak | A qualifying completed learning activity on distinct IST calendar days; no manufactured activity on errors |
| Rank | Eligible completed comparable attempts with deterministic tie policy, cohort size and period; XP leaderboard is explicitly XP, not academic rank |
| Study plan | Due reviews + weak topics + remaining syllabus weighted by available time and chosen goal; user can change plan |

## 8. Product design and UX system

Functional peer review: [Testbook](https://testbook.com/) shows exam taxonomy, test series and PYQs; [Brilliant](https://brilliant.org/) foregrounds guided learning, feedback and progression; [LeetCode](https://leetcode.com/problemset/) provides searchable problem taxonomy and repeat practice structure. Borrow the functional relationships (not logos, screens, visual assets or copy).

### Design direction (proposed, pending approval)

1. **Product:** the daily study desk for Indian competitive-exam aspirants.
2. **Character:** focused, reassuring, precise.
3. **World:** an exam workbook marked by a helpful tutor: pencil marks, paper, a structured answer sheet.
4. **Moments:** the problem/solution canvas and a meaningful syllabus mastery chart. Quiet interface outside those moments.
5. **Signature:** a restrained, consistent green margin/check marker that denotes verified completed work. Never imply verified if not reviewed.

Keep existing green as identity, not as every surface. Define a darker accessible action green and neutral ink surfaces; test contrast with actual text rather than assume current #10b981 with white is compliant. Use one interface family already available (e.g. Inter or Outfit) and limit the display face to public marketing, subject to brand approval. Use tabular numbers for timers/scores. Existing Lucide icons; no emoji substitutes for controls.

### Student navigation and screen hierarchy

**Desktop:** 5–6 core groups: Today, Learn, Practice, Tests, Review & Progress, Resources. Account/settings/support accessible, not competing. Move leaderboard, achievements, contest and community into optional secondary activities only when real.

**Mobile:** bottom nav Home / Learn / Practice / Tests / Review; expose library and settings in more/menu. Keep no more than one primary visible CTA per screen; support touch-safe controls, scroll, sticky exam action area that doesn't cover options, responsive question palette and math.

| Screen | Proposed hierarchy and key interaction |
| --- | --- |
| Public home | Specific proposition, choose exam / try a question, actual app preview using real anonymized or labelled sample data, coverage of available exams, study loop, verified sample, factual resources/trust and FAQ. Don't pad empty sections to hit a section count; every section answers a real question. |
| Exam overview | Exam & version, syllabus coverage, choose subject, sample quiz, mock papers, resources, last verification/source |
| Onboarding | 3 short steps max initially; ask necessary preferences; clear skip/continue, no forced school disclosure |
| Dashboard | Main daily task, resume/next lesson, review due list, progress over time, current goal. One prominent chart and real counts |
| Learn | Chapter navigation, short objective, readable lesson/KaTeX/figure, worked example, check understanding, next/previous |
| Practice | Subject/topic/filter; one question with accessible options, submit, progressive hint, feedback, report and save; keyboard shortcuts with visible keys |
| Mock | Calm full screen, timer, section/title and status, question, answer palette with text/icon + color, clear option/review, confirmation; no game/confetti distraction |
| Results | Score/max, correct/wrong/skipped, topic/time breakdown, review filter, explanation, decision (revise weak topic or retry) |
| Review | Due today and saved; mistake reason tags, similar question, spaced repetition, progress |
| Admin | Data-dense table with filter/search/bulk import workflow, preview and errors, explicit destructive actions, audit trail |

### Unslop redline list grounded in code

- `globals.css`: `.luxury-text`, `.hero-gradient`, `.glass-card`, repeated rounded-3xl, float/glow/gradient animations — reserve depth for functional hierarchy, remove needless loops, clean repeated utilities.
- `landing-page.tsx`: glowing gradients, animated blobs, 10px black uppercase badges, floating cards and verified claims — simpler asymmetric composition with real app/learning sample, supported facts, one primary action and optional secondary.
- `mock-test-engine.tsx` and results page: oversized heavy headings and tiny uppercase labels, colored states without sufficient text in places — prioritize readable question/timer/status, add accessible status language; minimal motion.
- `navigation.tsx`: 11 desktop destinations, redundant competitive surfaces — intentionally group based on learner tasks, preserve routes behind the secondary navigation during migration.
- `contest-client.tsx` / `battle-client.tsx`: dramatic copy + colors + animated celebrations before reliable competition exists — remove unfounded social proof and fake rank; label bot or hide.

Implement in this order: shared spacing rhythm (4px grid) → neutral ramps/status/accent → one icon set → factual short copy → typography/number styles → responsive layout → focus/empty/loading/error/detail states → true learning visuals → restrained functional motion. Keep useful core behaviors and brand, not a wholesale visual rewrite. Design review before implementation, then browser screenshots and interactive keyboard/touch checks before approval.

### Accessibility and Indian mobile baseline

- Target WCAG 2.2 AA; test contrast, keyboard reachability, visible focus, labels, dialogs/focus restoration, status announcements, readable text, touch and zoom/reflow. Accessibility must work for questions, timers and math, not just home.
- Respect reduced motion; use accessible color + words, not color alone for correctness. Keep illustrations/math meaningful with appropriate text alternatives. Review Hindi script/font rendering and translated metadata.
- Check 320/375/390/768/1024/1440px layout, low-end Android and slow network; no overflow or critical content hidden by nav; minimize JS/client animation and large images; use cache carefully for public only.

## 9. Security, privacy, and operation checklist

These are proposed safety gates, not claims of compliance. Before opening to students, review with relevant legal/security professionals, especially minors' personal data. Use [Next.js data security guidance](https://nextjs.org/docs/app/guides/data-security), [OWASP Top 10](https://owasp.org/Top10/) and [WCAG 2.2](https://www.w3.org/TR/WCAG22/) as reference points.

### Application and data safety

- [ ] Every server mutation validates untrusted input, identity and ownership/role; check allowed ID relations; safe redirects/callbacks; admin authorization independent of layout/proxy.
- [ ] Remove fallback secret and debug endpoints, rotate suspect secrets, separate environments; add dependency/secret scans; inspect lockfile and patch confirmed vulnerable versions, test upgrades.
- [ ] Secure tokens, verification attempts and password reset; rate limiting keyed to actor/action and contextual trusted identity; account enumeration resistant responses; no OTP or personal records in logs.
- [ ] Restrict external URLs by protocol/allowed source and sanitize rich content; safe rendering of Markdown, image alt text, size/type checks for uploads; protect exports against CSV formula injection and delimiter issues.
- [ ] Harden CSP incrementally against dependency needs; current policy allows unsafe inline/eval; test report-only before enforcing tighter rules; avoid weakening transport and cookie security.
- [ ] Persisted authorization/roles/revocation; staff least privilege; never share raw user emails in social views; staff exports audited and permitted.
- [ ] Data inventory, purpose, minimum collection, explicit notices, retention schedule, deletion/export/grievance channel, incident/breach response, processor/vendor assessment. Review guardian verification and child-data restrictions/exceptions under the actual law and commencement dates. Don't collect government IDs unnecessarily.
- [ ] Public community only when moderation/report/block and age-safe defaults are ready; no raw school/age/address disclosure or unsolicited contact.
- [ ] Disaster recovery and operational access: restricted production DB, encrypted connections, verified backups, restore into isolated environment, documented rollback and retention.

### Deployment and development

- [ ] Confirm ownership and true production origin first. One environment-derived site origin; correct OAuth/auth URL, canonical metadata per public content page, email sender, sitemap and share links, approved support identity.
- [ ] Restore real Git working copy before implementation, branch from verified base. Feature changes small enough to review/revert.
- [ ] Dev DB (Docker/local), disposable CI DB, separate staging branch and production Neon/Postgres. No secrets in source or browser; configure production/staging OAuth and mail separately.
- [ ] Compare real schema and migration history safely; baseline only after review; keep migrations in version control, back up then test expand/backfill/contract, production `prisma migrate deploy` release workflow. Never run migrate reset/db push on production.
- [ ] CI: npm ci, prisma generate, migration + minimal deterministic seed against test DB, lint, type check, unit/integration suites, production build, Playwright desktop+mobile, dependency and secret scan, preview smoke. Fail builds on real regressions, not demo fallback 200s.
- [ ] Set up observability (privacy-safe server/client error capture, uptime, DB/pool metrics), request/attempt correlation, synthetic login/practice/test smoke, alert owner and support contact.
- [ ] Release via staging smoke then controlled production canary or approved release, monitor, rollback plan. Restore verified snapshot in recovery drill.
- [ ] SEO: public exam/topic/resource pages with page-specific titles/schema/canonical; noindex private/admin/results/auth where appropriate; sitemap only canonical public content; avoid invented pages, misleading numbers, inaccurate exam year.

Use [Prisma's deployment guidance](https://www.prisma.io/docs/orm/v6/prisma-client/deployment/deploy-database-changes-with-prisma-migrate) in conjunction with the installed Prisma 5.22 version's CLI behavior and verified environment, not a blind framework upgrade.

## 10. Verification matrix and measurable launch gates

| Test category | Critical scenarios |
| --- | --- |
| Unit: grading & rules | Correct/wrong/blank, different blueprints/versions, invalid option, unknown ID, negative/overflow values, exact deadline and IST boundaries |
| Integration: auth | Unauthorized reads/writes, A/B attempt isolation, admin/editor restrictions, expired/reused/wrong-purpose token, mail failure and concurrent reset |
| Integration: attempts | Persistent assignment, concurrent autosaves with stale retry, clear answer, saved+marked state, submit twice, timeout, no forged score or XP, SQL rollback |
| Integration: imports | Explicit A/B/C/D or chosen numeric convention, blanks, duplicate source/content, Unicode/Hindi, malformed CSV, role/access, rollback/draft |
| Integration: progress | Lesson completion once, daily challenge for allowed date/question, unique weekly reward, review answer evidence, repeated attempts correct analytics |
| E2E | Guest try -> signup -> onset plan -> course -> practice -> mock -> reload/resume -> submit -> results -> review; report incorrect question; admin review and publish; support |
| Accessibility | Automated scan plus manual keyboard, focus order, dialog, screen reader sample, zoom, timer announcement, tap targets, reduced motion, contrast, Hindi and KaTeX |
| Privacy & security | Wrong-owner access, CSRF/session checks, role changes, rate limit, no public stack traces or raw tokens, safe CSV and Markdown, account deletion/export, no user data in logs |
| Performance / resilience | Slow network, offline recovery, back navigation, browser close/reopen, no fabricated result on DB/mail failure, simultaneous students and burst traffic |
| Content QA | Every published paper calculates correctly, question answers independently reviewed, source links and license tracked; disputed question correction/regrade policy tested |

Proposed measurable release thresholds (not current scores):

- **P0:** 0 known critical/high access-control, data corruption, grade or auth defects. All P0 regression tests pass on real staging-style DB; both Playwright profiles pass. No false-success behavior.
- **Content:** 100% of released questions currently published have valid key/options, objective, explanation and reviewer/provenance. Publish only verified paper patterns and links. 100% of mock blueprint fixture scores agree with reviewer; avoid unaudited migration backfill.
- **Performance:** aim for p75 LCP ≤ 2.5s, INP ≤ 200ms and CLS ≤ 0.1 on representative production sessions when enough data exists. Engineering targets: p95 normal server answer-save < 500ms in the selected deployment region/load test and 99%+ acknowledged saves, no acknowledged-answer loss in failure drill; revise based on measurement.
- **Load:** test 100 parallel attempts for 30 minutes in staging with representative question/save traffic; align recovery and cost. Contest load testing uses actual expected attendance plus a safety margin, independent of normal browsing.
- **Recovery:** run a restore drill; suggested initial recovery objectives RPO ≤ 24h (general), RTO ≤ 4h, with stricter answer durability on normal requests. Verify provider's backup capabilities/plan and adjust before promises.
- **Usability:** observe 10 test users completing guest -> practice -> explanation -> mock/result/task on phone without guidance; record failures and fix before public beta.
- **Product metrics:** instrument real events (catalog_view, practice_started, response_graded, mock_started, mock_completed, review_completed, content_report, lesson_completed). Measure activation, first-practice completion, D1/D7 return, due review completion, valid mock finish, answer-mismatch and content-error rates. Report aggregate, privacy-safe cohorts. Establish baselines before inventing conversion/retention targets.

## 11. Execution roadmap and dependencies

Estimates are rough implementation windows for a solo developer; content production/review can run independently with authorized educators. The actual schedule depends on defects uncovered in staging. Don't advance until the exit gate is met. Keep features behind honest preview states if unfinished.

| Phase | Estimated window | Deliverables | Exit gate |
| --- | --- | --- | --- |
| 0: Establish reality | Week 1 | Confirm true repo/deploy/host, environment and content inventory. Git baseline, choose one launch exam, record screen screenshots, disable/label fake claims or social previews, prioritize P0 issues. | Verified host and staging; agreed scope; inventory and reproducible build attempt |
| 1: Integrity and security | Week 2–4 | Ownership guards; auth/OTP/reset/rate-limit hardening; remove public diagnostics; server attempt/answer IDs, deadline, transactional finalize, question validation, safe edits; test DB CI; minimal privacy/safety measures | P0 cross-user, retry, timer, score, auth, data-loss tests pass; no unlabelled simulated claims |
| 2: Content and exam engine | Week 5–7 | Reviewed exam/syllabus version & question/paper versioning; CSV review pipeline; real PYQs and resource verification; one blueprint, durable lessons/progress; pilot content production | Approved content and paper template, end-to-end result sync, editor workflow verified |
| 3: Learning experience & UI | Week 8–10 | Daily study plan, mastery/review/bookmarks/hints, core dashboard, revised mobile-first design, analytics integrity and accessibility; truthfully present content | Real content + completed learning loop across reload/device; usability, mobile and accessibility checks pass |
| 4: Operate and release | Week 11–12 | Staging QA, beta 50–100 students, support/moderation, monitoring, backup restore, feedback triage, load test, privacy review and verified SEO | All launch gates; known issues disclosed. Controlled public beta only |
| 5: Grow based on evidence | Week 13–16+ | Stable reminders, persisted habit engine, safe opt-in leaderboards, scheduled contests, bilingual coverage, one additional exam only if complete | Cohort retention/content quality acceptable; verified contest fairness and reliability before scale |
| Later | Evidence-gated | Real multiplayer, richer adaptive study, teacher features, interactive concepts, AI tutor, additional test types and PWA offline revision | Product demand + security/content capacity + measured benefit |

### First 10 implementation tickets

Each ticket starts with a reproducer, small code change, test, and scope check. For the first sprint, don't add new design-heavy features until core safety is secured.

| Ticket | Scope / likely files | Verify |
| --- | --- | --- |
| PB-001 | Verify actual project host, Git repo, staging credentials and mail; document env contract | Authorized staging login and public-page smoke; canonical support identity matches |
| PB-002 | `mock-test.ts`, result route, practice actions: require owner/session active/assigned membership | A cannot read or change B's attempt; anonymous denied |
| PB-003 | Prisma attempt uniqueness and grading helper; mock timer and finalize | Fixed paper/answer fixture, concurrent submit once, fail transaction leaves drafts intact |
| PB-004 | `mock-test-engine.tsx` answer sync: visible save status, scoped retry queue, absolute deadline | Refresh/offline-reconnect restores acknowledged data, late update rejected |
| PB-005 | Auth config, OTP/reset/mail, rate-limit; remove static secret and test-db endpoint in appropriate environment | Missing prod secret detected; wrong purpose/reused/expired token rejected; public no stack trace |
| PB-006 | Consolidate question validation/import paths; archive and stable versions | Invalid CSV keys/blanks rejected; existing history unaffected by edit/archive |
| PB-007 | Remove unsupported quantitative claims and relabel/hide simulated battle/contest routes and fake revenue | Page/source copy audit; no false national rank or completion/reward |
| PB-008 | Migrate active schema after baseline: syllabus/blueprints and content entities; CI ephemeral DB | Clean migrations + seed, compatibility with existing rows, all integration tests green |
| PB-009 | One exam with verified question inventory / resource links, course lesson progress; admin reviewer flow | Published-only learner catalog, lesson progress cross-device and once |
| PB-010 | Core learner flow and shared tokens: Today / Practice / Mock / Review; analytics definitions and A11y | Phone/desktop screenshots, keyboard journey, real score/syllabus metrics, manual usability check |

## 12. Budget, growth and free-platform sustainability

Keep core free. Start with existing hosting/database stack and measure the actual usage plan, DB storage/connections, egress, email, file storage and monitoring cost. Avoid paying for WebSockets, AI inference, video infrastructure or extra services until necessary. A small shared rate-limit/failure-monitoring solution is justified if existing stack cannot enforce correct behavior across instances.

Cost planning formula: monthly fixed hosting + database/storage/egress + email + monitoring + human editorial/support time. A free student product still has nonzero operating costs. Set a monthly service budget and alert thresholds with the owner. No unverified vendor price quotes, forecast or revenue projections in this audit.

Organic launch options:
- Useful searchable exam/topic pages only when content is real; link verified resources and a sample exercise.
- Student/educator pilot feedback; contact clubs, teachers and student groups with permission. No spam or scraped personal data.
- Weekly topic study threads or practice challenge, authentic student testimonials only with permission. Share actual scores without exposing private info or inventing percentiles.
- Open-source community contributions with a clear editorial review process. Consider grants/sponsorship/donations later only if aligned with free-access promise and privacy; no paid tier, ad tracking or fabricated revenue as part of this roadmap.

## 13. Definition of done for every PR

- User outcome, acceptance test, precise files/flows affected, known risks and rollback listed before edits.
- Nontrivial branch/parser/grade/auth writes tested; all callers/fixture/config updates included; no unrelated reformat or speculative abstraction.
- Types, lint, tests and build pass in environment with real seeded test DB; assumptions explicitly identified.
- No personal data in logs/screenshots; no static secrets or fake scores; role/ownership/validation checks at server boundary.
- Migration reviewed with backup and staging validation; compatible rollout, not production destructive commands.
- If UI changed: real phone/desktop screenshots reviewed, keyboard usability and accessibility; truthful copy, error/loading/empty and offline behavior.
- Update docs only when behavior actually changed. Mark a feature *complete* only after its acceptance checks pass, not when the page looks finished.

## 14. Decisions needed before implementation

1. Which URL is the actual PadhoBadho production deployment, and do you own or control the intended custom domain?
2. Confirm CUET-UG first (recommended), or select exactly one alternate exam/paper. Which subjects have licensed/authorized and reviewed questions already?
3. Is the intended platform free forever for all students? Current docs say yes; this plan excludes monetization.
4. Will minors be allowed in the beta? If yes, establish privacy/guardian/safety requirements before collecting data; otherwise restrict initial pilot appropriately.
5. Do you want the proposed focused green study-desk art direction, or keep the current brand style while simplifying? Approve before UI overhaul.
6. Who can review/publish questions and handle support? What is weekly time/budget capacity?

## 15. Source trail and verification limits

Repository evidence was obtained from `src/`, `prisma/schema.prisma`, proposal, package/config, CI, e2e specs, README, `launch_readiness.md` and prior strategy documents. Current public claims were compared to code rather than assumed from README. Four upstream skill documents/repositories were read as design and engineering guidance. External references: [Taste Skill](https://github.com/leonxlnx/taste-skill), [Karpathy guidelines](https://github.com/multica-ai/andrej-karpathy-skills), [Unslop by Damir Sokolovsky](https://github.com/heydamir/unslop), [Ponytail](https://github.com/dietrichgebert/ponytail), [Testbook](https://testbook.com/), [Brilliant](https://brilliant.org/), [LeetCode](https://leetcode.com/problemset/), [Next.js data security](https://nextjs.org/docs/app/guides/data-security), [OWASP](https://owasp.org/Top10/), [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/), [MeitY DPDP Act commencement notification](https://www.meity.gov.in/static/uploads/2025/11/c56ceae6c383460ca69577428d36828b.pdf), [MeitY DPDP Rules 2025](https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf). Review applicable law and current official exam-year bulletins independently before deployment.

**Not checked:** production DB, actual user records or inventory, installed dependencies/known CVE scan, runtime build/tests, browser screenshots of this exact app (verified live deployment unavailable), DNS ownership, accessibility audit, live load, every less-critical admin/marketing component, actual vendor costs. No external third-party code was executed; this is a static audit and roadmap. Findings describe the local snapshot, not proof of an exploited system.

**Risk to manage:** launching with unverified content or simulated results can harm learners and undermine trust. Prioritize correctness, privacy and evidence over new functionality; do not deploy this plan automatically.

## Execution record (23 December 2026)

Initial P0 source-hardening work is documented in [RELAUNCH_EXECUTION_STATUS.md](RELAUNCH_EXECUTION_STATUS.md). Production relaunch is NO-GO until staging, a clean build, schema migration, integration checks and content review are verified. The checklist in that execution record is the current release gate.
