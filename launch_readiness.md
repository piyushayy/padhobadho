# Launch readiness

**Verification only: not approved for production.**

This branch is intended for build and test review with a disposable PostgreSQL database. Automatic Vercel deployment of the internal verification branch is disabled.

## Release gates

- [ ] Dependencies, Prisma schema/client, strict TypeScript, lint and production build
- [ ] Desktop/mobile E2E and multi-account authorization tests
- [ ] Dependency and secret scans
- [ ] Reviewed content, exam blueprint and accessible UI
- [ ] Staging database migration, backup/restore and rollback rehearsal
- [ ] Authentication, email, monitoring and support smoke tests
- [ ] Explicit production release approval

Do not merge or deploy without reviewing the gates. The additive upgrade proposal must be compared against the deployed schema and tested on a staging clone before production use.
