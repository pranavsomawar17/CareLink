# AidBridge — Product Features

## 1. Multi-Organization Management

- Multiple independent organizations.
- Organization registration and onboarding.
- URL-scoped organization workspace (`/org/[slug]/...`).
- Organization logo, name, slug, contact details, and settings.
- Organization-level data isolation via PostgreSQL RLS.
- Organization email invitations and membership management.
- Capability-based access control backed by role presets.

### Supported Role Presets & Capabilities

Each membership starts with a primary **Role Preset** and supports additive capability overrides so staff in small organizations can wear multiple hats cleanly:

| Role Preset | Default Scope |
|---|---|
| Owner | Full organization control, ownership transfer, billing/settings, member & role management |
| Administrator | Manage members/invitations, settings, programs, audit logs, and all operational modules |
| Case Worker | Create/manage people, households, cases, notes, tasks, appointments, enrollments, referrals, and case documents |
| Field Worker | View assigned households/cases, record field intake drafts, notes, task updates, and request distributions |
| Volunteer Coordinator | Manage volunteer records, skills, availability, shift scheduling, and attendance |
| Inventory Manager | Manage inventory catalog, stock receipts, adjustments, and atomic distributions |
| Viewer | Read-only access to authorized organization dashboards and operational records (no PII exports or sensitive document downloads by default) |

All capabilities are verified server-side and enforced in PostgreSQL RLS — never only on the frontend.

## 2. Authentication and User Management

- Email and password authentication (Supabase Auth).
- Secure login and logout (clearing scoped offline caches on logout).
- Password reset and email verification.
- Organization invitations (supporting both new and existing users).
- User profile management.
- Seamless multi-organization switching via URL-scoped workspaces.
- Account deactivation and membership suspension (immediately enforced by server checks and RLS).

## 3. People and Household Management

### Person records

- Unique organization-scoped person code.
- Full name.
- Minimal contact information (phone/email, optional).
- General area / neighborhood.
- Household association.
- Assigned case worker.
- Program enrollments, assistance history, documents, and notes.

### Household records

- Unique organization-scoped household code.
- Primary contact and household members with relationships.
- General location / area (plus optional exact address restricted to authorized case roles).
- Approximate coordinates (area/grid-rounded) for privacy-preserving geographic mapping.
- Enrolled programs, assistance history, and assigned worker.

### Features

- Create, edit, and archive records (soft-delete via `archived_at` to preserve audit integrity).
- Search and filter people and households.
- Duplicate person warnings (fuzzy match on name + contact within the organization).
- Record activity history.
- Authorized, formula-safe CSV exports.

Collect only information necessary for service delivery.

## 4. Case Management

### Case information

- Unique organization-scoped case number.
- Case title and case type.
- Household and/or person association.
- Opening date, assigned worker, priority, and current status.
- Description, internal notes, tasks, appointments, documents, referrals, and service history.

### Case statuses

- `New` -> `Assessment` -> `Active` -> `Waiting` -> `Resolved` -> `Closed` (with authorized reopening for `Closed` cases).

### Case features

- Create, assign, and transfer case ownership.
- Update status and priority.
- Add internal notes, tasks, appointments, documents, and referrals.
- View chronological case timeline.
- Track overdue tasks and upcoming appointments.
- Close cases atomically with closure reason and audit log (warning on open tasks/appointments/referrals).
- Reopen eligible closed cases by authorized roles with audit logging.

## 5. Configurable Programs (Milestone 2)

Organizations can configure assistance programs without modifying source code (e.g., Food Assistance, School Supplies, Housing Support, Emergency Relief).

### Program configuration

- Program name, description, eligibility guidance, start/end dates, active status.
- Enrollment capacity (with configurable behavior: enforce cap or waitlist).
- Declarative custom field schema (`text`, `number`, `date`, `select`, `boolean`, `textarea`, `required`) validated dynamically with Zod.

### Program operations

- Enroll people or households with dynamic custom data (`jsonb`).
- Track enrollment status (`applied`, `waitlisted`, `enrolled`, `completed`, `exited`), participation, and services delivered.
- Monitor capacity and generate program reports.

## 6. Volunteer Management (Milestone 2)

Volunteers are managed as organization records by Volunteer Coordinators in the initial scope (volunteer self-service login can be added later as an optional capability):

- Volunteer directory records and contact details.
- Skills and availability.
- Shift scheduling and coordinator assignment.
- Attendance tracking and automatic completed-hours calculation.
- Volunteer activity history and reporting.

