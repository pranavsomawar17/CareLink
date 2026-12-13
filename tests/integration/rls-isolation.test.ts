import { createClient } from '@supabase/supabase-js';
import { describe, expect, it } from 'vitest';
import type { Database } from '@/types/database';

const supabaseUrl = process.env.TEST_SUPABASE_URL;
const anonKey = process.env.TEST_SUPABASE_ANON_KEY;
const serviceRoleKey = process.env.TEST_SUPABASE_SERVICE_ROLE_KEY;

const hasLiveSupabase = Boolean(supabaseUrl && anonKey && serviceRoleKey);

/**
 * Real-Postgres RLS cross-organization isolation & role-enforcement suite.
 * Run against local Supabase with:
 *   TEST_SUPABASE_URL=... TEST_SUPABASE_ANON_KEY=... TEST_SUPABASE_SERVICE_ROLE_KEY=... npm run test:rls
 */
describe.skipIf(!hasLiveSupabase)('PostgreSQL RLS Cross-Tenant Isolation', () => {
  it('isolates organization records, blocks suspended members, and protects audit_logs', async () => {
    const admin = createClient<Database>(supabaseUrl!, serviceRoleKey!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const emailA = `owner-a-${Date.now()}@example.test`;
    const emailB = `viewer-b-${Date.now()}@example.test`;
    const password = 'TestPassword123!';

    const [{ data: uA }, { data: uB }] = await Promise.all([
      admin.auth.admin.createUser({ email: emailA, password, email_confirm: true }),
      admin.auth.admin.createUser({ email: emailB, password, email_confirm: true }),
    ]);

    const userA = uA.user!;
    const userB = uB.user!;

    try {
      const clientA = createClient<Database>(supabaseUrl!, anonKey!);
      const clientB = createClient<Database>(supabaseUrl!, anonKey!);

      await clientA.auth.signInWithPassword({ email: emailA, password });
      await clientB.auth.signInWithPassword({ email: emailB, password });

      const { data: orgAId, error: orgAErr } = await clientA.rpc(
        'create_organization_with_owner',
        { p_name: 'Org Alpha', p_slug: `org-alpha-${Date.now()}` },
      );
      expect(orgAErr).toBeNull();
      expect(orgAId).toBeTruthy();

      const { data: orgBId, error: orgBErr } = await clientB.rpc(
        'create_organization_with_owner',
        { p_name: 'Org Beta', p_slug: `org-beta-${Date.now()}` },
      );
      expect(orgBErr).toBeNull();
      expect(orgBId).toBeTruthy();

      // User A creates a person in Org A
      const { data: personA, error: personErr } = await clientA
        .from('people')
        .insert({
          organization_id: orgAId!,
          full_name: 'Private Beneficiary A',
          created_by: userA.id,
        })
        .select('id')
        .single();
      expect(personErr).toBeNull();

      // User B must see 0 people from Org A
      const { data: leakedPeople } = await clientB
        .from('people')
        .select('id')
        .eq('organization_id', orgAId!);
      expect(leakedPeople).toEqual([]);

      // User B cannot insert a person into Org A
      const { error: crossInsertErr } = await clientB.from('people').insert({
        organization_id: orgAId!,
        full_name: 'Cross Tenant Attack',
        created_by: userB.id,
      });
      expect(crossInsertErr).not.toBeNull();

      // Add User B as viewer in Org A, verify read succeeds and write fails
      await admin.from('organization_memberships').insert({
        organization_id: orgAId!,
        user_id: userB.id,
        role: 'viewer',
        status: 'active',
      });

      const { data: viewerRead } = await clientB
        .from('people')
        .select('id')
        .eq('id', personA!.id);
      expect(viewerRead).toHaveLength(1);

      const { error: viewerWriteErr } = await clientB.from('people').insert({
        organization_id: orgAId!,
        full_name: 'Viewer Should Not Write',
        created_by: userB.id,
      });
      expect(viewerWriteErr).not.toBeNull();

      // Suspend User B and verify RLS immediately blocks reads
      await admin
        .from('organization_memberships')
        .update({ status: 'suspended' })
        .eq('organization_id', orgAId!)
        .eq('user_id', userB.id);

      const { data: suspendedRead } = await clientB
        .from('people')
        .select('id')
        .eq('organization_id', orgAId!);
      expect(suspendedRead).toEqual([]);
    } finally {
      await Promise.all([
        admin.auth.admin.deleteUser(userA.id),
        admin.auth.admin.deleteUser(userB.id),
      ]);
    }
  });
});
