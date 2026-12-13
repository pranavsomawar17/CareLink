# AidBridge — Database Schema Specification

PostgreSQL (Supabase) schema organized across Milestones 1–3. Every tenant-owned table includes `organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE` and has Row Level Security enabled.

## Extensions

- `pgcrypto` (`gen_random_uuid()`)
- `pg_trgm` (fuzzy trigram duplicate detection and search on names/codes)

---

## Milestone 1 Tables

### `profiles`
Mirrors authenticated `auth.users` profiles (created via `on_auth_user_created` trigger).
- `id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE`
- `email text NOT NULL`
- `full_name text NOT NULL DEFAULT ''`
- `phone text`
- `avatar_url text`
- `is_active boolean NOT NULL DEFAULT true`
- `created_at timestamptz NOT NULL DEFAULT now()`
- `updated_at timestamptz NOT NULL DEFAULT now()`

### `organizations`
- `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`
- `name text NOT NULL`
- `slug text NOT NULL UNIQUE` (`^[a-z0-9]+(?:-[a-z0-9]+)*$`)
- `description text`
- `contact_email text`
- `contact_phone text`
- `country text`
- `logo_path text`
- `settings jsonb NOT NULL DEFAULT '{}'::jsonb` (retention days, default preferences)
- `created_by uuid NOT NULL REFERENCES profiles(id)`
- `archived_at timestamptz`
- `created_at timestamptz NOT NULL DEFAULT now()`
- `updated_at timestamptz NOT NULL DEFAULT now()`

### `organization_memberships`
- `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`
- `organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE`
- `user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE`
- `role text NOT NULL CHECK (role IN ('owner','admin','case_worker','field_worker','volunteer_coordinator','inventory_manager','viewer'))`
- `granted_capabilities text[] NOT NULL DEFAULT '{}'`
- `revoked_capabilities text[] NOT NULL DEFAULT '{}'`
- `status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended'))`
- `invited_by uuid REFERENCES profiles(id)`
- `joined_at timestamptz NOT NULL DEFAULT now()`
- `created_at timestamptz NOT NULL DEFAULT now()`
- `updated_at timestamptz NOT NULL DEFAULT now()`
- `UNIQUE (organization_id, user_id)`

### `organization_invitations`
- `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`
- `organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE`
- `email text NOT NULL`
- `role text NOT NULL CHECK (role IN ('admin','case_worker','field_worker','volunteer_coordinator','inventory_manager','viewer'))`
- `granted_capabilities text[] NOT NULL DEFAULT '{}'`
- `token_hash text NOT NULL UNIQUE` (SHA-256 hex of opaque invite token; raw token sent only by email/link once)
- `invited_by uuid NOT NULL REFERENCES profiles(id)`
- `expires_at timestamptz NOT NULL`
- `accepted_at timestamptz`
- `revoked_at timestamptz`
- `created_at timestamptz NOT NULL DEFAULT now()`

### `organization_sequences`
Deterministic human-readable codes per organization (`PER-00001`, `HH-00001`, `CASE-00001`).
- `organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE`
- `entity_type text NOT NULL CHECK (entity_type IN ('person','household','case'))`
- `last_value integer NOT NULL DEFAULT 0`
- `PRIMARY KEY (organization_id, entity_type)`

### `households`
- `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`
- `organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE`
- `household_code text NOT NULL` (`UNIQUE (organization_id, household_code)`)
- `display_name text NOT NULL`
- `general_area text NOT NULL DEFAULT ''` (neighborhood/ward/postal area)
- `exact_address text` (optional; masked unless user holds `people:read_pii`)
- `approx_lat double precision` (grid-rounded to ~0.01 deg for map privacy)
- `approx_lng double precision`
- `assigned_worker_id uuid REFERENCES profiles(id)`
- `notes text`
- `version integer NOT NULL DEFAULT 1`
- `archived_at timestamptz`
- `created_by uuid NOT NULL REFERENCES profiles(id)`
- `created_at timestamptz NOT NULL DEFAULT now()`
- `updated_at timestamptz NOT NULL DEFAULT now()`

