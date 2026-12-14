# CareLink (AidBridge)

**Multi-Tenant Community Assistance, Case Management & Resource Coordination Platform**

CareLink (built on the AidBridge architecture) helps NGOs, food banks, shelters, and community relief teams replace scattered spreadsheets and paper intake forms with one secure, mobile-first workspace. Each organization gets an isolated workspace backed by Supabase Authentication, PostgreSQL Row Level Security (RLS), capability-based RBAC, and an immutable operational audit trail.

---

## Live Demo & Demo Credentials

- **Production URL:** [https://carelink-teal.vercel.app](https://carelink-teal.vercel.app)
- **Demo Workspace:** `CareLink Community Relief` (`/org/carelink-community-relief/dashboard`)

| Field | Value |
|---|---|
| Email | `user@example.com` |
| Password | `12345678` |
| Role | `Owner` |

> **Note:** If Vercel Authentication is enabled on the team preview/production domain, sign in to Vercel or request a share link, or ask the repo owner to set Vercel Deployment Protection to **Only Preview Deployments**.

---

## Screenshots

### Organization Dashboard
Live metrics aggregated directly from PostgreSQL (households, people, active cases, cases awaiting assessment, overdue tasks) and recent case activity:

![Organization Dashboard](./examples/screenshots/dashboard.jpg)

### People Directory
Organization-scoped beneficiary records (`PER-00001`), search, duplicate-record warnings, and assigned worker tracking:

![People Directory](./examples/screenshots/people.jpg)

### Immutable Audit Log
Append-only accountability log tracking record creation, case notes, case closures, and household updates:

![Immutable Audit Log](./examples/screenshots/audit-log.jpg)

---

## Implemented Features (Milestone 1)

- **Authentication & Accounts:** Email/password registration, sign-in, password reset, email verification callback, and account deactivation checks (`/sign-up`, `/sign-in`, `/forgot-password`, `/reset-password`, `/auth/callback`).
- **URL-Scoped Multi-Organization Workspaces:** Onboarding (`/onboarding`), workspace switcher (`/org/[slug]/...`), staff email token invitations (`/invite/[token]`), and member management (`/org/[slug]/settings`).
- **Capability-Based RBAC + PostgreSQL RLS:** 7 role presets (`Owner`, `Administrator`, `Case Worker`, `Field Worker`, `Volunteer Coordinator`, `Inventory Manager`, `Viewer`) enforced server-side and via non-recursive `SECURITY DEFINER` RLS helpers (`is_active_org_member`, `has_org_capability`).
- **People Management (`/org/[slug]/people`):** Deterministic codes (`PER-00001`), search, fuzzy duplicate warnings, optional worker assignment, and soft archival.
- **Household Management (`/org/[slug]/households`):** Deterministic codes (`HH-00001`), member relationships, approximate coordinates rounded to 2 decimal places (`~1.1 km`) for map privacy, and `people:read_pii`-gated exact addresses.
- **Cases & Tasks (`/org/[slug]/cases`, `/org/[slug]/tasks`):** Case lifecycle (`new`, `assessment`, `active`, `waiting`, `resolved`, `closed`), priorities, worker assignment, internal notes, overdue task tracking, and atomic `close_case_with_audit` / `reopen_case_with_audit` PostgreSQL RPCs.
- **Live Dashboard & Audit Log (`/org/[slug]/dashboard`, `/org/[slug]/audit`):** Real-time PostgreSQL aggregations and append-only `audit_logs` protected by database triggers.
- **CI/CD Pipelines:** Automated TypeScript, ESLint, Vitest unit tests, local Supabase RLS isolation tests, Playwright smoke tests (`.github/workflows/ci.yml`), and gated Vercel production deployment (`.github/workflows/deploy.yml`).

---

## Tech Stack (Installed)

- **Framework & Language:** Next.js 15 (App Router), React 19, TypeScript (`strict: true`)
- **Styling & UI:** Tailwind CSS v4, `class-variance-authority`, `clsx`, `tailwind-merge`, `lucide-react`
- **Validation:** Zod
- **Backend & Database:** Supabase (`@supabase/supabase-js`, `@supabase/ssr`), PostgreSQL, Row Level Security, PL/pgSQL RPCs
- **Testing & Quality:** Vitest, Playwright, ESLint (`eslint-config-next`)

---

## Quick Start (Local Development)

### Prerequisites

- Node.js LTS (`>= 20`) and `npm`
- A Supabase project (hosted on [supabase.com](https://supabase.com) or local via Supabase CLI + Docker)

### 1. Clone and install dependencies

```bash
git clone https://github.com/pranavsomawar17/CareLink.git
cd CareLink
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env.local
```

Update `.env.local` with your Supabase project credentials:

```env
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

Never commit `.env.local` or expose `SUPABASE_SERVICE_ROLE_KEY` to client code.

### 3. Apply database migrations

Run the SQL files in `supabase/migrations/` in order (`00001` → `00004`) in your Supabase **SQL Editor** (or via `supabase start` / `supabase db push`):

1. `00001_core_auth_and_orgs.sql` — Profiles, organizations, memberships, invitations, RBAC helpers, audit log triggers, and onboarding RPCs
2. `00002_milestone1_people_households.sql` — People, households, household members, trigram search indexes, and RLS
3. `00003_milestone1_cases_tasks.sql` — Cases, notes, tasks, appointments, RLS, and close/reopen RPCs
4. `00004_grant_table_privileges.sql` — Least-privilege PostgreSQL `GRANT` permissions for `authenticated` and `service_role`

> **Tip for local testing:** Hosted Supabase projects limit built-in confirmation emails to 2/hour. For local dev, disable **Confirm email** under **Supabase → Authentication → Providers → Email** or create a pre-confirmed user in **Authentication → Users**.

### 4. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Scripts & Verification

```bash
npm run typecheck    # TypeScript typecheck (tsc --noEmit)
npm run lint         # ESLint check
npm test             # Vitest unit tests (tests/unit/)
npm run build        # Production Next.js build
npm run test:e2e     # Playwright smoke tests (tests/e2e/)
```

Run the real-Postgres cross-tenant RLS isolation suite against a running Supabase instance:

```bash
TEST_SUPABASE_URL=... \
TEST_SUPABASE_ANON_KEY=... \
TEST_SUPABASE_SERVICE_ROLE_KEY=... \
npm run test:rls
```

---

## Project Structure

```text
.
├── .github/
│   └── workflows/
│       ├── ci.yml                # Typecheck, lint, unit tests, Supabase RLS tests & Playwright E2E
│       └── deploy.yml            # Gated Vercel production deploy workflow
├── examples/
│   └── screenshots/              # UI screenshots referenced in README
├── skills/                       # UI, layout, and accessibility review guidelines
├── src/
│   ├── app/
│   │   ├── (auth)/               # Sign-in, sign-up, forgot/reset password
│   │   ├── auth/callback/        # Supabase Auth PKCE callback route
│   │   ├── invite/[token]/       # Staff invitation acceptance page
│   │   ├── onboarding/           # Workspace creation & switcher entry
│   │   └── org/[slug]/           # URL-scoped multi-tenant workspace pages
│   ├── components/
│   │   ├── layout/               # Responsive AppShell, OrgSwitcher, NetworkStatusBadge
│   │   └── ui/                   # Accessible reusable UI primitives
│   ├── features/                 # Modular domain logic (auth, organizations, people, households, cases, tasks, dashboard, audit)
│   ├── lib/                      # Supabase SSR/browser clients, env validation, RBAC presets, org resolver, audit helper
│   ├── types/                    # Strict Supabase Database types
│   └── middleware.ts             # Supabase session refresh middleware
├── supabase/
│   ├── config.toml               # Local Supabase CLI configuration
│   └── migrations/               # Ordered PostgreSQL migrations (00001–00004)
├── tests/
│   ├── unit/                     # Vitest unit tests (RBAC, Zod schemas, env validation, utilities)
│   ├── integration/              # Real-Postgres cross-organization RLS isolation tests
│   └── e2e/                      # Playwright smoke tests
├── AGENTS.md                     # Engineering & security rules for contributors/agents
├── .env.example                  # Environment variable template
└── package.json
```

---

## Deployment (Vercel Demo Workflow)

Production deployment is configured in [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) (`verify` → `vercel pull` → `vercel build --prod` → `vercel deploy --prebuilt --prod`):

1. Link the repository to a Vercel project and set `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SUPABASE_URL`, and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
2. Add `<your-vercel-url>/auth/callback` under **Supabase → Authentication → URL Configuration → Redirect URLs**.
3. In GitHub (**Settings → Secrets and variables → Actions**), configure secrets `VERCEL_TOKEN`, `VERCEL_ORG_ID`, and `VERCEL_PROJECT_ID`, and set repository variable `ENABLE_VERCEL_DEPLOY=true` (or run manually via **Actions → Deploy to Vercel → Run workflow**).

---

## Planned Roadmap (Milestones 2 & 3)

- **Milestone 2:** Configurable programs with dynamic schemas, atomic inventory ledger & distributions, organization-scoped resource directory & referrals, private document storage via signed URLs, and coordinator-managed volunteer shifts & attendance.
- **Milestone 3:** Reporting & Recharts visualizations, formula-safe CSV exports, MapLibre geographic coordination, Resend email reminders & in-app notifications, and targeted offline field support (Dexie.js + Serwist PWA).
