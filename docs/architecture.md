# AidBridge System Architecture

## 1. Architecture Style

AidBridge is a **modular monolith** built on Next.js App Router and a multi-tenant Supabase PostgreSQL database.

Feature domains live under `src/features/<module>/` and own their Zod schemas, Server Actions, query helpers, types, and UI components. Cross-cutting infrastructure (Supabase SSR clients, RBAC capability checks, audit logging, CSV escaping, offline sync helpers) lives in `src/lib/`.

## 2. Application Layers

### Presentation Layer (`src/app/`, `src/components/`, `src/features/*/components`)
- Mobile-first Next.js Server Components by default so minimal JavaScript ships over slow connections.
- Interactive client components (`'use client'`) strictly for forms, filters, local draft recovery, maps, and offline queue UI.
- Accessible `shadcn/ui` primitives and uniform loading (`loading.tsx`), error (`error.tsx`), and empty states.

### Application Layer (`src/features/*/actions.ts`, `src/app/api/`)
- **Server Actions** handle form and UI mutations with uniform Zod validation, capability checks, and audit logging.
- **Route Handlers** (`/api/...`) are reserved for Auth callbacks, signed URL proxies/downloads if needed, scheduled cron reminders (`CRON_SECRET`), and idempotent offline sync replay.
- **PostgreSQL RPCs** handle multi-table atomic transitions (since PostgREST calls are single-request).

### Data & Storage Layer (`supabase/migrations/`)
- Supabase PostgreSQL with Row Level Security enabled on every tenant-owned table.
- Non-recursive `SECURITY DEFINER` SQL helpers (`is_active_org_member`, `has_org_capability`) enforce membership and RBAC inside RLS.
- Append-only `audit_logs` and `inventory_transactions` tables protect accountability and stock integrity.
- Private Supabase Storage bucket for case/household documents.

## 3. Feature Modules

| Milestone | Modules |
|---|---|
| **Milestone 1** | `auth`, `organizations` (membership, invites, RBAC), `people`, `households`, `cases`, `tasks`, `audit`, `dashboard` |
| **Milestone 2** | `programs`, `inventory`, `resources`, `referrals`, `documents`, `volunteers` |
| **Milestone 3** | `reports` (analytics & CSV), `maps`, `notifications`, `offline` |

## 4. URL-Scoped Multi-Tenant Model

```text
User (auth.users)
  └── Active Membership (organization_memberships)
        └── Organization (organizations)
              └── Tenant-scoped data (organization_id)
```

- Workspaces are routed under `/org/[slug]/...` (e.g., `/org/hope-kitchen/cases`).
- Multi-organization users can work in different organizations across tabs without cookie collisions.
- **Rule:** The `[slug]` URL parameter is never trusted alone. Every layout, Server Component, Server Action, and Route Handler resolves access via `resolveOrgContext(slug, requiredCapability?)`, which:
  1. Verifies the Supabase authenticated user (`supabase.auth.getUser()`).
  2. Queries the organization and active membership for `auth.uid()` (enforced by RLS).
  3. Computes effective capabilities from the role preset + additive/revoked capability overrides.
  4. Rejects unauthorized or suspended users before any domain query runs.

## 5. Request Lifecycle

1. `middleware.ts` refreshes the Supabase auth session cookie.
2. Page/Action calls `resolveOrgContext(slug, capability)`.
3. Input payload is validated with a Zod schema.
4. Business rules & DB mutations execute via Server Action (or atomic Postgres RPC for multi-table updates).
5. PostgreSQL RLS independently enforces `organization_id` and capabilities.
6. Important mutations insert an immutable `audit_logs` entry.
7. Next.js `revalidatePath` updates server-rendered views; client displays explicit feedback.

## 6. Atomic Operations via PostgreSQL RPCs

Because `supabase-js` PostgREST calls do not span multi-table transactions, the following operations execute inside `SECURITY INVOKER` or carefully locked `SECURITY DEFINER` Postgres RPCs:

- `create_organization_with_owner`: creates organization, unique slug, owner membership, and initial audit event.
- `accept_organization_invitation`: verifies token hash + expiry + user email match, creates active membership, marks invite accepted, and audits.
- `record_inventory_transaction` (M2): locks `inventory_items` row (`FOR UPDATE`), prevents negative balance, appends `inventory_transactions`, updates `current_quantity`, and audits.
- `close_case_with_audit`: validates open status, updates closure fields, and appends audit entry.

## 7. Low-Bandwidth & Targeted Offline Architecture (M3)

- **Every phase:** Keep RSC payloads lean, paginate all lists (`25` items default), compress images client-side before upload, and auto-save unsaved form inputs in local draft storage so intermittent drops never lose typing.
- **Milestone 3 Offline Field Mode:**
  - **Service Worker (Serwist):** caches static JS/CSS/icons/offline fallback only. **Never caches authenticated HTML or API JSON responses** to avoid cross-user data exposure.
  - **IndexedDB (Dexie.js):** stores offline read cache (assigned cases, tasks, resource listings) and pending write queue partitioned by `(userId, organizationId)`.
  - **Wipe on exit:** Signing out or losing membership clears that `(userId, organizationId)` Dexie partition immediately.
  - **Targeted offline writes:** Only `intake_draft`, `case_note`, `task_update`, and `volunteer_attendance` can be queued offline. Each carries `idempotencyKey` and `expectedVersion`.
  - **Sync replay:** Server endpoints re-authenticate, re-run `resolveOrgContext`, validate via Zod, detect version conflicts (`409 Conflict`), and prompt the user in a conflict resolution drawer rather than blindly overwriting newer records.

## 8. Scheduled Jobs & Maps (M3)

- **Reminders & Emails:** A single secured Route Handler (`/api/cron/reminders` authenticated via `CRON_SECRET`) or Supabase `pg_cron` job inspects upcoming appointments, overdue tasks, and low-stock items, inserts `notifications`, and sends opted-in emails via Resend.
- **Maps:** MapLibre GL JS loads vector styles from `NEXT_PUBLIC_MAP_STYLE_URL` and renders only approximate grid-rounded household zones and resource listings. When offline or when tiles fail, the UI transparently switches to a list/area-filter view.
