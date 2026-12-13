# AidBridge

### Community Assistance, Case Management & Resource Coordination Platform

AidBridge is a multi-organization community assistance management platform designed for NGOs, community organizations, food banks, shelters, and other resource-limited organizations.

It replaces fragmented workflows involving paper forms, spreadsheets, messaging applications, phone calls, and separate administrative systems.

The platform brings people management, household records, case management, configurable programs, volunteers, inventory, referrals, resources, and reporting into one secure workspace.

## Vision

Make community assistance easier to coordinate, easier to track, and more accessible to organizations with limited resources.

## Core Features

- Multi-organization workspaces with URL-scoped routing (`/org/[slug]/...`).
- Secure authentication and email verification.
- Capability-based RBAC with 7 role presets (`Owner`, `Administrator`, `Case Worker`, `Field Worker`, `Volunteer Coordinator`, `Inventory Manager`, `Viewer`).
- People and household records with approximate-location mapping.
- Case management with timelines, tasks, and appointments.
- Configurable programs with declarative custom fields.
- Coordinator-managed volunteer records, shifts, and attendance.
- Atomic append-only inventory ledger and distributions.
- Organization-scoped resource directory and referral tracking.
- Private document storage with short-lived signed URLs.
- In-app notifications and optional email reminders.
- Real database-backed reporting and formula-safe CSV exports.
- Low-bandwidth-first UX with targeted offline field queue.

## Technology

- Next.js (App Router) & TypeScript (`strict`)
- Tailwind CSS, `shadcn/ui`, and `lucide-react`
- Zod & React Hook Form
- Supabase (PostgreSQL, Auth, Row Level Security, Storage, RPCs)
- TanStack Query (client read cache)
- Dexie.js & Serwist (scoped offline field cache/queue & static shell PWA)
- MapLibre GL JS (OSM-compatible vector maps with zero-tile fallback)
- Recharts
- Resend (transactional email)
- Vitest & Playwright (with local Supabase for real-Postgres RLS tests)

See [tech-stack.md](./tech-stack.md).

## Getting Started

### Prerequisites

- Node.js LTS (`>= 20`)
- npm
- Docker (for local Supabase PostgreSQL & RLS test suite)
- Supabase project (local via Supabase CLI or hosted)

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env.local`:

```env
NEXT_PUBLIC_APP_URL=http://localhost:3000

NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

RESEND_API_KEY=your_resend_api_key
NEXT_PUBLIC_MAP_STYLE_URL=https://tiles.openfreemap.org/styles/liberty
CRON_SECRET=your_random_cron_secret
```

Never commit `.env.local` or expose `SUPABASE_SERVICE_ROLE_KEY` to client code.

### 3. Configure Supabase & run migrations

- Start local Supabase (`npx supabase start`) or link a hosted project.
- Apply migrations in `supabase/migrations/`.
- Generate TypeScript types (`npm run db:types`) if schema changes.

### 4. Start development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Project Structure

```text
src/
  app/                  # Next.js App Router pages, layouts, and API route handlers
    (auth)/             # Sign-in, sign-up, verify, reset password, invite acceptance
    org/[slug]/         # URL-scoped multi-tenant workspace
  components/
    ui/                 # Reusable shadcn/ui primitives
    layout/             # Responsive app shell, org switcher, offline banner
  features/             # Self-contained domain modules (schemas, actions, queries, components, types)
    auth/
    organizations/
    people/
    households/
    cases/
    programs/
    volunteers/
    inventory/
    resources/
    referrals/
    tasks/
    documents/
    notifications/
    reports/
    audit/
  lib/                  # Cross-cutting infrastructure (supabase, rbac, env, audit, offline, csv)
  types/                # Shared database & app-level types

supabase/
  migrations/           # Ordered PostgreSQL schema, RLS, and RPC migrations
  seed.sql              # Optional local development seed

tests/
  unit/                 # Zod schemas, permission helpers, CSV/offline utilities
  integration/          # Server Actions & real-Postgres RLS cross-tenant isolation tests
  e2e/                  # Playwright critical user flows

.github/
  workflows/
    ci.yml              # Typecheck, lint, unit tests, Supabase RLS tests & Playwright E2E
    deploy.yml          # Optional Vercel prebuilt production deploy (gated by ENABLE_VERCEL_DEPLOY)

docs/
  architecture.md       # System design, URL tenancy, RPCs, offline & jobs
  database-schema.md    # Tables, relationships, indexes, and RPC contracts
  security.md           # Threat model, RBAC matrix, RLS policies, storage & privacy
```

## Multi-Tenant Security

Each organization has its own isolated workspace accessed via `/org/[slug]/...`.

Every organization-owned database record carries `organization_id`, and access is enforced on every request through:

- Server-side membership and capability resolution (`resolveOrgContext`).
- PostgreSQL Row Level Security backed by non-recursive `SECURITY DEFINER` helpers.
- Zod validation on all Server Actions and sync endpoints.
- Private Supabase Storage buckets served through server-authorized signed URLs.

Never rely on frontend filtering or client-supplied organization IDs as a security boundary.

## Offline & Low-Bandwidth Support

AidBridge optimizes first for unreliable, low-bandwidth connections (compact RSC pages, optimistic UI, local form draft recovery). Targeted offline support includes:

- Cached static application shell (Serwist) — never caching authenticated HTML/PII in the Service Worker.
- Scoped Dexie.js IndexedDB store partitioned by `(userId, organizationId)` and wiped on sign-out or org revocation.
- Read cache for assigned cases, tasks, and resource listings.
- Targeted offline write queue for **intake drafts, case notes, task updates, and volunteer attendance** with optimistic conflict detection (`version` checks) and server re-authorization on sync.

## Development Roadmap

See [todo.md](./todo.md).

## Documentation

| Document | Description |
|---|---|
| [features.md](./features.md) | Product capabilities and role presets |
| [tech-stack.md](./tech-stack.md) | Technology choices and rationale |
| [todo.md](./todo.md) | 3-milestone implementation roadmap |
| [workflow.md](./workflow.md) | End-to-end business workflows |
| [docs/architecture.md](./docs/architecture.md) | System architecture, tenancy, RPCs & offline design |
| [docs/database-schema.md](./docs/database-schema.md) | Relational schema, indexes, and Postgres RPCs |
| [docs/security.md](./docs/security.md) | RBAC matrix, RLS design, storage & privacy controls |

## Quality Standards

- No hardcoded dashboard statistics.
- No mock authentication in production.
- No frontend-only authorization.
- No cross-organization data exposure.
- No public storage for private documents.
- No silent loss of offline changes.
- All critical operations persist in PostgreSQL with audit logs.

## License

Choose an appropriate open-source or proprietary license before distribution.

## Mission

Technology should make community assistance more organized, accountable, and accessible — without making the work harder for the people providing it.
