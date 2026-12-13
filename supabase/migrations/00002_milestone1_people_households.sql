-- AidBridge Milestone 1: Households, People, and Household Members
SET search_path = public, extensions;

CREATE TABLE public.households (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  household_code text NOT NULL,
  display_name text NOT NULL CHECK (char_length(trim(display_name)) >= 1),
  general_area text NOT NULL DEFAULT '',
  exact_address text,
  approx_lat double precision,
  approx_lng double precision,
  assigned_worker_id uuid REFERENCES public.profiles(id),
  notes text,
  version integer NOT NULL DEFAULT 1,
  archived_at timestamptz,
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, household_code)
);

CREATE INDEX idx_households_org_active ON public.households(organization_id, archived_at, created_at DESC);
CREATE INDEX idx_households_name_trgm ON public.households USING gin (display_name gin_trgm_ops);

CREATE TRIGGER households_set_updated_at
  BEFORE UPDATE ON public.households
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.assign_household_code()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.household_code IS NULL OR trim(NEW.household_code) = '' THEN
    NEW.household_code := public.next_org_code(NEW.organization_id, 'household', 'HH');
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER households_assign_code
  BEFORE INSERT ON public.households
  FOR EACH ROW EXECUTE FUNCTION public.assign_household_code();

CREATE TABLE public.people (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  person_code text NOT NULL,
  full_name text NOT NULL CHECK (char_length(trim(full_name)) >= 1),
  preferred_name text,
  phone text,
  email text,
  general_area text NOT NULL DEFAULT '',
  birth_year integer CHECK (birth_year IS NULL OR (birth_year >= 1900 AND birth_year <= 2100)),
  gender text,
  assigned_worker_id uuid REFERENCES public.profiles(id),
  notes text,
  version integer NOT NULL DEFAULT 1,
  archived_at timestamptz,
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, person_code)
);

CREATE INDEX idx_people_org_active ON public.people(organization_id, archived_at, created_at DESC);
CREATE INDEX idx_people_name_trgm ON public.people USING gin (full_name gin_trgm_ops);
CREATE INDEX idx_people_org_phone ON public.people(organization_id, phone) WHERE phone IS NOT NULL;

CREATE TRIGGER people_set_updated_at
  BEFORE UPDATE ON public.people
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.assign_person_code()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.person_code IS NULL OR trim(NEW.person_code) = '' THEN
    NEW.person_code := public.next_org_code(NEW.organization_id, 'person', 'PER');
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER people_assign_code
  BEFORE INSERT ON public.people
  FOR EACH ROW EXECUTE FUNCTION public.assign_person_code();

CREATE TABLE public.household_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  household_id uuid NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  person_id uuid NOT NULL REFERENCES public.people(id) ON DELETE CASCADE,
  relationship text NOT NULL CHECK (
    relationship IN ('head', 'spouse', 'child', 'dependent', 'relative', 'other')
  ),
  is_primary_contact boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (household_id, person_id)
);

CREATE INDEX idx_household_members_household ON public.household_members(organization_id, household_id);
CREATE INDEX idx_household_members_person ON public.household_members(organization_id, person_id);

-- Enforce same-organization integrity across household_members
CREATE OR REPLACE FUNCTION public.verify_household_member_org()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_hh_org uuid;
  v_person_org uuid;
BEGIN
  SELECT organization_id INTO v_hh_org FROM public.households WHERE id = NEW.household_id;
  SELECT organization_id INTO v_person_org FROM public.people WHERE id = NEW.person_id;

  IF v_hh_org IS DISTINCT FROM NEW.organization_id OR v_person_org IS DISTINCT FROM NEW.organization_id THEN
    RAISE EXCEPTION 'Household and person must belong to the same organization';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER household_members_verify_org
  BEFORE INSERT OR UPDATE ON public.household_members
  FOR EACH ROW EXECUTE FUNCTION public.verify_household_member_org();

-- RLS
ALTER TABLE public.households ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.people ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.household_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY households_select ON public.households
  FOR SELECT TO authenticated
  USING (public.has_org_capability(organization_id, 'people:read'));

CREATE POLICY households_insert ON public.households
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_org_capability(organization_id, 'people:write')
    AND created_by = auth.uid()
  );

CREATE POLICY households_update ON public.households
  FOR UPDATE TO authenticated
  USING (public.has_org_capability(organization_id, 'people:write'))
  WITH CHECK (public.has_org_capability(organization_id, 'people:write'));

CREATE POLICY people_select ON public.people
  FOR SELECT TO authenticated
  USING (public.has_org_capability(organization_id, 'people:read'));

CREATE POLICY people_insert ON public.people
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_org_capability(organization_id, 'people:write')
    AND created_by = auth.uid()
  );

CREATE POLICY people_update ON public.people
  FOR UPDATE TO authenticated
  USING (public.has_org_capability(organization_id, 'people:write'))
  WITH CHECK (public.has_org_capability(organization_id, 'people:write'));

CREATE POLICY household_members_select ON public.household_members
  FOR SELECT TO authenticated
  USING (public.has_org_capability(organization_id, 'people:read'));

CREATE POLICY household_members_insert ON public.household_members
  FOR INSERT TO authenticated
  WITH CHECK (public.has_org_capability(organization_id, 'people:write'));

CREATE POLICY household_members_update ON public.household_members
  FOR UPDATE TO authenticated
  USING (public.has_org_capability(organization_id, 'people:write'))
  WITH CHECK (public.has_org_capability(organization_id, 'people:write'));

CREATE POLICY household_members_delete ON public.household_members
  FOR DELETE TO authenticated
  USING (public.has_org_capability(organization_id, 'people:write'));