### `people`
- `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`
- `organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE`
- `person_code text NOT NULL` (`UNIQUE (organization_id, person_code)`)
- `full_name text NOT NULL`
- `preferred_name text`
- `phone text`
- `email text`
- `general_area text NOT NULL DEFAULT ''`
- `birth_year integer CHECK (birth_year IS NULL OR (birth_year >= 1900 AND birth_year <= 2100))` (avoids unnecessary full DOB collection)
- `gender text`
- `assigned_worker_id uuid REFERENCES profiles(id)`
- `notes text`
- `version integer NOT NULL DEFAULT 1`
- `archived_at timestamptz`
- `created_by uuid NOT NULL REFERENCES profiles(id)`
- `created_at timestamptz NOT NULL DEFAULT now()`
- `updated_at timestamptz NOT NULL DEFAULT now()`

Indexes: `GIN (full_name gin_trgm_ops)` and `(organization_id, phone)` for duplicate detection.

### `household_members`
- `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`
- `organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE`
- `household_id uuid NOT NULL REFERENCES households(id) ON DELETE CASCADE`
- `person_id uuid NOT NULL REFERENCES people(id) ON DELETE CASCADE`
- `relationship text NOT NULL` (`head`, `spouse`, `child`, `dependent`, `relative`, `other`)
- `is_primary_contact boolean NOT NULL DEFAULT false`
- `created_at timestamptz NOT NULL DEFAULT now()`
- `UNIQUE (household_id, person_id)`

### `cases`
- `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`
- `organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE`
- `case_number text NOT NULL` (`UNIQUE (organization_id, case_number)`)
- `title text NOT NULL`
- `case_type text NOT NULL`
- `description text`
- `household_id uuid REFERENCES households(id) ON DELETE RESTRICT`
- `person_id uuid REFERENCES people(id) ON DELETE RESTRICT`
- `assigned_worker_id uuid REFERENCES profiles(id)`
- `priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low','medium','high','urgent'))`
- `status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','assessment','active','waiting','resolved','closed'))`
- `opened_at timestamptz NOT NULL DEFAULT now()`
- `closed_at timestamptz`
- `closed_by uuid REFERENCES profiles(id)`
- `closure_reason text`
- `version integer NOT NULL DEFAULT 1`
- `archived_at timestamptz`
- `created_by uuid NOT NULL REFERENCES profiles(id)`
- `created_at timestamptz NOT NULL DEFAULT now()`
- `updated_at timestamptz NOT NULL DEFAULT now()`
- `CHECK (household_id IS NOT NULL OR person_id IS NOT NULL)`

### `case_notes`
- `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`
- `organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE`
- `case_id uuid NOT NULL REFERENCES cases(id) ON DELETE CASCADE`
- `author_id uuid NOT NULL REFERENCES profiles(id)`
- `body text NOT NULL`
- `is_internal boolean NOT NULL DEFAULT true`
- `idempotency_key text` (`UNIQUE (organization_id, idempotency_key) WHERE idempotency_key IS NOT NULL`)
- `created_at timestamptz NOT NULL DEFAULT now()`
- `updated_at timestamptz NOT NULL DEFAULT now()`

### `case_tasks`
- `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`
- `organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE`
- `case_id uuid REFERENCES cases(id) ON DELETE CASCADE` (nullable to allow standalone staff tasks)
- `title text NOT NULL`
- `description text`
- `assigned_to uuid REFERENCES profiles(id)`
- `due_at timestamptz`
- `priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low','medium','high','urgent'))`
- `status text NOT NULL DEFAULT 'todo' CHECK (status IN ('todo','in_progress','done','cancelled'))`
- `completed_at timestamptz`
- `version integer NOT NULL DEFAULT 1`
- `created_by uuid NOT NULL REFERENCES profiles(id)`
- `created_at timestamptz NOT NULL DEFAULT now()`
- `updated_at timestamptz NOT NULL DEFAULT now()`

### `appointments`
- `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`
- `organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE`
- `case_id uuid REFERENCES cases(id) ON DELETE CASCADE`
- `person_id uuid REFERENCES people(id) ON DELETE SET NULL`
- `household_id uuid REFERENCES households(id) ON DELETE SET NULL`
- `assigned_to uuid REFERENCES profiles(id)`
- `title text NOT NULL`
- `location text`
- `starts_at timestamptz NOT NULL`
- `ends_at timestamptz`
- `status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','completed','cancelled','no_show'))`
- `notes text`
- `created_by uuid NOT NULL REFERENCES profiles(id)`
- `created_at timestamptz NOT NULL DEFAULT now()`
- `updated_at timestamptz NOT NULL DEFAULT now()`

