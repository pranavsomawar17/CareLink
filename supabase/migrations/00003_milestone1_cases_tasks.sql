-- AidBridge Milestone 1: Cases, Notes, Tasks, Appointments & Case Lifecycle RPCs

CREATE TABLE public.cases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  case_number text NOT NULL,
  title text NOT NULL CHECK (char_length(trim(title)) >= 2),
  case_type text NOT NULL CHECK (char_length(trim(case_type)) >= 1),
  description text,
  household_id uuid REFERENCES public.households(id) ON DELETE RESTRICT,
  person_id uuid REFERENCES public.people(id) ON DELETE RESTRICT,
  assigned_worker_id uuid REFERENCES public.profiles(id),
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  status text NOT NULL DEFAULT 'new' CHECK (
    status IN ('new', 'assessment', 'active', 'waiting', 'resolved', 'closed')
  ),
  opened_at timestamptz NOT NULL DEFAULT now(),
  closed_at timestamptz,
  closed_by uuid REFERENCES public.profiles(id),
  closure_reason text,
  version integer NOT NULL DEFAULT 1,
  archived_at timestamptz,
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, case_number),
  CHECK (household_id IS NOT NULL OR person_id IS NOT NULL)
);

CREATE INDEX idx_cases_org_status ON public.cases(organization_id, status, priority, created_at DESC);
CREATE INDEX idx_cases_assignee ON public.cases(organization_id, assigned_worker_id) WHERE archived_at IS NULL;

CREATE TRIGGER cases_set_updated_at
  BEFORE UPDATE ON public.cases
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.assign_case_number()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.case_number IS NULL OR trim(NEW.case_number) = '' THEN
    NEW.case_number := public.next_org_code(NEW.organization_id, 'case', 'CASE');
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER cases_assign_number
  BEFORE INSERT ON public.cases
  FOR EACH ROW EXECUTE FUNCTION public.assign_case_number();

CREATE OR REPLACE FUNCTION public.verify_case_refs_org()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_hh_org uuid;
  v_person_org uuid;
BEGIN
  IF NEW.household_id IS NOT NULL THEN
    SELECT organization_id INTO v_hh_org FROM public.households WHERE id = NEW.household_id;
    IF v_hh_org IS DISTINCT FROM NEW.organization_id THEN
      RAISE EXCEPTION 'Case household must belong to the same organization';
    END IF;
  END IF;

  IF NEW.person_id IS NOT NULL THEN
    SELECT organization_id INTO v_person_org FROM public.people WHERE id = NEW.person_id;
    IF v_person_org IS DISTINCT FROM NEW.organization_id THEN
      RAISE EXCEPTION 'Case person must belong to the same organization';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER cases_verify_refs_org
  BEFORE INSERT OR UPDATE ON public.cases
  FOR EACH ROW EXECUTE FUNCTION public.verify_case_refs_org();

CREATE TABLE public.case_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  case_id uuid NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES public.profiles(id),
  body text NOT NULL CHECK (char_length(trim(body)) >= 1),
  is_internal boolean NOT NULL DEFAULT true,
  idempotency_key text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX idx_case_notes_idempotency
  ON public.case_notes(organization_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;
CREATE INDEX idx_case_notes_case ON public.case_notes(organization_id, case_id, created_at DESC);

CREATE TRIGGER case_notes_set_updated_at
  BEFORE UPDATE ON public.case_notes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.case_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  case_id uuid REFERENCES public.cases(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(trim(title)) >= 1),
  description text,
  assigned_to uuid REFERENCES public.profiles(id),
  due_at timestamptz,
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  status text NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'done', 'cancelled')),
  completed_at timestamptz,
  version integer NOT NULL DEFAULT 1,
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_case_tasks_org_due ON public.case_tasks(organization_id, status, due_at);
CREATE INDEX idx_case_tasks_case ON public.case_tasks(organization_id, case_id);

CREATE TRIGGER case_tasks_set_updated_at
  BEFORE UPDATE ON public.case_tasks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  case_id uuid REFERENCES public.cases(id) ON DELETE CASCADE,
  person_id uuid REFERENCES public.people(id) ON DELETE SET NULL,
  household_id uuid REFERENCES public.households(id) ON DELETE SET NULL,
  assigned_to uuid REFERENCES public.profiles(id),
  title text NOT NULL CHECK (char_length(trim(title)) >= 1),
  location text,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz,
  status text NOT NULL DEFAULT 'scheduled' CHECK (
    status IN ('scheduled', 'completed', 'cancelled', 'no_show')
  ),
  notes text,
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_appointments_org_starts ON public.appointments(organization_id, starts_at);

CREATE TRIGGER appointments_set_updated_at
  BEFORE UPDATE ON public.appointments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Atomic Case Closure RPC
