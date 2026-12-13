# AidBridge — Security & Privacy Specification

## 1. Core Security Invariants

1. **Zero trust in client org context:** Organization access is resolved from `/org/[slug]` on the server via `resolveOrgContext(slug)` and verified independently by PostgreSQL RLS on `auth.uid()`.
2. **Defense in depth:** Every mutation validates inputs with Zod, enforces capability permissions on the server, and relies on PostgreSQL RLS as the final enforcement gate.
3. **Never expose `SUPABASE_SERVICE_ROLE_KEY`:** Only used in restricted server-side tasks (such as scheduled cron jobs or admin maintenance that must bypass user cookies); standard user requests always run with the user's Supabase SSR JWT so RLS applies directly.
4. **Data minimization:** Avoid storing government IDs, full dates of birth (`birth_year` only), or raw street addresses when not required; mask sensitive fields and never plot exact household coordinates on maps.

---

## 2. Capability-Based RBAC Matrix

Memberships carry one primary role preset plus optional `granted_capabilities` and `revoked_capabilities` arrays evaluated identically by TypeScript (`src/lib/rbac/presets.ts`) and Postgres (`role_default_capabilities()`).

| Capability | Owner | Admin | Case Worker | Field Worker | Volunteer Coord | Inventory Mgr | Viewer |
|---|---|---|---|---|---|---|---|
| `org:manage_settings` | Yes | Yes | - | - | - | - | - |
| `org:manage_members` | Yes | Yes | - | - | - | - | - |
| `org:transfer_ownership` | Yes | - | - | - | - | - | - |
| `audit:read` | Yes | Yes | - | - | - | - | - |
| `people:read` | Yes | Yes | Yes | Yes | - | - | Yes |
| `people:read_pii` | Yes | Yes | Yes | - | - | - | - |
| `people:write` | Yes | Yes | Yes | Yes | - | - | - |
| `cases:read` | Yes | Yes | Yes | Yes | - | - | Yes |
| `cases:write` | Yes | Yes | Yes | Yes | - | - | - |
| `cases:assign` | Yes | Yes | Yes | - | - | - | - |
| `cases:close` | Yes | Yes | Yes | - | - | - | - |
| `programs:read` | Yes | Yes | Yes | Yes | - | - | Yes |
| `programs:manage` | Yes | Yes | - | - | - | - | - |
| `programs:enroll` | Yes | Yes | Yes | Yes | - | - | - |
| `volunteers:read` | Yes | Yes | - | - | Yes | - | Yes |
| `volunteers:manage` | Yes | Yes | - | - | Yes | - | - |
| `inventory:read` | Yes | Yes | Yes | Yes | - | Yes | Yes |
| `inventory:manage` | Yes | Yes | - | - | - | Yes | - |
| `inventory:distribute` | Yes | Yes | - | - | - | Yes | - |
| `resources:read` | Yes | Yes | Yes | Yes | Yes | - | Yes |
| `resources:manage` | Yes | Yes | Yes | - | - | - | - |
| `referrals:write` | Yes | Yes | Yes | Yes | - | - | - |
| `documents:read` | Yes | Yes | Yes | - | - | - | - |
| `documents:write` | Yes | Yes | Yes | Yes | - | - | - |
| `reports:read` | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| `reports:export` | Yes | Yes | Yes | - | Yes | Yes | - |

Notes:
- **Membership suspension & user deactivation:** `is_active_org_member()` requires both `organization_memberships.status = 'active'` and `profiles.is_active = true`, blocking suspended users immediately across Server Actions and RLS.
- **Exact address masking:** `households.exact_address` is stripped server-side unless the actor holds `people:read_pii`.

---

## 3. PostgreSQL Row Level Security Design

- Enable RLS on every table in `public`.
- Never write subqueries on `organization_memberships` directly inside `organization_memberships` policies (which causes infinite recursion). Instead, wrap checks in `SECURITY DEFINER` functions with `SET search_path = public`.
- Separate `SELECT`, `INSERT`, `UPDATE`, and `DELETE` policies explicitly per capability.
- `audit_logs`: allow `SELECT` for `audit:read`; permit `INSERT` only from verified org members / `SECURITY DEFINER` RPCs; block `UPDATE` and `DELETE` completely.
- `inventory_transactions` (M2): append-only (`INSERT` via `record_inventory_transaction` RPC only; block `UPDATE` and `DELETE`).

---

## 4. Private Storage & Exports

- **Private bucket (`aidbridge-documents`):** No public read access. Object paths follow `{organization_id}/{entity_type}/{entity_id}/{uuid}-{filename}`.
- **Upload controls:** Server validates file MIME types (`application/pdf`, `image/jpeg`, `image/png`, `image/webp`) and max file size (`10 MB`) before issuing upload permissions/metadata inserts.
- **Download controls:** Documents are downloaded only via short-lived (`60s`) signed URLs minted server-side after confirming `documents:read` and org membership.
- **CSV Export safety:** Prefix cells beginning with `=`, `+`, `-`, `@`, `\t`, or `\r` with `'` to neutralize spreadsheet formula injection, and log every export in `audit_logs`.

---

## 5. Offline & Shared-Device Isolation (M3)

- **Service Worker boundary:** Serwist caches only static build assets and an offline fallback shell. Authenticated Next.js routes, API JSON responses, and signed document URLs must never enter the SW cache.
- **IndexedDB partitioning:** Dexie stores cached data and pending queue records under database/index keys prefixed with `(userId, organizationId)`.
- **Automatic purge:** Logging out, switching accounts, or receiving a `401`/`403` during sync triggers immediate wiping of that scoped local store.
- **No blind overwrites:** Offline sync replay checks `expectedVersion` and surfaces `409 Conflict` explicitly in the UI.

---

## 6. Required Security Testing

Before any milestone is marked complete, automated tests against **real PostgreSQL / local Supabase** must verify:
1. User in Org A receives zero rows / permission errors when querying or mutating Org B records.
2. Suspended members and deactivated users are blocked by RLS even with a previously valid JWT.
3. Role restrictions hold (`Viewer` cannot write or export CSV; `Field Worker` cannot read restricted addresses or distribute inventory; `Inventory Manager` cannot read case notes).
4. `audit_logs` cannot be updated or deleted by any org role.
