# AidBridge Business Workflows

## Workflow 1: Organization Registration, Switching & Invitations

1. User registers with email and password and verifies their email.
2. **New organization:** User submits organization name and details -> server runs `create_organization_with_owner` Postgres RPC to atomically create the organization, generate its unique URL `slug`, assign `Owner` membership, and record an audit event.
3. User lands on `/org/[slug]/dashboard`.
4. **Staff invitation:** `Owner` or `Administrator` invites staff by email with a role preset (and optional capability overrides).
5. **Accepting an invite:** Invitee signs up or signs in -> server validates the invitation token via `accept_organization_invitation` RPC -> membership becomes active and is audited.
6. **Multi-org switching:** Users belonging to multiple organizations switch via the workspace switcher, which navigates to `/org/[other-slug]/dashboard` and verifies membership server-side.

## Workflow 2: Beneficiary Registration

1. Authorized worker opens People inside `/org/[slug]/people`.
2. Worker searches existing people within the organization.
3. System checks for potential duplicates (fuzzy trigram match on name + phone/email).
4. Worker creates a person record if needed.
5. Worker creates or selects a household and records member relationships (storing only general area + rounded coordinates for mapping, with optional role-restricted address).
6. Worker assigns an appropriate worker.
7. Server validates via Zod, saves to PostgreSQL under RLS, and records an audit event.

## Workflow 3: Case Management

1. Worker selects a person or household.
2. Worker opens a new case (type, title, priority, assignee) -> unique org-scoped case number is generated and status starts at `New`.
3. Worker transitions status through `Assessment` -> `Active` -> `Waiting` / `Resolved` as work progresses.
4. Worker records notes, tasks, appointments, private documents, assistance, and referrals.
5. All mutations execute server-side with capability checks and write to the timeline & audit log.

## Workflow 4: Program Enrollment (Milestone 2)

1. `Administrator` creates a program, defines eligibility guidance, capacity, and declarative custom fields (`jsonb` schema).
2. Authorized worker opens a person or household and selects a program.
3. Worker completes required custom fields (validated dynamically via Zod on the server) and reviews eligibility.
4. Enrollment is persisted (`enrolled` or `waitlisted` if at capacity) with audit logging.
5. Participation and services delivered are tracked against the enrollment.

## Workflow 5: Inventory Distribution (Milestone 2)

1. `Inventory Manager` creates inventory items and records received stock (`inventory_transactions` ledger).
2. Authorized worker requests or initiates a distribution linked to a case or program.
3. Distribution executes **online** through an atomic `record_inventory_transaction` PostgreSQL RPC:
   - Locks item row (`FOR UPDATE`), verifies `current_quantity >= requested`, inserts ledger row, updates `current_quantity`, and writes audit log in one transaction.
4. If resulting balance drops below `minimum_stock_level`, a low-stock notification is generated.

## Workflow 6: Volunteer Coordination (Milestone 2)

1. `Volunteer Coordinator` creates a volunteer profile (contact, skills, availability).
2. Coordinator schedules a shift and assigns volunteers.
3. Attendance and hours are recorded (supporting offline field attendance check-ins queued for sync).
4. Completed hours aggregate automatically for coordinator reporting.

## Workflow 7: Referral (Milestone 2)

1. Case Worker identifies a service need on a case.
2. Worker searches the organization's Resource Directory (internal programs or external partner services).
3. Worker creates a referral linked to the case and resource listing, with reason and follow-up date.
4. Referral status (`pending`, `sent`, `accepted`, `completed`, `declined`) and final outcome are tracked and audited.

## Workflow 8: Low-Bandwidth & Targeted Offline Synchronization (Milestone 3)

1. User accesses `/org/[slug]/...` while online; assigned cases, tasks, and resource listings are cached in Dexie.js partitioned strictly by `(userId, organizationId)`.
2. Connection drops; UI displays an offline indicator and switches writes to local draft/queue storage.
3. User performs supported field operations only: **person/household intake drafts, case notes, task status updates, and volunteer attendance**. (Atomic inventory deductions and admin mutations remain online-only.)
4. Each queued operation carries `idempotencyKey` and `expectedVersion`.
5. When connectivity returns, client replays queued operations to authenticated API handlers.
6. Server re-authenticates the user, re-verifies active org membership and capability permissions, checks `expectedVersion`, persists valid operations with audit entries, and returns `409 Conflict` or `403 Forbidden` explicitly to the sync conflict UI so no field draft is silently dropped.
7. On sign-out or membership revocation, scoped IndexedDB data is cleared immediately.

## Workflow 9: Case Closure & Reopening

1. Worker reviews open tasks, appointments, and referrals on the case (UI warns if any remain open).
2. Worker submits closure reason.
3. Server invokes `close_case_with_audit` Postgres RPC: sets status to `Closed`, records closure metadata and timestamp, and writes an immutable audit log.
4. Closed cases remain viewable according to retention rules and may be reopened only by authorized roles (`Owner`, `Administrator`, or assigned `Case Worker`) with a mandatory reason and audit entry.