### `audit_logs`
Append-only operational history (RLS permits `INSERT` for authorized actions and `SELECT` for `audit:read`; triggers/RLS forbid `UPDATE` and `DELETE`).
- `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`
- `organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE`
- `actor_id uuid REFERENCES profiles(id)`
- `action text NOT NULL` (e.g. `case.created`, `case.closed`, `member.role_updated`, `export.csv`)
- `entity_type text NOT NULL`
- `entity_id uuid`
- `metadata jsonb NOT NULL DEFAULT '{}'::jsonb` (sanitized summary; never store secrets or full document blobs)
- `created_at timestamptz NOT NULL DEFAULT now()`

---

## Milestone 2 & 3 Tables (Planned Schema)

- **`programs`:** `id`, `organization_id`, `name`, `description`, `eligibility_notes`, `form_schema jsonb` (array of field definitions), `capacity integer`, `waitlist_enabled boolean`, `starts_on date`, `ends_on date`, `is_active boolean`, `created_by`, timestamps.
- **`program_enrollments`:** `id`, `organization_id`, `program_id`, `person_id`, `household_id`, `status` (`applied|waitlisted|enrolled|completed|exited`), `custom_data jsonb`, `enrolled_at`, `completed_at`, `created_by`, timestamps (`CHECK (person_id IS NOT NULL OR household_id IS NOT NULL)`).
- **`inventory_categories` & `inventory_items`:** `id`, `organization_id`, `category_id`, `sku`, `name`, `unit`, `location`, `current_quantity integer NOT NULL DEFAULT 0 CHECK (current_quantity >= 0)`, `minimum_stock_level integer NOT NULL DEFAULT 0`, `is_active`, timestamps.
- **`inventory_transactions`:** append-only ledger (`id`, `organization_id`, `item_id`, `tx_type` `'received'|'distributed'|'adjustment'`, `quantity_delta integer`, `balance_after integer`, `case_id`, `program_id`, `person_id`, `household_id`, `notes`, `performed_by`, `created_at`).
- **`resource_listings` & `referrals`:** org-scoped service directory (`name`, `category`, `provider_name`, `contact_info jsonb`, `general_area`, `approx_lat`, `approx_lng`, `eligibility_notes`, `operating_hours`, `referral_instructions`, `is_active`) and referrals (`case_id`, `resource_listing_id`, `reason`, `status`, `follow_up_on`, `outcome`, `created_by`).
- **`documents`:** `id`, `organization_id`, `entity_type` (`case|household|person`), `entity_id`, `storage_path`, `file_name`, `mime_type`, `size_bytes`, `category`, `restricted_to_case_roles boolean`, `uploaded_by`, `deleted_at`, `retention_until`.
- **`volunteers`, `volunteer_shifts`, `volunteer_attendance`:** coordinator-managed directory records (`full_name`, `contact`, `skills text[]`, `availability jsonb`, `is_active`), shifts (`title`, `starts_at`, `ends_at`, `location`, `capacity`, `coordinator_id`), and attendance (`shift_id`, `volunteer_id`, `status`, `checked_in_at`, `checked_out_at`, `logged_minutes`).
- **`notifications` & `notification_preferences`:** per-user in-app notifications (`organization_id`, `user_id`, `type`, `title`, `body`, `link_path`, `read_at`, `created_at`) and channel toggles.

---

## Core SQL Helper Functions & RPCs

- `public.role_default_capabilities(p_role text) RETURNS text[]` — `IMMUTABLE` SQL mapping matching TypeScript presets.
- `public.is_active_org_member(p_org_id uuid) RETURNS boolean` — `SECURITY DEFINER`, checks active membership and active user profile.
- `public.has_org_capability(p_org_id uuid, p_cap text) RETURNS boolean` — `SECURITY DEFINER`, checks `owner` or capability grant minus revocation.
- `public.next_org_code(p_org_id uuid, p_entity_type text, p_prefix text) RETURNS text` — locked atomic counter in `organization_sequences`.
- `public.create_organization_with_owner(p_name text, p_slug text, p_description text, p_contact_email text, p_country text) RETURNS uuid` — atomic org creation + `owner` membership + audit entry.
- `public.accept_organization_invitation(p_token_hash text) RETURNS uuid` — validates invite token, checks email match, inserts active membership, updates invite, writes audit entry.
- `public.close_case_with_audit(p_org_id uuid, p_case_id uuid, p_reason text, p_expected_version integer) RETURNS cases` — checks `cases:close`, updates status + version, inserts `audit_logs`.
- `public.record_inventory_transaction(...)` (M2) — locks item row, verifies non-negative stock, appends ledger row, updates balance, emits low-stock alert + audit entry.
