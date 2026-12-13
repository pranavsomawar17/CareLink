# AidBridge (CareLink)

**Multi-Tenant Community Assistance, Case Management & Resource Coordination Platform**

AidBridge is a multi-organization community assistance platform built for NGOs, food banks, shelters, and community relief teams. It brings multi-tenant workspaces, beneficiary/household tracking, case management, tasks, and immutable audit trails into one mobile-first web application backed by Supabase PostgreSQL and Row Level Security.

---

## Implemented Features (Milestone 1)

- **Authentication & Accounts:** Email/password registration, sign-in, password reset, email verification callback, and account deactivation checks (`/sign-up`, `/sign-in`, `/forgot-password`, `/reset-password`, `/auth/callback`).
- **URL-Scoped Multi-Organization Workspaces:** Onboarding (`/onboarding`), workspace switcher (`/org/[slug]/...`), staff email token invitations (`/invite/[token]`), and member management (`/org/[slug]/settings`).
- **Capability-Based RBAC + PostgreSQL RLS:** 7 role presets (`Owner`, `Administrator`, `Case Worker`, `Field Worker`, `Volunteer Coordinator`, `Inventory Manager`, `Viewer`) backed by non-recursive `SECURITY DEFINER` RLS helpers (`is_active_org_member`, `has_org_capability`).
- **People Management (`/org/[slug]/people`):** Deterministic org-scoped codes (`PER-00001`), search, fuzzy duplicate-person warnings, optional worker assignment during registration, and record archival.
- **Household Management (`/org/[slug]/households`):** Deterministic codes (`HH-00001`), member relationships, approximate coordinates rounded to 2 decimal places (`~1.1 km`) for map privacy, and `people:read_pii`-gated exact addresses.
- **Cases & Tasks (`/org/[slug]/cases`, `/org/[slug]/tasks`):** Case creation, status workflow (`new`, `assessment`, `active`, `waiting`, `resolved`, `closed`), priorities, worker assignment, internal notes, overdue task tracking, and atomic `close_case_with_audit` / `reopen_case_with_audit` PostgreSQL RPCs.
- **Live Dashboard & Audit Log (`/org/[slug]/dashboard`, `/org/[slug]/audit`):** Real-time PostgreSQL aggregations (zero hardcoded stats) and append-only `audit_logs` protected by database triggers.
- **CI/CD Pipelines:** Automated TypeScript, ESLint, Vitest unit tests, local Supabase RLS isolation tests, Playwright smoke tests (`.github/workflows/ci.yml`), and gated Vercel production deployment (`.github/workflows/deploy.yml`).

---

## Planned Roadmap (Not Yet Built)

- **Milestone 2:** Configurable programs with dynamic schemas, atomic inventory ledger & distributions, organization-scoped resource directory & referrals, private document uploads via signed URLs, and coordinator-managed volunteer shifts & attendance.
- **Milestone 3:** Reporting & Recharts visualizations, formula-safe CSV exports, MapLibre geographic coordination, Resend email reminders & in-app notifications, and targeted offline field support (Dexie.js + Serwist PWA).

---

## Technology Stack (Installed)

- **Framework & Language:** Next.js 15 (App Router), React 19, TypeScript (`strict: true`)
- **Styling & UI:** Tailwind CSS v4, `class-variance-authority`, `clsx`, `tailwind-merge`, `lucide-react`
- **Validation:** Zod
- **Backend & Database:** Supabase (`@supabase/supabase-js`, `@supabase/ssr`), PostgreSQL, Row Level Security, PL/pgSQL RPCs
- **Testing & Quality:** Vitest, Playwright, ESLint (`eslint-config-next`)

---

## Getting Started

### Prerequisites

- Node.js LTS (`>= 20`)
- npm
- A Supabase project (hosted or local via Supabase CLI + Docker)

### 1. Clone and install dependencies

```bash
git clone https://github.com/pranavsomawar17/CareLink.git
cd CareLink
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Set your Supabase credentials in `.env.local`:

```env
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

Never commit `.env.local` or expose `SUPABASE_SERVICE_ROLE_KEY` in client code.

### 3. Apply database migrations

Run the ordered SQL migrations in `supabase/migrations/` (`00001` through `00004`) via Supabase SQL Editor or `supabase db push` / `supabase start`.

### 4. Start development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Scripts & Verification

```bash
npm run typecheck    # TypeScript check (tsc --noEmit)
npm run lint         # ESLint check
npm test             # Vitest unit tests (tests/unit/)
npm run build        # Production Next.js build
npm run test:e2e     # Playwright smoke tests (tests/e2e/)
```

To run the real-Postgres cross-tenant RLS isolation suite against a running Supabase instance:

```bash
TEST_SUPABASE_URL=... \
TEST_SUPABASE_ANON_KEY=... \
TEST_SUPABASE_SERVICE_ROLE_KEY=... \
npm run test:rls
```

---

## Project Structure

```text
src/
  app/                  # Next.js App Router pages, auth routes, and /org/[slug]/ workspace
  components/
    ui/                 # Accessible reusable UI primitives
    layout/             # Responsive workspace shell, org switcher, network status badge
  features/             # Domain modules (auth, organizations, people, households, cases, tasks, dashboard, audit)
  lib/                  # Supabase clients, env validation, RBAC presets, org context resolver, audit helper
  types/                # Strict Supabase Database types

supabase/
  config.toml           # Local Supabase CLI configuration
  migrations/           # Ordered PostgreSQL schema, RLS policies, grants, and RPC migrations

tests/
  unit/                 # Vitest unit tests (RBAC, Zod schemas, env validation, utilities)
  integration/          # Real-Postgres cross-organization RLS isolation tests
  e2e/                  # Playwright smoke tests

.github/
  workflows/            # CI (ci.yml) and gated Vercel deploy (deploy.yml)
```

---

## Deployment (Vercel Demo Workflow)

Production deployment is configured in [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) (using `vercel pull` → `vercel build --prod` → `vercel deploy --prebuilt --prod`) and gated so CI remains green until credentials are added:

1. Create/link a Vercel project for this repository and set these environment variables in Vercel:
   - `NEXT_PUBLIC_APP_URL` (`https://<your-project>.vercel.app`)
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
2. Add `<your-vercel-url>/auth/callback` to **Supabase → Authentication → URL Configuration → Redirect URLs**.
3. In GitHub (**Settings → Secrets and variables → Actions**), add secrets `VERCEL_TOKEN`, `VERCEL_ORG_ID`, and `VERCEL_PROJECT_ID`, then set variable `ENABLE_VERCEL_DEPLOY=true` (or trigger manually via **Actions → Deploy to Vercel → Run workflow**).
