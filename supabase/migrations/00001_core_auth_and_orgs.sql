-- AidBridge Milestone 1: Core Auth, Organizations, Capability RBAC, Sequences, Audit Logs

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 1. Profiles (mirrors auth.users)
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text NOT NULL DEFAULT '',
  phone text,
  avatar_url text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER profiles_set_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', '')
  )
  ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email,
        full_name = CASE
          WHEN public.profiles.full_name = '' THEN EXCLUDED.full_name
          ELSE public.profiles.full_name
        END;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. Organizations
CREATE TABLE public.organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(trim(name)) >= 2),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' AND char_length(slug) BETWEEN 2 AND 64),
  description text,
  contact_email text,
  contact_phone text,
  country text,
  logo_path text,
  settings jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER organizations_set_updated_at
  BEFORE UPDATE ON public.organizations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. Organization Memberships
CREATE TABLE public.organization_memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (
    role IN (
      'owner',
      'admin',
      'case_worker',
      'field_worker',
      'volunteer_coordinator',
      'inventory_manager',
      'viewer'
    )
  ),
  granted_capabilities text[] NOT NULL DEFAULT '{}',
  revoked_capabilities text[] NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  invited_by uuid REFERENCES public.profiles(id),
  joined_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, user_id)
);

CREATE INDEX idx_org_memberships_user ON public.organization_memberships(user_id, status);
CREATE INDEX idx_org_memberships_org ON public.organization_memberships(organization_id, status);

CREATE TRIGGER org_memberships_set_updated_at
  BEFORE UPDATE ON public.organization_memberships
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. Organization Invitations
CREATE TABLE public.organization_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  email text NOT NULL,
  role text NOT NULL CHECK (
    role IN (
      'admin',
      'case_worker',
      'field_worker',
      'volunteer_coordinator',
      'inventory_manager',
      'viewer'
    )
  ),
  granted_capabilities text[] NOT NULL DEFAULT '{}',
  token_hash text NOT NULL UNIQUE,
  invited_by uuid NOT NULL REFERENCES public.profiles(id),
  expires_at timestamptz NOT NULL,
  accepted_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_org_invitations_org ON public.organization_invitations(organization_id, email);

-- 5. Deterministic per-organization code sequences
CREATE TABLE public.organization_sequences (
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  entity_type text NOT NULL CHECK (entity_type IN ('person', 'household', 'case')),
  last_value integer NOT NULL DEFAULT 0,
  PRIMARY KEY (organization_id, entity_type)
);

-- 6. Append-only Audit Logs
CREATE TABLE public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  actor_id uuid REFERENCES public.profiles(id),
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_audit_logs_org_created ON public.audit_logs(organization_id, created_at DESC);
CREATE INDEX idx_audit_logs_entity ON public.audit_logs(organization_id, entity_type, entity_id);

CREATE OR REPLACE FUNCTION public.prevent_audit_log_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs is append-only and cannot be modified or deleted';
END;
$$;

CREATE TRIGGER audit_logs_immutable
  BEFORE UPDATE OR DELETE ON public.audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.prevent_audit_log_mutation();

-- 7. Capability Preset Mapping (must mirror src/lib/rbac/presets.ts)
CREATE OR REPLACE FUNCTION public.role_default_capabilities(p_role text)
RETURNS text[]
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE p_role
    WHEN 'owner' THEN ARRAY[
      'org:manage_settings','org:manage_members','org:transfer_ownership','audit:read',
      'people:read','people:read_pii','people:write',
      'cases:read','cases:write','cases:assign','cases:close',
      'programs:read','programs:manage','programs:enroll',
      'volunteers:read','volunteers:manage',
      'inventory:read','inventory:manage','inventory:distribute',
      'resources:read','resources:manage','referrals:write',
      'documents:read','documents:write',
      'reports:read','reports:export'
    ]::text[]
    WHEN 'admin' THEN ARRAY[
      'org:manage_settings','org:manage_members','audit:read',
      'people:read','people:read_pii','people:write',
      'cases:read','cases:write','cases:assign','cases:close',
      'programs:read','programs:manage','programs:enroll',
      'volunteers:read','volunteers:manage',
      'inventory:read','inventory:manage','inventory:distribute',
      'resources:read','resources:manage','referrals:write',
      'documents:read','documents:write',
      'reports:read','reports:export'
    ]::text[]
    WHEN 'case_worker' THEN ARRAY[
      'people:read','people:read_pii','people:write',
      'cases:read','cases:write','cases:assign','cases:close',
      'programs:read','programs:enroll',
      'inventory:read',
      'resources:read','resources:manage','referrals:write',
      'documents:read','documents:write',
      'reports:read','reports:export'
    ]::text[]
    WHEN 'field_worker' THEN ARRAY[
      'people:read','people:write',
      'cases:read','cases:write',
      'programs:read','programs:enroll',
      'inventory:read',
      'resources:read','referrals:write',
      'documents:write',
      'reports:read'
    ]::text[]
    WHEN 'volunteer_coordinator' THEN ARRAY[
      'volunteers:read','volunteers:manage',
      'resources:read',
      'reports:read','reports:export'
    ]::text[]
    WHEN 'inventory_manager' THEN ARRAY[
      'inventory:read','inventory:manage','inventory:distribute',
      'reports:read','reports:export'
    ]::text[]
    WHEN 'viewer' THEN ARRAY[
      'people:read','cases:read','programs:read','volunteers:read',
      'inventory:read','resources:read','reports:read'
    ]::text[]
    ELSE ARRAY[]::text[]
  END;