## 7. Inventory Management (Milestone 2)

- Inventory categories, item catalog, units of measure, and storage locations.
- Minimum stock thresholds and low-stock alerts.
- Append-only `inventory_transactions` ledger (`received`, `distributed`, `adjustment`) keeping `current_quantity` atomically updated inside PostgreSQL RPCs with non-negative stock guards.
- Distribution records linked to cases or programs.

## 8. Resource Directory (Milestone 2)

Organization-scoped directory of internal programs and external partner service providers (food centers, healthcare, shelters, legal aid, etc.):

- Service categories, contact details, location, eligibility notes, operating hours, referral instructions, and active status.

## 9. Referrals (Milestone 2)

- Create referrals linked to a case and an organization-scoped Resource Directory listing (or external partner details).
- Track referral date, reason, status (`pending`, `sent`, `accepted`, `completed`, `declined`), follow-up date, and outcome.

## 10. Tasks and Appointments

- Standalone or case-linked tasks with assignee, due date, priority, and completion status.
- Appointment scheduling with calendar/list views and reminder notifications.
- Overdue task tracking.

## 11. Documents and File Management (Milestone 2)

- Private Supabase Storage bucket organized by organization and entity (`{organization_id}/{entity_type}/{entity_id}/{file_id}`).
- Upload validation (strict MIME allowlist and file-size cap for low-bandwidth reliability).
- Categories, metadata, and per-document access restrictions.
- Short-lived server-generated signed download URLs.
- Soft deletion and retention metadata.

## 12. Notifications (Milestone 3)

- In-app notification center (assignments, appointment/task reminders, low-stock alerts, referral updates).
- Per-user notification preferences.
- Optional transactional email notifications via Resend triggered by scheduled jobs.

## 13. Search

Global organization-scoped search respecting user permissions across people, households, cases, programs, volunteers, inventory, and resources, with status, priority, assignee, program, date-range, and category filters.

## 14. Dashboard and Reporting

### Dashboard metrics (live database aggregations, never hardcoded)

- Total households & people served.
- Active cases & cases awaiting assessment.
- Overdue tasks & upcoming appointments.
- Program enrollments, active volunteers & logged hours, inventory low-stock alerts, and assistance distributed (as modules roll out across Milestones 1–3).

### Reports & Exports (Milestone 3)

- Breakdowns by status, category, distribution, program participation, volunteer hours, inventory movement, and referral outcomes.
- Authorized, formula-injection-safe CSV exports.

## 15. Maps and Geographic Coordination (Milestone 3)

- Map service providers, distribution centers, and approximate household areas (grid-rounded/zone coordinates — never exact street addresses).
- Configurable OSM-compatible MapLibre vector style (`NEXT_PUBLIC_MAP_STYLE_URL`) with category filters and a zero-tile list/area fallback when offline or on slow connections.

## 16. Low-Bandwidth & Targeted Offline Support (Milestone 3)

- Mobile-first, low-bandwidth payloads and local form draft auto-save across all phases.
- Installable PWA with static shell caching (Serwist); authenticated HTML and private documents are never cached by the Service Worker.
- Scoped Dexie.js IndexedDB storage keyed by `(userId, organizationId)` and wiped on sign-out or membership revocation.
- Offline read cache for assigned cases, tasks, and resource listings.
- Targeted offline write queue for **intake drafts, case notes, task updates, and volunteer attendance** with `version`-based conflict detection and server re-authorization on reconnect. (Inventory stock deductions remain online-only to preserve atomic balances.)

## 17. Audit and Accountability

Append-only `audit_logs` tracking record creation, updates, archival, case assignments/status changes, program enrollments, inventory adjustments, file uploads/deletions, permission changes, and data exports (capturing actor, organization, action, entity type/ID, timestamp, and sanitized metadata).

## 18. Organization Administration

- Organization settings, member invitations, capability/role assignments, suspension/reactivation, program configuration, and data retention settings managed by `Owner`/`Administrator` roles.
- Operational health, backups, and infrastructure monitoring handled through Supabase and Vercel operations (no separate global super-admin portal initially).

## 19. Non-Functional Requirements

- Mobile-first responsive design (WCAG 2.2 accessibility focus).
- Low-bandwidth optimization.
- Affordable infrastructure.
- Strict tenant isolation and verifiable RLS tests.
- Clear loading and error states.
