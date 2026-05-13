# Wellspring

> Multi-tenant wellness creator CMS — Node.js/Express backend, Next.js frontend.

[![Wellspring Walkthrough](https://cdn.loom.com/sessions/thumbnails/3f935ad55d9e42fa8f4f4fbf8f198847-00001.jpg)](https://www.loom.com/share/3f935ad55d9e42fa8f4f4fbf8f198847)

*Watch the product walk-through and architectural overview.*

---

## Quick Start

### Prerequisites
- Node.js >= 20
- Docker + Docker Compose
- npm >= 10

### 1. Start the database
```bash
docker compose up -d
```

### 2. Install dependencies
```bash
cd backend
npm install
```

### 3. Generate Prisma client
```bash
npm run db:generate
```

### 4. Run migrations
```bash
npm run db:migrate
# When prompted for a migration name, type: init
```

### 5. Seed development data
```bash
npm run db:seed
```

### 6. Start the dev server
```bash
npm run dev
```

API: http://localhost:3001
Health check: GET http://localhost:3001/health

---

## Test Credentials (after seed)
- alice@wellspring.dev / password123
- bob@wellspring.dev / password123

---

## Running Tests
```bash
npm test              # Run all tests
npm run test:coverage # With coverage report
npm run typecheck     # TypeScript check
npm run lint          # ESLint check
```

---

## npm Scripts

| Script | Description |
|---|---|
| `npm run dev` | Start with hot reload |
| `npm run build` | Compile TypeScript |
| `npm test` | Run all tests |
| `npm run test:coverage` | With coverage |
| `npm run db:migrate` | Apply migrations (dev) |
| `npm run db:seed` | Populate dev data |
| `npm run db:reset` | Drop and recreate DB |
| `npm run db:studio` | Open Prisma Studio |
| `npm run lint` | ESLint check |
| `npm run typecheck` | TypeScript check |

---

## Architecture

### Tenant Isolation (3 layers)
1. **Schema** — every table has `creatorId` NOT NULL
2. **Service** — every query includes `WHERE creatorId = ?`
3. **Relational** — session creation verifies `program.creatorId === req.creatorId`

### Project Structure
```
backend/src/
├── config/env.ts          — Zod-validated env config
├── lib/                   — prisma, logger, s3 singletons
├── middleware/             — auth, requestId, errorHandler, rateLimiter
├── shared/                — errors, audit utility, pagination, context
├── modules/
│   ├── auth/              — signup, login, JWT
│   ├── programs/          — CRUD, tenant-scoped
│   ├── sessions/          — CRUD, drag-reorder, relational guards
│   ├── imports/           — CSV bulk import, idempotent
│   ├── uploads/           — S3 pre-signed URLs
│   └── audit/             — audit log viewer
├── app.ts                 — Express app
└── server.ts              — process entry point
```
