# AidBridge Development Instructions

## Project Objective

Build AidBridge as a production-oriented multi-tenant community assistance platform.

## Development Rules

1. Use TypeScript (`strict: true`).
2. Follow modular feature-based architecture (`src/features/<module>/`).
3. Use Supabase for authentication, private file storage, and PostgreSQL persistence.
4. Every tenant-owned record must be organization-scoped (`organization_id`).
5. Never trust organization IDs supplied by the client; resolve organization access server-side from route context + verified active membership + PostgreSQL RLS.
6. Enforce permissions on the backend and database using capability-based RBAC backed by role presets.
7. Never use frontend-only authorization.
8. Never hardcode production dashboard statistics.
9. Use Zod for input validation on every server mutation and offline sync replay.
10. Use reusable UI components (`src/components/ui/` + shared feature components).
11. Support mobile devices first.
12. Design for poor connectivity (lean RSC payloads, local form-draft recovery, and targeted offline field queue).
13. Record important operations in append-only audit logs.
14. Use database migrations (`supabase/migrations/`) for schema changes and PostgreSQL RPCs for multi-table atomic transactions.
15. Never expose service-role credentials.
16. Keep private documents in private storage served only via short-lived signed URLs.
17. Avoid unnecessary collection of personal information and never expose exact household addresses on maps.
18. Write unit, integration, and real-Postgres RLS isolation tests for critical workflows.

## Before Implementing a Feature

1. Read `README.md` for current scope and structure.
2. Inspect `supabase/migrations/` and `src/types/database.ts` for schema and RLS helpers.
3. Inspect `src/lib/rbac/presets.ts` and `src/lib/org/resolve-org-context.ts` for authorization boundaries.
4. Define database requirements and migrations.
5. Define capability & RLS authorization requirements.
6. Implement Server Actions / PostgreSQL RPCs with Zod validation and audit logging.
7. Implement responsive frontend UI with loading and error states.
8. Add unit, RLS integration, and E2E tests.

## Completion Requirements

A feature is not complete if it only has a visual interface.

It must have:
- Database persistence.
- Backend and RLS authorization.
- Input validation.
- Loading states.
- Error handling.
- Appropriate audit history.
- Tests.
- Responsive UI.

## Important

Prioritize correctness, security, accessibility and usability over unnecessary visual effects.