CREATE OR REPLACE FUNCTION public.close_case_with_audit(
  p_org_id uuid,
  p_case_id uuid,
  p_reason text,
  p_expected_version integer
)
RETURNS public.cases
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_case public.cases%ROWTYPE;
BEGIN
  IF v_user_id IS NULL OR NOT public.has_org_capability(p_org_id, 'cases:close') THEN
    RAISE EXCEPTION 'Forbidden: missing cases:close capability';
  END IF;

  IF p_reason IS NULL OR char_length(trim(p_reason)) < 3 THEN
    RAISE EXCEPTION 'A closure reason of at least 3 characters is required';
  END IF;

  SELECT * INTO v_case
  FROM public.cases
  WHERE id = p_case_id AND organization_id = p_org_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Case not found';
  END IF;

  IF v_case.status = 'closed' THEN
    RAISE EXCEPTION 'Case is already closed';
  END IF;

  IF v_case.version <> p_expected_version THEN
    RAISE EXCEPTION 'Conflict: case was updated by another user' USING ERRCODE = '40001';
  END IF;

  UPDATE public.cases
  SET status = 'closed',
      closed_at = now(),
      closed_by = v_user_id,
      closure_reason = trim(p_reason),
      version = version + 1
  WHERE id = p_case_id
  RETURNING * INTO v_case;

  INSERT INTO public.audit_logs (
    organization_id,
    actor_id,
    action,
    entity_type,
    entity_id,
    metadata
  )
  VALUES (
    p_org_id,
    v_user_id,
    'case.closed',
    'case',
    p_case_id,
    jsonb_build_object('case_number', v_case.case_number, 'reason', trim(p_reason))
  );

  RETURN v_case;
END;
$$;

-- Atomic Case Reopening RPC
CREATE OR REPLACE FUNCTION public.reopen_case_with_audit(
  p_org_id uuid,
  p_case_id uuid,
  p_reason text,
  p_expected_version integer
)
RETURNS public.cases
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_case public.cases%ROWTYPE;
BEGIN
  IF v_user_id IS NULL OR NOT public.has_org_capability(p_org_id, 'cases:assign') THEN
    RAISE EXCEPTION 'Forbidden: missing cases:assign capability to reopen case';
  END IF;

  IF p_reason IS NULL OR char_length(trim(p_reason)) < 3 THEN
    RAISE EXCEPTION 'A reason of at least 3 characters is required to reopen a case';
  END IF;

  SELECT * INTO v_case
  FROM public.cases
  WHERE id = p_case_id AND organization_id = p_org_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Case not found';
  END IF;

  IF v_case.status <> 'closed' THEN
    RAISE EXCEPTION 'Only closed cases can be reopened';
  END IF;

  IF v_case.version <> p_expected_version THEN
    RAISE EXCEPTION 'Conflict: case was updated by another user' USING ERRCODE = '40001';
  END IF;

  UPDATE public.cases
  SET status = 'active',
      closed_at = NULL,
      closed_by = NULL,
      closure_reason = NULL,
      version = version + 1
  WHERE id = p_case_id
  RETURNING * INTO v_case;

  INSERT INTO public.audit_logs (
    organization_id,
    actor_id,
    action,
    entity_type,
    entity_id,
    metadata
  )
  VALUES (
    p_org_id,
    v_user_id,
    'case.reopened',
    'case',
    p_case_id,
    jsonb_build_object('case_number', v_case.case_number, 'reason', trim(p_reason))
  );

  RETURN v_case;
END;
$$;

-- RLS
ALTER TABLE public.cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.case_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.case_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;

CREATE POLICY cases_select ON public.cases
  FOR SELECT TO authenticated
  USING (public.has_org_capability(organization_id, 'cases:read'));

CREATE POLICY cases_insert ON public.cases
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_org_capability(organization_id, 'cases:write')
    AND created_by = auth.uid()
    AND status <> 'closed'
  );

CREATE POLICY cases_update ON public.cases
  FOR UPDATE TO authenticated
  USING (public.has_org_capability(organization_id, 'cases:write'))
  WITH CHECK (
    public.has_org_capability(organization_id, 'cases:write')
    AND (status <> 'closed' OR public.has_org_capability(organization_id, 'cases:close'))
  );

CREATE POLICY case_notes_select ON public.case_notes
  FOR SELECT TO authenticated
  USING (public.has_org_capability(organization_id, 'cases:read'));

CREATE POLICY case_notes_insert ON public.case_notes
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_org_capability(organization_id, 'cases:write')
    AND author_id = auth.uid()
  );

CREATE POLICY case_notes_update ON public.case_notes
  FOR UPDATE TO authenticated
  USING (
    public.has_org_capability(organization_id, 'cases:write')
    AND author_id = auth.uid()
  )
  WITH CHECK (
    public.has_org_capability(organization_id, 'cases:write')
    AND author_id = auth.uid()
  );

CREATE POLICY case_tasks_select ON public.case_tasks
  FOR SELECT TO authenticated
  USING (public.has_org_capability(organization_id, 'cases:read'));

CREATE POLICY case_tasks_insert ON public.case_tasks
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_org_capability(organization_id, 'cases:write')
    AND created_by = auth.uid()
  );

CREATE POLICY case_tasks_update ON public.case_tasks
  FOR UPDATE TO authenticated
  USING (public.has_org_capability(organization_id, 'cases:write'))
  WITH CHECK (public.has_org_capability(organization_id, 'cases:write'));

CREATE POLICY appointments_select ON public.appointments
  FOR SELECT TO authenticated
  USING (public.has_org_capability(organization_id, 'cases:read'));

CREATE POLICY appointments_insert ON public.appointments
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_org_capability(organization_id, 'cases:write')
    AND created_by = auth.uid()
  );

CREATE POLICY appointments_update ON public.appointments
  FOR UPDATE TO authenticated
  USING (public.has_org_capability(organization_id, 'cases:write'))
  WITH CHECK (public.has_org_capability(organization_id, 'cases:write'));
