# ARCHITECTURE_REVIEW.md

## What I Built and What I Skipped

**Built**: Complete backend API with all six modules (auth, programs, sessions, imports, uploads, audit), structured JSON logging, rate limiting, tenant isolation at three layers, idempotent bulk imports, and a functional Next.js admin panel covering every required screen. Tests cover auth flows, CRUD operations, tenant isolation, and import idempotency.

**Skipped**:
- **Password reset via email** — implemented as "change password" (requires current password) since email delivery infrastructure (SendGrid/SES) is out of scope for a take-home. The endpoint exists; only the email transport is missing.
- **File upload completion callback** — the pre-signed URL flow generates the URL and stores the media key, but there's no webhook/polling to confirm the upload actually completed on S3.
- **Production deployment config** — no Dockerfile, no CI/CD pipeline, no PM2/cluster setup. The `npm run build` + `npm start` path works but isn't hardened for production traffic.
- **Frontend error boundaries and loading states** — basic error handling exists but isn't comprehensive. No toast notifications or optimistic updates.

## Tenant Isolation Strategy

**Approach**: Row-level filtering with `creatorId` on every tenant-scoped table.

**Three-layer defense**:
1. **Schema layer**: Every table (programs, sessions, audit_logs, import_batches) has a `creatorId` NOT NULL column with an index.
2. **Service layer**: Every query uses `findFirst({ where: { id, creatorId } })` — never `findUnique({ where: { id } })`. This is the primary enforcement layer.
3. **Relational guard**: When creating a session, the service verifies `program.creatorId === req.creatorId` before proceeding. This prevents a subtle but critical attack: a creator forging a `programId` to attach sessions to another creator's program.

**At 100 creators**: No issues. Row-level filtering with indexed `creatorId` columns performs well. Query plans use the index efficiently.

**At 10,000 creators**: Still fine for row-level filtering. Consider:
- Adding composite indexes on `(creatorId, createdAt)` for common list queries.
- Connection pooling (PgBouncer) to handle increased concurrent connections.
- Read replicas for audit log queries (which can be heavy).

**At 100,000+ creators**: Consider hybrid approach — logical partitioning by `creatorId` hash ranges using PostgreSQL partitioned tables. Schema-per-tenant becomes a management nightmare at this scale; row-level with partitioning scales better.

## Bulk Import Design

**Idempotency model**: Each import has a `clientImportId` (provided by the client) that's unique per creator. The DB enforces this with `@@unique([creatorId, clientImportId])`. Before processing, the service checks for an existing batch with the same key. If found, it returns the cached result without re-parsing or re-inserting.

**Transaction boundary**: The entire import (session creation + batch record) is wrapped in `prisma.$transaction()`. If any session creation fails, everything rolls back. The batch record is created inside the transaction so it's atomic with the session inserts.

**Failure modes handled**:
- Invalid CSV format → `ValidationError` before any DB writes.
- Row-level validation errors → partial success. Valid rows are inserted; invalid rows are reported with row number and error details.
- Duplicate `clientImportId` → returns cached result (HTTP 201 with same body).
- Program not found or not owned → `NotFoundError` before any processing.

**What I'd improve**: Currently, the entire CSV is sent as a JSON string in the request body. For large files (>1MB), this should be a multipart upload or a two-step flow: upload CSV to S3, then send the S3 key for processing.

## S3 Upload Flow

**Security considerations**:
- Pre-signed URLs are scoped to a specific S3 key path: `creators/{creatorId}/programs/{programId}/sessions/{sessionId}/{filename}`.
- Content type is validated against an allowlist (audio/video MIME types only).
- URLs are time-limited (default: 1 hour, configurable).
- Both session and program ownership are verified before generating the URL.
- Filenames are sanitized to prevent path traversal attacks.

**Tenant scoping**: The S3 key path includes the `creatorId`, ensuring physical separation of media files. Even if a pre-signed URL were leaked, the file would be in the correct creator's "namespace" in S3.

**For very large files**: Add multipart upload support — generate a multipart upload ID, let the client upload parts directly to S3, then complete the multipart upload. This handles files >5GB and allows resumable uploads.

## Parts of My Code I'm Not Fully Confident In

1. **Session reorder with unique constraint**: The `@@unique([programId, order])` constraint can cause issues during reorder if two sessions temporarily share the same order value mid-transaction. I'm relying on Prisma's transaction isolation level to handle this, but haven't verified the behavior under concurrent reorder requests.

2. **Rate limiting in tests**: The rate limiter is global and could interfere with test runs that make many rapid requests. Currently not an issue because tests run sequentially, but could break with parallel test workers.

3. **Auth middleware error handling**: The `authenticate` middleware throws errors synchronously. Express should catch these via the error handler, but async error propagation in Express is notoriously tricky. I've verified it works in happy-path and 401 cases.

## What I Would Change With Two More Days

1. **Add integration test coverage for the upload flow** — mock S3 with localstack or aws-sdk-mock.
2. **Add rate limiting per-creator** (not just per-IP) to prevent authenticated abuse.
3. **Add a proper session edit page with media upload UI** — the current edit form doesn't include the S3 upload flow visually.
4. **Add WebSocket or polling for import progress** — currently the import is synchronous. For large CSVs, this should be async with progress updates.
5. **Add proper error boundaries and loading skeletons** in the frontend.
6. **Add end-to-end tests** using Playwright to verify the full signup → create program → add sessions → import CSV → view audit log flow.
