# Wellspring Codebase Summary

Welcome to the Wellspring Creator Studio. This document provides a high-level overview of the backend architecture and its core modules to help you get up to speed quickly.

---

## 🏗️ Core Architecture

The backend is built with **Node.js**, **Express**, and **TypeScript**, using **Prisma** as the ORM and **PostgreSQL** for persistence. It follows a modular monolith structure where each business domain lives in its own directory under `src/modules`.

### Key Global Patterns
- **Strict Context**: We use a custom `authenticate` middleware that attaches `creatorId` to the request. Always use this ID for database queries to ensure tenant isolation.
- **Transactional Integrity**: Bulk operations (like imports) use Prisma transactions to ensure the system remains in a consistent state.
- **Audit First**: Every mutation (CREATE, UPDATE, DELETE) should be logged to the Audit module.

---

## 📦 Modules

### `auth/`
Handles user lifecycle, including registration, login, and identity management. We use JWT-based stateless authentication with passwords hashed using Argon2/BCrypt. 
*   **Design Choice**: We chose a stateless approach to allow for easy scaling, but added a `/me` endpoint to hydrate the frontend state on load.
*   **Non-obvious**: The auth routes are protected by a strict `authLimiter` (10 attempts per 15 mins) to mitigate brute-force attacks.

### `programs/`
The core business entity. A program is a container for wellness content (sessions) managed by a creator.
*   **Design Choice**: Programs are treated as the root of the permission tree; most other resources (sessions, imports) are accessed via a `programId`.
*   **Non-obvious**: When deleting a program, all associated sessions are cascade-deleted at the database level.

### `sessions/`
Individual units of content (audio, text, video) within a program.
*   **Design Choice**: We implemented a robust reordering logic that uses a `position` field, allowing the frontend to drag-and-drop sessions while maintaining a consistent sequence.
*   **Non-obvious**: Tags are stored as a string array in the database but are exposed as a comma-separated string in the "Edit" UI for better usability.

### `imports/`
Handles bulk ingestion of sessions via CSV files.
*   **Design Choice**: The module is built to be **idempotent**. Every import request requires a `clientImportId`; if the same ID is sent twice, the system returns the previous result instead of creating duplicates.
*   **Non-obvious**: The import service performs two passes: a validation pass to check for format errors, and a transaction pass to commit all valid rows.

### `uploads/`
An abstraction layer for handling file assets (program thumbnails, session audio).
*   **Design Choice**: We use a "Local-First, Cloud-Ready" approach. In development, it saves to a local `/uploads` folder, but it can be swapped to S3 in production with a single environment variable.
*   **Non-obvious**: Direct file access is restricted; the backend generates short-lived signed URLs for the frontend to consume private assets securely.

### `audit/`
A centralized system for tracking every meaningful change in the studio.
*   **Design Choice**: We avoid automated "magic" logging in favor of explicit audit calls in the service layer. This ensures we only log intentional business events with relevant metadata.
*   **Non-obvious**: The audit log captures the `requestId`, allowing you to correlate a specific API call with all the database changes it triggered.

---

## 🛠️ Extending the Codebase

1.  **Adding a Route**: Define the schema in the module's router using **Zod** first. This ensures type safety and early validation.
2.  **Database Changes**: Update `prisma/schema.prisma`, run `npx prisma migrate dev`, and the types in `@/types` will automatically update.
3.  **Error Handling**: Use the built-in `AppError` class. It allows you to specify a clear error code (e.g., `NOT_FOUND`) which the frontend uses to display localized messages.
