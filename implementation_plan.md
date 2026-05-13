# Wellspring — Refined Implementation Plan v2

> Optimized for 48-hour take-home. Pragmatic over enterprise.

---

## Key Design Decisions

### 1. No Repository Layer
Prisma is already a query builder. Services call `prisma.*` directly with tenant-scoped `WHERE` clauses. Repositories only add indirection here.

### 2. Colocated Schemas
Zod schemas live in each `*.router.ts`. Types derived via `z.infer<>`. No separate `.types.ts` or `.schema.ts` files.

### 3. Audit Logging = Shared Utility
A single `logAudit()` function called explicitly in services after writes. Not middleware (middleware can't know resource type/id).

### 4. Relational Tenant Leakage Protection
When creating/updating a session, verify `program.creatorId === req.creatorId` BEFORE the write. Prevents attaching sessions to another tenant's program.

### 5. Transaction Boundaries
- **Session reorder**: `prisma.$transaction` — batch update all orders atomically
- **Bulk CSV import**: `prisma.$transaction` — all-or-nothing per batch
- **Session create**: verify program ownership + create in single query (no transaction needed, use `findFirst` guard)

### 6. Import Idempotency
DB-level: `@@unique([creatorId, clientImportId])` on ImportBatch.
App-level: check existence before processing; return cached result if duplicate.

---

## 1. Final Folder Structure

```
wellspring/
├── README.md
├── docker-compose.yml
├── docker/init.sql
├── docs/
│   ├── CODE_SUMMARY.md
│   └── ARCHITECTURE_REVIEW.md
├── ai-history/
└── backend/
    ├── package.json
    ├── tsconfig.json / tsconfig.build.json
    ├── jest.config.ts
    ├── .eslintrc.js / .prettierrc / .prettierignore / .gitignore
    ├── .env / .env.test / .env.example
    ├── prisma/
    │   ├── schema.prisma
    │   └── seed.ts
    ├── src/
    │   ├── config/env.ts
    │   ├── lib/
    │   │   ├── prisma.ts
    │   │   ├── logger.ts
    │   │   └── s3.ts
    │   ├── middleware/
    │   │   ├── authenticate.ts
    │   │   ├── errorHandler.ts
    │   │   ├── requestId.ts
    │   │   └── rateLimiter.ts
    │   ├── shared/
    │   │   ├── errors.ts
    │   │   ├── context.ts          ← typed req.creator + req.requestId
    │   │   ├── audit.ts            ← logAudit() utility
    │   │   └── pagination.ts
    │   ├── modules/
    │   │   ├── auth/
    │   │   │   ├── auth.router.ts  ← routes + Zod schemas
    │   │   │   └── auth.service.ts ← signup/login/reset
    │   │   ├── programs/
    │   │   │   ├── programs.router.ts
    │   │   │   └── programs.service.ts
    │   │   ├── sessions/
    │   │   │   ├── sessions.router.ts
    │   │   │   └── sessions.service.ts
    │   │   ├── imports/
    │   │   │   ├── imports.router.ts
    │   │   │   └── imports.service.ts
    │   │   ├── uploads/
    │   │   │   ├── uploads.router.ts
    │   │   │   └── uploads.service.ts
    │   │   └── audit/
    │   │       ├── audit.router.ts
    │   │       └── audit.service.ts
    │   ├── app.ts
    │   └── server.ts
    └── tests/
        ├── helpers/
        │   ├── testEnv.ts
        │   ├── globalSetup.ts
        │   ├── globalTeardown.ts
        │   └── testDb.ts
        ├── auth.test.ts
        ├── programs.test.ts        ← includes cross-tenant tests
        ├── sessions.test.ts        ← includes relational leakage tests
        ├── imports.test.ts         ← includes idempotency tests
        └── audit.test.ts
```

**Backend: ~30 source files** (down from 60+ in v1)

Frontend (separate section below) adds ~15 files — functional, not flashy.

---

## 2. Final Module Boundaries

| Module | Files | Responsibilities |
|--------|-------|-----------------|
| **auth** | router + service | Signup, login, password reset. JWT generation. No tenant queries needed. |
| **programs** | router + service | CRUD. Every query includes `WHERE creatorId`. Calls `logAudit()` on writes. |
| **sessions** | router + service | CRUD + drag-reorder. **Verifies program ownership** before create/update. Reorder uses `$transaction`. Calls `logAudit()`. |
| **imports** | router + service | CSV parse → validate rows → idempotency check → `$transaction` insert. Returns row-level errors. Calls `logAudit()`. |
| **uploads** | router + service | Generate tenant-scoped S3 pre-signed URL. Key format: `{creatorId}/{programId}/{filename}`. Calls `logAudit()`. |
| **audit** | router + service | Read-only. List audit logs with date range + action type filters. Tenant-scoped. |

**Shared layer:**
- `context.ts` — `AuthenticatedRequest` type extending Express Request with `creatorId` and `requestId`
- `audit.ts` — `logAudit(creatorId, action, resourceType, resourceId, payload?, req?)` 
- `pagination.ts` — shared pagination helper + Zod schema
- `errors.ts` — error classes (from scaffold)

---

## 3. Final Prisma Schema

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model Creator {
  id           String   @id @default(uuid())
  email        String   @unique
  passwordHash String
  name         String
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  programs      Program[]
  auditLogs     AuditLog[]
  importBatches ImportBatch[]

  @@map("creators")
}

model Program {
  id          String   @id @default(uuid())
  creatorId   String
  title       String
  description String?
  isPublished Boolean  @default(false)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  creator  Creator   @relation(fields: [creatorId], references: [id], onDelete: Cascade)
  sessions Session[]

  @@index([creatorId])
  @@map("programs")
}

model Session {
  id             String   @id @default(uuid())
  programId      String
  creatorId      String
  title          String
  description    String?
  duration       Int?              // ← ADDED: duration in seconds
  instructorName String?           // ← ADDED: per assessment domain
  tags           String[]          // ← ADDED: string array for tags
  videoUrl       String?
  mediaKey       String?
  order          Int
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt

  program Program @relation(fields: [programId], references: [id], onDelete: Cascade)

  @@unique([programId, order])
  @@index([creatorId])
  @@index([programId])
  @@map("sessions")
}

model AuditLog {
  id           String   @id @default(uuid())
  creatorId    String
  action       String           // CREATE, UPDATE, DELETE, IMPORT, REORDER
  resourceType String           // PROGRAM, SESSION, IMPORT_BATCH
  resourceId   String
  payload      Json?
  ipAddress    String?
  userAgent    String?
  requestId    String?          // ← ADDED: correlate with request logs
  createdAt    DateTime @default(now())

  creator Creator @relation(fields: [creatorId], references: [id], onDelete: Cascade)

  @@index([creatorId])
  @@index([creatorId, action])
  @@index([creatorId, createdAt])
  @@map("audit_logs")
}

model ImportBatch {
  id             String       @id @default(uuid())
  creatorId      String
  clientImportId String
  programId      String       // ← ADDED: tie import to specific program
  status         ImportStatus @default(PENDING)
  totalRows      Int          @default(0)
  successRows    Int          @default(0)
  failedRows     Int          @default(0)
  results        Json?        // row-level success/error details
  createdAt      DateTime     @default(now())
  updatedAt      DateTime     @updatedAt

  creator Creator @relation(fields: [creatorId], references: [id], onDelete: Cascade)

  @@unique([creatorId, clientImportId])  // DB-level idempotency guarantee
  @@index([creatorId])
  @@map("import_batches")
}

enum ImportStatus {
  PENDING
  PROCESSING
  COMPLETED
  FAILED
}
```

**Changes from scaffold schema:**
- Session: added `duration`, `instructorName`, `tags` (per assessment domain spec)
- AuditLog: added `requestId` for log correlation
- ImportBatch: added `programId` to tie imports to programs

---

## 4. Final Dependency List

### Backend (additions to scaffold `package.json`)

```json
{
  "dependencies": {
    "express-rate-limit": "^7.3.1"
  }
}
```

Everything else is already in the scaffold. No new deps needed — `helmet`, `cors`, `bcryptjs`, `jsonwebtoken`, `csv-parse`, `@aws-sdk/*`, `zod`, `pino` are all included.

### Frontend

```json
{
  "dependencies": {
    "next": "^14.2.0",
    "react": "^18.3.0",
    "react-dom": "^18.3.0",
    "@dnd-kit/core": "^6.1.0",
    "@dnd-kit/sortable": "^8.0.0",
    "@dnd-kit/utilities": "^3.2.0"
  },
  "devDependencies": {
    "typescript": "^5.5.0",
    "@types/react": "^18.3.0",
    "@types/node": "^20.14.0",
    "tailwindcss": "^3.4.0",
    "postcss": "^8.4.0",
    "autoprefixer": "^10.4.0"
  }
}
```

**Total new deps: 5 runtime, 6 dev** (minimal)

---

## 5. Final Implementation Order

Optimized for fastest stable delivery — each step produces a testable increment.

| Step | What | Time | Produces |
|------|------|------|----------|
| **1** | Scaffold all files (Phase 1-2 from guide) | 20 min | Compilable project skeleton |
| **2** | `npm install` + Docker up + migrations + seed | 10 min | Running DB with seed data |
| **3** | Shared: `context.ts`, `audit.ts`, `pagination.ts`, `rateLimiter.ts` | 20 min | Request context + audit utility |
| **4** | Auth module + `authenticate.ts` middleware | 45 min | Working signup/login/JWT |
| **5** | Wire routes in `app.ts` + manual curl test | 10 min | Auth endpoints live |
| **6** | Programs module | 40 min | Full CRUD, tenant-scoped |
| **7** | Sessions module (CRUD + reorder) | 1 hr | Sessions with drag-reorder API |
| **8** | Audit module (read-only query endpoint) | 20 min | Audit log viewer API |
| **9** | CSV import module | 1 hr | Idempotent bulk import |
| **10** | S3 upload module | 30 min | Pre-signed URL generation |
| **11** | **Tests — tenant isolation + idempotency** | 2 hr | Cross-tenant tests passing |
| **12** | Frontend: Next.js scaffold + auth pages | 1 hr | Login/signup working |
| **13** | Frontend: programs + sessions pages | 1.5 hr | CRUD UI + drag-reorder |
| **14** | Frontend: CSV upload + audit viewer | 1 hr | All screens functional |
| **15** | Seed script enhancement (2 creators, 3 programs, ~10 sessions each) | 20 min | Rich demo data |
| **16** | Docs: CODE_SUMMARY.md + ARCHITECTURE_REVIEW.md | 45 min | Required deliverables |
| **17** | Final README + ai-history folder | 20 min | Submission-ready |

**Critical path: Steps 1-11 (~7 hours)** — produces a fully tested backend.
**Frontend: Steps 12-14 (~3.5 hours)** — functional UI.
**Polish: Steps 15-17 (~1.5 hours)** — deliverables.

**Total: ~12 hours of focused implementation.**

---

## Tenant Isolation Strategy (3 layers)

```
Layer 1 — Schema:    Every table has creatorId NOT NULL
Layer 2 — Service:   Every query includes WHERE creatorId = ?
Layer 3 — Relational: Session.create verifies program.creatorId === req.creatorId
```

**Relational leakage protection example (sessions.service.ts):**
```typescript
async function createSession(creatorId: string, programId: string, data: CreateInput) {
  // Guard: verify program belongs to this creator
  const program = await prisma.program.findFirst({
    where: { id: programId, creatorId }  // tenant-scoped!
  });
  if (!program) throw new NotFoundError('Program', programId);
  
  // Safe to create — program ownership verified
  return prisma.session.create({
    data: { ...data, programId, creatorId }
  });
}
```

---

## Audit Logging Pattern

```typescript
// shared/audit.ts
export async function logAudit(params: {
  creatorId: string;
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'IMPORT' | 'REORDER';
  resourceType: 'PROGRAM' | 'SESSION' | 'IMPORT_BATCH';
  resourceId: string;
  payload?: Record<string, unknown>;
  req?: AuthenticatedRequest;
}): Promise<void> {
  await prisma.auditLog.create({
    data: {
      creatorId: params.creatorId,
      action: params.action,
      resourceType: params.resourceType,
      resourceId: params.resourceId,
      payload: params.payload ?? undefined,
      ipAddress: params.req?.ip,
      userAgent: params.req?.get('user-agent'),
      requestId: params.req?.requestId,
    },
  });
}
```

Called in every service write method — explicit, traceable, no magic.

---

## Frontend (Intentionally Lightweight)

```
frontend/src/
├── app/
│   ├── layout.tsx              ← root layout + Tailwind
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   └── signup/page.tsx
│   └── (dashboard)/
│       ├── layout.tsx          ← sidebar + auth guard
│       ├── programs/
│       │   ├── page.tsx        ← list
│       │   ├── new/page.tsx    ← create
│       │   └── [id]/
│       │       ├── page.tsx    ← edit
│       │       └── sessions/
│       │           ├── page.tsx      ← list + drag-reorder
│       │           ├── new/page.tsx  ← create with media upload
│       │           └── import/page.tsx ← CSV upload
│       └── audit/page.tsx      ← log viewer with filters
├── components/
│   ├── SessionList.tsx         ← @dnd-kit sortable
│   ├── CsvUploader.tsx         ← upload + error table
│   └── AuditFilters.tsx        ← date range + action picker
├── lib/
│   ├── api.ts                  ← fetch wrapper with JWT
│   └── auth.ts                 ← token storage + context
└── types.ts                    ← shared types
```

**~15 files total.** Tailwind for styling. No component library.
