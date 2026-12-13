-- AidBridge Milestone 1: Explicit least-privilege PostgreSQL role grants for Supabase

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- Table grants for authenticated users (further gated by PostgreSQL RLS)
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, UPDATE ON public.organizations TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.organization_memberships TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.organization_invitations TO authenticated;
GRANT SELECT ON public.organization_sequences TO authenticated;
GRANT SELECT, INSERT ON public.audit_logs TO authenticated;

GRANT SELECT, INSERT, UPDATE ON public.households TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.people TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.household_members TO authenticated;

GRANT SELECT, INSERT, UPDATE ON public.cases TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.case_notes TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.case_tasks TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.appointments TO authenticated;

-- Function execution grants
GRANT EXECUTE ON FUNCTION public.create_organization_with_owner(text, text, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.accept_organization_invitation(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.close_case_with_audit(uuid, uuid, text, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reopen_case_with_audit(uuid, uuid, text, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.next_org_code(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_active_org_member(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_org_capability(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.shares_active_org(uuid) TO authenticated;

-- Service role full access for admin/integration tasks
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
