import { describe, expect, it } from 'vitest';
import {
  CAPABILITIES,
  ROLE_DEFAULT_CAPABILITIES,
  hasCapability,
  resolveCapabilities,
} from '@/lib/rbac/presets';

describe('RBAC capability resolution', () => {
  it('grants every capability to owner regardless of revocations', () => {
    const caps = resolveCapabilities('owner', [], ['audit:read', 'cases:close']);
    for (const cap of CAPABILITIES) {
      expect(hasCapability(caps, cap)).toBe(true);
    }
  });

  it('gives viewer read-only capabilities without PII, writes, or exports', () => {
    const caps = resolveCapabilities('viewer');
    expect(hasCapability(caps, 'people:read')).toBe(true);
    expect(hasCapability(caps, 'cases:read')).toBe(true);
    expect(hasCapability(caps, 'reports:read')).toBe(true);
    expect(hasCapability(caps, 'people:read_pii')).toBe(false);
    expect(hasCapability(caps, 'cases:write')).toBe(false);
    expect(hasCapability(caps, 'reports:export')).toBe(false);
  });

  it('supports additive capability grants and revocations for multi-hat staff', () => {
    const caps = resolveCapabilities(
      'case_worker',
      ['inventory:distribute'],
      ['reports:export'],
    );
    expect(hasCapability(caps, 'cases:close')).toBe(true);
    expect(hasCapability(caps, 'inventory:distribute')).toBe(true);
    expect(hasCapability(caps, 'reports:export')).toBe(false);
  });

  it('ignores unknown capabilities safely', () => {
    const caps = resolveCapabilities('viewer', ['not:a:real:cap']);
    expect(caps.size).toBe(ROLE_DEFAULT_CAPABILITIES.viewer.length);
  });
});
