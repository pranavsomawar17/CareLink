import type { RolePreset } from '@/types/database';

export const CAPABILITIES = [
  'org:manage_settings',
  'org:manage_members',
  'org:transfer_ownership',
  'audit:read',
  'people:read',
  'people:read_pii',
  'people:write',
  'cases:read',
  'cases:write',
  'cases:assign',
  'cases:close',
  'programs:read',
  'programs:manage',
  'programs:enroll',
  'volunteers:read',
  'volunteers:manage',
  'inventory:read',
  'inventory:manage',
  'inventory:distribute',
  'resources:read',
  'resources:manage',
  'referrals:write',
  'documents:read',
  'documents:write',
  'reports:read',
  'reports:export',
] as const;

export type Capability = (typeof CAPABILITIES)[number];

export const ROLE_LABELS: Record<RolePreset, string> = {
  owner: 'Owner',
  admin: 'Administrator',
  case_worker: 'Case Worker',
  field_worker: 'Field Worker',
  volunteer_coordinator: 'Volunteer Coordinator',
  inventory_manager: 'Inventory Manager',
  viewer: 'Viewer',
};

/**
 * Must mirror public.role_default_capabilities(text) in SQL migrations.
 */
export const ROLE_DEFAULT_CAPABILITIES: Record<RolePreset, readonly Capability[]> = {
  owner: CAPABILITIES,
  admin: [
    'org:manage_settings',
    'org:manage_members',
    'audit:read',
    'people:read',
    'people:read_pii',
    'people:write',
    'cases:read',
    'cases:write',
    'cases:assign',
    'cases:close',
    'programs:read',
    'programs:manage',
    'programs:enroll',
    'volunteers:read',
    'volunteers:manage',
    'inventory:read',
    'inventory:manage',
    'inventory:distribute',
    'resources:read',
    'resources:manage',
    'referrals:write',
    'documents:read',
    'documents:write',
    'reports:read',
    'reports:export',
  ],
  case_worker: [
    'people:read',
    'people:read_pii',
    'people:write',
    'cases:read',
    'cases:write',
    'cases:assign',
    'cases:close',
    'programs:read',
    'programs:enroll',
    'inventory:read',
    'resources:read',
    'resources:manage',
    'referrals:write',
    'documents:read',
    'documents:write',
    'reports:read',
    'reports:export',
  ],
  field_worker: [
    'people:read',
    'people:write',
    'cases:read',
    'cases:write',
    'programs:read',
    'programs:enroll',
    'inventory:read',
    'resources:read',
    'referrals:write',
    'documents:write',
    'reports:read',
  ],
  volunteer_coordinator: [
    'volunteers:read',
    'volunteers:manage',
    'resources:read',
    'reports:read',
    'reports:export',
  ],
  inventory_manager: [
    'inventory:read',
    'inventory:manage',
    'inventory:distribute',
    'reports:read',
    'reports:export',
  ],
  viewer: [
    'people:read',
    'cases:read',
    'programs:read',
    'volunteers:read',
    'inventory:read',
    'resources:read',
    'reports:read',
  ],
};

export function resolveCapabilities(
  role: RolePreset,
  granted: readonly string[] = [],
  revoked: readonly string[] = [],
): Set<Capability> {
  if (role === 'owner') {
    return new Set<Capability>(CAPABILITIES);
  }

  const validCaps = new Set<string>(CAPABILITIES);
  const resolved = new Set<Capability>(ROLE_DEFAULT_CAPABILITIES[role]);

  for (const cap of granted) {
    if (validCaps.has(cap)) {
      resolved.add(cap as Capability);
    }
  }

  for (const cap of revoked) {
    resolved.delete(cap as Capability);
  }

  return resolved;
}

export function hasCapability(
  capabilities: ReadonlySet<Capability>,
  required: Capability,
): boolean {
  return capabilities.has(required);
}
