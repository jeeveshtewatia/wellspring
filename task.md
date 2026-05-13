# Wellspring — Task Tracker

## Step 1: Scaffold (Phase 1-2)
- [x] Root files (docker-compose, init.sql, README)
- [x] Backend config files (package.json, tsconfig, eslint, prettier, gitignore)
- [x] Backend env files (.env, .env.test, .env.example)
- [x] Prisma schema + seed
- [x] Backend core (env.ts, logger.ts, prisma.ts, errors.ts)
- [x] Backend middleware (requestId.ts, errorHandler.ts)
- [x] Backend app.ts + server.ts
- [x] Test helpers

## Step 2: Install + DB Setup
- [x] npm install
- [ ] Docker up + migrations + seed (requires Docker Desktop)

## Step 3: Shared Utilities
- [x] context.ts (typed request)
- [x] audit.ts (logAudit utility)
- [x] pagination.ts
- [x] rateLimiter.ts

## Step 4: Auth Module
- [x] auth.service.ts
- [x] auth.router.ts
- [x] authenticate.ts middleware

## Step 5: Wire Routes
- [x] Update app.ts with all routes

## Step 6: Programs Module
- [x] programs.service.ts
- [x] programs.router.ts

## Step 7: Sessions Module
- [x] sessions.service.ts
- [x] sessions.router.ts

## Step 8: Audit Module
- [x] audit.service.ts
- [x] audit.router.ts

## Step 9: CSV Import Module
- [x] imports.service.ts
- [x] imports.router.ts

## Step 10: S3 Upload Module
- [x] uploads.service.ts
- [x] uploads.router.ts

## Step 11: Tests
- [x] auth.test.ts
- [x] programs.test.ts (cross-tenant)
- [x] sessions.test.ts (relational leakage)
- [x] imports.test.ts (idempotency)
- [x] audit.test.ts

## Step 12-14: Frontend
- [x] Next.js scaffold
- [x] Auth pages (login, signup)
- [x] Dashboard layout (sidebar + auth guard)
- [x] Programs pages (list, create, edit)
- [x] Sessions pages (list + drag-reorder, create, edit)
- [x] CSV upload page (with row-level error feedback)
- [x] Audit viewer page (with filters)

## Step 15-17: Polish
- [x] Enhanced seed script (2 creators, 3 programs each, ~10 sessions)
- [x] docs/CODE_SUMMARY.md
- [x] docs/ARCHITECTURE_REVIEW.md
- [x] Final README
- [x] ai-history/ folder placeholder

## Verification
- [x] Backend typecheck passes (npx tsc --noEmit)
- [x] Frontend build passes (npx next build)
- [ ] Tests pass (requires PostgreSQL running)
- [ ] Manual API testing (requires PostgreSQL running)