$$;

-- 8. Non-recursive SECURITY DEFINER RLS helpers
CREATE OR REPLACE FUNCTION public.is_active_org_member(p_org_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.organization_memberships m
    JOIN public.profiles p ON p.id = m.user_id
    JOIN public.organizations o ON o.id = m.organization_id
    WHERE m.organization_id = p_org_id
      AND m.user_id = auth.uid()
      AND m.status = 'active'
      AND p.is_active = true
      AND o.archived_at IS NULL
  );
$$;

CREATE OR REPLACE FUNCTION public.has_org_capability(p_org_id uuid, p_capability text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.organization_memberships m
    JOIN public.profiles p ON p.id = m.user_id
    JOIN public.organizations o ON o.id = m.organization_id
    WHERE m.organization_id = p_org_id
      AND m.user_id = auth.uid()
      AND m.status = 'active'
      AND p.is_active = true
      AND o.archived_at IS NULL
      AND (
        m.role = 'owner'
        OR (
          (
            p_capability = ANY(public.role_default_capabilities(m.role))
            OR p_capability = ANY(m.granted_capabilities)
          )
          AND NOT (p_capability = ANY(m.revoked_capabilities))
        )
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.shares_active_org(p_target_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.organization_memberships me
    JOIN public.organization_memberships them ON them.organization_id = me.organization_id
    JOIN public.profiles p ON p.id = me.user_id
    WHERE me.user_id = auth.uid()
      AND me.status = 'active'
      AND p.is_active = true
      AND them.user_id = p_target_user_id
  );
$$;

-- 9. Atomic code sequence generator
CREATE OR REPLACE FUNCTION public.next_org_code(
  p_org_id uuid,
  p_entity_type text,
  p_prefix text
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_next integer;
BEGIN
  IF NOT public.is_active_org_member(p_org_id) THEN
    RAISE EXCEPTION 'Unauthorized organization access';
  END IF;

  INSERT INTO public.organization_sequences (organization_id, entity_type, last_value)
  VALUES (p_org_id, p_entity_type, 1)
  ON CONFLICT (organization_id, entity_type)
  DO UPDATE SET last_value = public.organization_sequences.last_value + 1
  RETURNING last_value INTO v_next;

  RETURN p_prefix || '-' || lpad(v_next::text, 5, '0');
END;
$$;

-- 10. Atomic Organization Creation RPC
CREATE OR REPLACE FUNCTION public.create_organization_with_owner(
  p_name text,
  p_slug text,
  p_description text DEFAULT NULL,
  p_contact_email text DEFAULT NULL,
  p_country text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_org_id uuid;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = v_user_id AND is_active = true
  ) THEN
    RAISE EXCEPTION 'Active user profile required';
  END IF;

  INSERT INTO public.organizations (
    name,
    slug,
    description,
    contact_email,
    country,
    created_by
  )
  VALUES (
    trim(p_name),
    lower(trim(p_slug)),
    NULLIF(trim(COALESCE(p_description, '')), ''),
    NULLIF(trim(COALESCE(p_contact_email, '')), ''),
    NULLIF(trim(COALESCE(p_country, '')), ''),
    v_user_id
  )
  RETURNING id INTO v_org_id;

  INSERT INTO public.organization_memberships (
    organization_id,
    user_id,
    role,
    status,
    invited_by
  )
  VALUES (
    v_org_id,
    v_user_id,
    'owner',
    'active',
    v_user_id
  );

  INSERT INTO public.audit_logs (
    organization_id,
    actor_id,
    action,
    entity_type,
    entity_id,
    metadata
  )
  VALUES (
    v_org_id,
    v_user_id,
    'organization.created',
    'organization',
    v_org_id,
    jsonb_build_object('slug', lower(trim(p_slug)), 'name', trim(p_name))
  );

  RETURN v_org_id;
END;
$$;

-- 11. Atomic Invitation Acceptance RPC
CREATE OR REPLACE FUNCTION public.accept_organization_invitation(p_token_hash text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_user_email text;
  v_invite public.organization_invitations%ROWTYPE;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT email INTO v_user_email
  FROM public.profiles
  WHERE id = v_user_id AND is_active = true;

  IF v_user_email IS NULL THEN
    RAISE EXCEPTION 'Active user profile required';
  END IF;

  SELECT * INTO v_invite
  FROM public.organization_invitations
  WHERE token_hash = p_token_hash
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invitation not found';
  END IF;

  IF v_invite.revoked_at IS NOT NULL THEN
    RAISE EXCEPTION 'Invitation has been revoked';
  END IF;

  IF v_invite.accepted_at IS NOT NULL THEN
    RAISE EXCEPTION 'Invitation has already been accepted';
  END IF;

  IF v_invite.expires_at <= now() THEN
    RAISE EXCEPTION 'Invitation has expired';
  END IF;

  IF lower(trim(v_invite.email)) <> lower(trim(v_user_email)) THEN
    RAISE EXCEPTION 'Invitation email does not match signed-in account';
  END IF;

  INSERT INTO public.organization_memberships (
    organization_id,
    user_id,
    role,
    granted_capabilities,
    status,
    invited_by
  )
  VALUES (
    v_invite.organization_id,
    v_user_id,
    v_invite.role,
    v_invite.granted_capabilities,
    'active',
    v_invite.invited_by
  )
  ON CONFLICT (organization_id, user_id) DO UPDATE
    SET role = EXCLUDED.role,
        granted_capabilities = EXCLUDED.granted_capabilities,
        status = 'active';

  UPDATE public.organization_invitations
  SET accepted_at = now()
  WHERE id = v_invite.id;

  INSERT INTO public.audit_logs (
    organization_id,
    actor_id,
    action,
    entity_type,
    entity_id,
    metadata
  )
  VALUES (
    v_invite.organization_id,
    v_user_id,
    'member.invitation_accepted',
    'organization_invitation',
    v_invite.id,
    jsonb_build_object('role', v_invite.role)
  );

  RETURN v_invite.organization_id;
END;
$$;

-- 12. Enable RLS & Policies
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_sequences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- profiles
CREATE POLICY profiles_select ON public.profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.shares_active_org(id));

CREATE POLICY profiles_update_self ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- organizations (insert restricted to create_organization_with_owner RPC)
CREATE POLICY organizations_select ON public.organizations
  FOR SELECT TO authenticated
  USING (public.is_active_org_member(id));

CREATE POLICY organizations_update ON public.organizations
  FOR UPDATE TO authenticated
  USING (public.has_org_capability(id, 'org:manage_settings'))
  WITH CHECK (public.has_org_capability(id, 'org:manage_settings'));

-- organization_memberships
CREATE POLICY org_memberships_select ON public.organization_memberships
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_active_org_member(organization_id));

CREATE POLICY org_memberships_insert ON public.organization_memberships
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_org_capability(organization_id, 'org:manage_members')
    AND role <> 'owner'
  );

CREATE POLICY org_memberships_update ON public.organization_memberships
  FOR UPDATE TO authenticated
  USING (
    public.has_org_capability(organization_id, 'org:manage_members')
    AND (
      role <> 'owner'
      OR public.has_org_capability(organization_id, 'org:transfer_ownership')
    )
  )
  WITH CHECK (
    public.has_org_capability(organization_id, 'org:manage_members')
    AND (
      role <> 'owner'
      OR public.has_org_capability(organization_id, 'org:transfer_ownership')
    )
  );

-- organization_invitations
CREATE POLICY org_invitations_select ON public.organization_invitations
  FOR SELECT TO authenticated
  USING (public.has_org_capability(organization_id, 'org:manage_members'));

CREATE POLICY org_invitations_insert ON public.organization_invitations
  FOR INSERT TO authenticated
  WITH CHECK (public.has_org_capability(organization_id, 'org:manage_members'));

CREATE POLICY org_invitations_update ON public.organization_invitations
  FOR UPDATE TO authenticated
  USING (public.has_org_capability(organization_id, 'org:manage_members'))
  WITH CHECK (public.has_org_capability(organization_id, 'org:manage_members'));

-- organization_sequences (direct access denied; managed by next_org_code RPC)
CREATE POLICY org_sequences_select ON public.organization_sequences
  FOR SELECT TO authenticated
  USING (public.is_active_org_member(organization_id));

-- audit_logs
CREATE POLICY audit_logs_select ON public.audit_logs
  FOR SELECT TO authenticated
  USING (public.has_org_capability(organization_id, 'audit:read'));

CREATE POLICY audit_logs_insert ON public.audit_logs
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_active_org_member(organization_id)
    AND (actor_id IS NULL OR actor_id = auth.uid())
  );
