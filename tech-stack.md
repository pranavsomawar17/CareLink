# AidBridge — Technology Stack

Every technology choice optimizes for **tenant security, low-bandwidth reliability, maintainability by small teams, and affordable infrastructure**.

## Application & UI

| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js (App Router)** | Server Components keep client JS bundles small for slow connections; Server Actions simplify validated mutations. |
| Language | **TypeScript (`strict: true`)** | End-to-end type safety across Zod schemas, server actions, and generated Supabase types. |
| Styling | **Tailwind CSS v4** | Zero-runtime utility CSS with consistent spacing and mobile-first responsive utilities. |
| Components | **shadcn/ui + Radix UI + Lucide Icons** | Accessible primitives (keyboard navigation, ARIA, screen-reader semantics) owned directly in the repo. |
| Forms & Validation | **Zod + React Hook Form** | Shared validation between client forms, Server Actions, dynamic program schemas, and offline sync replay. |
| Charts (M3) | **Recharts** | Lightweight React-native charts for organization reporting. |

## Backend, Data & Auth

| Layer | Choice | Why |
|---|---|---|
| Database | **Supabase PostgreSQL** | Managed Postgres with relational integrity, `pg_trgm` fuzzy search, JSONB custom fields, and Row Level Security. |
| Authentication | **Supabase Auth (SSR cookie flow)** | Email/password auth, verification, password resets, and server-verified JWTs via `@supabase/ssr`. |
| Transactions | **PostgreSQL RPC Functions** | Atomic multi-table operations (org creation, invite acceptance, inventory ledger deductions, case closure). |
| Storage (M2) | **Supabase Storage (Private buckets)** | Files scoped by `{organization_id}/...` and delivered only through short-lived server-generated signed URLs. |
| Email (M3) | **Resend** | Clean API for invitations and scheduled reminder emails. |

## Offline, Maps & Connectivity

| Layer | Choice | Why |
|---|---|---|
| Client Read Cache | **TanStack Query** | Smooth loading/error states, deduped fetches, and background refresh. |
| Offline Store (M3) | **Dexie.js (IndexedDB)** | Scoped per `(userId, organizationId)` for assigned read cache and targeted field write queue. |
| PWA Shell (M3) | **Serwist** | Modern Next.js App Router service worker for static shell assets only (no authenticated HTML/PII cached in SW). |
| Maps (M3) | **MapLibre GL JS** | OSM-compatible vector tiles via `NEXT_PUBLIC_MAP_STYLE_URL` with zero-tile list fallback. |

## Testing & Tooling

| Layer | Choice | Why |
|---|---|---|
| Unit & Integration | **Vitest** | Fast unit tests (Zod, RBAC, CSV sanitization) and integration tests against local Supabase Postgres for RLS verification. |
| End-to-End | **Playwright** | Verifies auth, org switching, mobile responsiveness, case flows, and offline queue behavior. |
| Deployment | **Vercel + Supabase** | Predictable hosting, scheduled cron triggers (`CRON_SECRET`), and managed backups. |
