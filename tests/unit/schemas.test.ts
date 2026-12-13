import { describe, expect, it } from 'vitest';
import { createOrgSchema, inviteMemberSchema } from '@/features/organizations/schemas';
import { createPersonSchema } from '@/features/people/schemas';
import { closeCaseSchema, createCaseSchema } from '@/features/cases/schemas';

describe('Zod domain schemas', () => {
  it('validates organization creation slugs and rejects invalid slugs', () => {
    expect(
      createOrgSchema.safeParse({
        name: 'Hope Kitchen',
        slug: 'hope-kitchen',
        contactEmail: 'hello@hopekitchen.org',
      }).success,
    ).toBe(true);

    expect(
      createOrgSchema.safeParse({
        name: 'Hope Kitchen',
        slug: 'Invalid Slug!',
      }).success,
    ).toBe(false);
  });

  it('prevents inviting a member directly as owner', () => {
    expect(
      inviteMemberSchema.safeParse({
        email: 'staff@example.org',
        role: 'owner',
      }).success,
    ).toBe(false);

    expect(
      inviteMemberSchema.safeParse({
        email: 'staff@example.org',
        role: 'case_worker',
      }).success,
    ).toBe(true);
  });

  it('requires either a person or household when opening a case', () => {
    expect(
      createCaseSchema.safeParse({
        title: 'Food support',
        caseType: 'Food Assistance',
        priority: 'high',
      }).success,
    ).toBe(false);

    expect(
      createCaseSchema.safeParse({
        title: 'Food support',
        caseType: 'Food Assistance',
        personId: '11111111-1111-4111-8111-111111111111',
        priority: 'high',
      }).success,
    ).toBe(true);
  });

  it('validates person birthYear bounds and optional empty string', () => {
    const emptyYear = createPersonSchema.safeParse({
      fullName: 'Amina Hassan',
      birthYear: '',
    });
    expect(emptyYear.success).toBe(true);
    if (emptyYear.success) {
      expect(emptyYear.data.birthYear).toBeNull();
    }

    expect(
      createPersonSchema.safeParse({
        fullName: 'Amina Hassan',
        birthYear: 1850,
      }).success,
    ).toBe(false);

    expect(
      createPersonSchema.safeParse({
        fullName: 'Amina Hassan',
        assignedWorkerId: '11111111-1111-4111-8111-111111111111',
      }).success,
    ).toBe(true);

    expect(
      createPersonSchema.safeParse({
        fullName: 'Amina Hassan',
        assignedWorkerId: 'not-a-uuid',
      }).success,
    ).toBe(false);
  });

  it('enforces a closure reason when closing a case', () => {
    expect(
      closeCaseSchema.safeParse({
        caseId: '11111111-1111-4111-8111-111111111111',
        reason: 'ok',
        expectedVersion: 1,
      }).success,
    ).toBe(false);
  });
});
