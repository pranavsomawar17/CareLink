# AidBridge — Development Roadmap

Delivered in **3 vertical milestones** preceded by **Phase 0 (Specs & Architecture)**.

---

## Phase 0: Specifications & Architecture

- [x] Reconcile markdown documentation (`AGENTS.md`, `README.md`, `features.md`, `workflow.md`, `todo.md`).
- [x] Author `tech-stack.md`.
- [x] Author `docs/architecture.md` (URL-scoped tenancy, Server Actions + RPCs, targeted offline strategy).
- [x] Author `docs/database-schema.md` (full multi-tenant relational schema, indexes, and RPC contracts).
- [x] Author `docs/security.md` (capability RBAC matrix, RLS patterns, private storage, and privacy rules).

---

## Milestone 1: Core Relief Operations (Foundation, Orgs, People/Households, Cases & Tasks)

### 1.1 Foundation & Responsive Shell
- [x] Initialize Next.js (App Router, TypeScript strict), Tailwind CSS, reusable accessible UI primitives (`src/components/ui/`), and `lucide-react`.
- [x] Establish modular folder structure (`src/features/`, `src/lib/`, `supabase/migrations/`, `tests/`).
- [x] Configure validated environment schema (`src/lib/env.ts`) and `.env.example`.
- [x] Set up Supabase SSR & browser clients and `middleware.ts` session refresh.
- [x] Build mobile-first responsive shell (`/org/[slug]/...`) with workspace switcher, accessible navigation, and connection status indicator.
- [x] Set up Vitest, Playwright configs, and GitHub Actions CI/CD workflows (`.github/workflows/ci.yml`, `.github/workflows/deploy.yml`).

### 1.2 Auth, Organizations & Capability RBAC
- [x] Implement Milestone 1 SQL migrations (`profiles`, `organizations`, `organization_memberships`, `organization_invitations`, `audit_logs`, RLS helper functions, `create_organization_with_owner` & `accept_organization_invitation` RPCs).
- [x] Registration, sign-in, email verification callback, and password reset flows.
- [ ] User profile edit screen (`/settings/profile`).
- [x] Organization onboarding & `/org/[slug]` URL resolution (`resolveOrgContext`).
- [x] Organization member list, invite link generation, role preset assignment, and suspension/reactivation (plus backend/DB capability override support).
- [ ] Run real-Postgres cross-organization isolation & permission tests (`tests/integration/rls-isolation.test.ts` implemented; requires local/hosted Supabase).

### 1.3 People & Households
- [x] Create `people`, `households`, and `household_members` tables + RLS + trigram indexes.
- [x] Person registration form with Zod validation and duplicate-person warning.
- [x] Household registration & member relationship management (with general area + rounded map coords; role-restricted exact address).
- [x] Search and filtering on people and households.
- [ ] Person & household edit forms, UI archive action trigger, and per-record activity history view.

### 1.4 Case Management, Tasks & Core Dashboard
- [x] Create `cases`, `case_notes`, `case_tasks`, and `appointments` tables + RLS + `close_case_with_audit` & `reopen_case_with_audit` RPCs.
- [x] Case creation, assignment/transfer, status transitions, priority updates, internal notes, closure, and reopening.
- [x] Tasks management with overdue task tracking.
- [ ] Appointments UI and chronological unified timeline view.
- [x] Live organization dashboard (real database metrics only: households, people, active/assessment cases, overdue tasks).
- [x] Unit tests for RBAC presets, Zod schemas, and CSV/search/privacy utilities (`tests/unit/`).
- [ ] Run live-Supabase RLS integration and Playwright E2E tests against a running environment.

---

## Milestone 2: Programs, Inventory, Volunteers, Resources & Documents

### 2.1 Configurable Programs
- [ ] Schema & RLS for `programs` and `program_enrollments`.
- [ ] Program builder UI with declarative custom field schema (`jsonb`) validated dynamically via Zod.
- [ ] Enroll people or households, handle capacity/waitlist, track participation and services delivered.

### 2.2 Atomic Inventory Ledger
- [ ] Schema & RLS for `inventory_categories`, `inventory_items`, `inventory_transactions`, and `record_inventory_transaction` Postgres RPC.
- [ ] Item catalog, minimum stock thresholds, stock receipts/adjustments, and case/program-linked distributions.
- [ ] Low-stock alerts and immutable transaction history.

### 2.3 Resource Directory & Referrals
- [ ] Schema & RLS for org-scoped `resource_listings` and `referrals`.
- [ ] Directory search/filtering and referral lifecycle tracking (`pending` -> `completed` / `declined` + outcomes/follow-ups).

### 2.4 Private Documents & Volunteers
- [ ] Private Supabase Storage bucket policies, upload validation (MIME/size), document metadata table, and short-lived signed URL downloads.
- [ ] Schema & RLS for `volunteers`, `volunteer_shifts`, and `volunteer_attendance` (non-login records managed by coordinators).
- [ ] Shift scheduling, attendance tracking, and volunteer hours summary.
- [ ] Milestone 2 integration, RLS, and E2E tests.

---

## Milestone 3: Reporting, Maps, Notifications, Offline Field Support & Launch

### 3.1 Reporting & Safe CSV Exports
- [ ] Global organization-scoped search across modules.
- [ ] Operational reports & Recharts visualizations (cases, distributions, programs, volunteers, inventory, referrals).
- [ ] Authorized, formula-injection-safe CSV exports.

### 3.2 Maps & Notifications
- [ ] MapLibre GL JS integration (`NEXT_PUBLIC_MAP_STYLE_URL`) showing approximate household zones & resource listings with category filters and zero-tile fallback.
- [ ] In-app `notifications` center + user preferences.
- [ ] Scheduled job (Vercel Cron / Supabase `pg_cron` + Resend) for appointment reminders, overdue tasks, and low-stock emails.

### 3.3 Low-Bandwidth & Targeted Offline Field Mode
- [ ] Serwist PWA manifest & static-shell-only Service Worker (never caching HTML/PII).
- [ ] Dexie.js IndexedDB store partitioned by `(userId, organizationId)` and wiped on sign-out / org revocation.
- [ ] Offline read cache (assigned cases, tasks, resource listings) + offline write queue (intake drafts, case notes, task updates, volunteer attendance).
- [ ] Idempotent sync replay API with `version`-based conflict resolution UI and poor-network E2E tests.

### 3.4 Final Security Audit & Deployment
- [ ] Full RLS policy audit and cross-tenant penetration tests.
- [ ] Accessibility (WCAG 2.2) and mobile responsiveness verification.
- [ ] Production Supabase, storage policies, Resend domain, Vercel deployment, backups, and monitoring setup.

---

## Definition of Done

A feature is complete only when:

- [ ] UI works on mobile and desktop with accessible controls.
- [ ] Data persists in PostgreSQL via validated Server Actions / RPCs.
- [ ] Authorization is enforced server-side and in PostgreSQL RLS.
- [ ] Loading and error states are handled explicitly.
- [ ] Audit history is recorded for sensitive operations.
- [ ] Relevant unit, RLS integration, and E2E tests pass.
