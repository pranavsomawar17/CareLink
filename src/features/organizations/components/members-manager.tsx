'use client';

import { useActionState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { ROLE_LABELS } from '@/lib/rbac/presets';
import { formatDate } from '@/lib/utils';
import type { RolePreset } from '@/types/database';
import { inviteMemberAction, updateMemberAction } from '@/features/organizations/actions';

interface MemberItem {
  id: string;
  user_id: string;
  role: RolePreset;
  status: 'active' | 'suspended';
  joined_at: string;
  profiles: {
    id: string;
    email: string;
    full_name: string;
    is_active: boolean;
  } | null;
}

interface InvitationItem {
  id: string;
  email: string;
  role: Exclude<RolePreset, 'owner'>;
  expires_at: string;
}

interface MembersManagerProps {
  slug: string;
  currentUserId: string;
  canTransferOwnership: boolean;
  members: MemberItem[];
  invitations: InvitationItem[];
}

export function MembersManager({
  slug,
  currentUserId,
  canTransferOwnership,
  members,
  invitations,
}: MembersManagerProps) {
  const boundInvite = inviteMemberAction.bind(null, slug);
  const [inviteState, inviteAction, invitePending] = useActionState(boundInvite, null);

  return (
    <div className="space-y-8">
      {/* Invite form */}
      <form action={inviteAction} className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4" noValidate>
        <h3 className="text-sm font-semibold text-[var(--fg)]">Invite staff member</h3>
        {inviteState && !inviteState.ok ? (
          <Alert variant="error">{inviteState.error}</Alert>
        ) : null}
        {inviteState && inviteState.ok ? (
          <Alert variant="success" title={inviteState.message}>
            <p className="mt-1 break-all font-mono text-xs">{inviteState.data.inviteUrl}</p>
          </Alert>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <FormField id="invite-email" label="Email address" required>
              <Input id="invite-email" name="email" type="email" required placeholder="staff@org.org" />
            </FormField>
          </div>
          <FormField id="invite-role" label="Role preset" required>
            <Select id="invite-role" name="role" defaultValue="case_worker">
              <option value="admin">Administrator</option>
              <option value="case_worker">Case Worker</option>
              <option value="field_worker">Field Worker</option>
              <option value="volunteer_coordinator">Volunteer Coordinator</option>
              <option value="inventory_manager">Inventory Manager</option>
              <option value="viewer">Viewer</option>
            </Select>
          </FormField>
        </div>

        <Button type="submit" disabled={invitePending}>
          {invitePending ? 'Generating invite...' : 'Create invitation'}
        </Button>
      </form>

      {/* Active & suspended members */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-[var(--fg)]">Organization members</h3>
        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200">
          {members.map((member) => (
            <MemberRow
              key={member.id}
              slug={slug}
              member={member}
              isSelf={member.user_id === currentUserId}
              canTransferOwnership={canTransferOwnership}
            />
          ))}
        </div>
      </div>

      {/* Pending invitations */}
      {invitations.length > 0 ? (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-[var(--fg)]">Pending invitations</h3>
          <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200">
            {invitations.map((invite) => (
              <li key={invite.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                <div>
                  <p className="font-medium text-[var(--fg)]">{invite.email}</p>
                  <p className="text-xs text-[var(--fg-muted)]">
                    Role: {ROLE_LABELS[invite.role]} · Expires {formatDate(invite.expires_at)}
                  </p>
                </div>
                <Badge variant="warning">Pending</Badge>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function MemberRow({
  slug,
  member,
  isSelf,
  canTransferOwnership,
}: {
  slug: string;
  member: MemberItem;
  isSelf: boolean;
  canTransferOwnership: boolean;
}) {
  const boundUpdate = updateMemberAction.bind(null, slug);
  const [state, action, pending] = useActionState(boundUpdate, null);
  const lockedOwner = member.role === 'owner' && !canTransferOwnership;

  return (
    <form action={action} className="space-y-2 p-4">
      <input type="hidden" name="membershipId" value={member.id} />
      {state && !state.ok ? <Alert variant="error">{state.error}</Alert> : null}
      {state && state.ok ? <Alert variant="success">{state.message}</Alert> : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-[var(--fg)]">
            {member.profiles?.full_name || member.profiles?.email || 'Member'}
            {isSelf ? ' (You)' : ''}
          </p>
          <p className="truncate text-xs text-[var(--fg-muted)]">
            {member.profiles?.email} · Joined {formatDate(member.joined_at)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            aria-label={`Role for ${member.profiles?.email ?? 'member'}`}
            name="role"
            defaultValue={member.role}
            disabled={lockedOwner}
            className="min-h-[38px] w-44 text-xs"
          >
            {canTransferOwnership || member.role === 'owner' ? (
              <option value="owner">Owner</option>
            ) : null}
            <option value="admin">Administrator</option>
            <option value="case_worker">Case Worker</option>
            <option value="field_worker">Field Worker</option>
            <option value="volunteer_coordinator">Volunteer Coordinator</option>
            <option value="inventory_manager">Inventory Manager</option>
            <option value="viewer">Viewer</option>
          </Select>

          <Select
            aria-label={`Status for ${member.profiles?.email ?? 'member'}`}
            name="status"
            defaultValue={member.status}
            disabled={isSelf || lockedOwner}
            className="min-h-[38px] w-32 text-xs"
          >
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </Select>

          <Button type="submit" size="sm" variant="secondary" disabled={pending || lockedOwner}>
            {pending ? 'Saving...' : 'Update'}
          </Button>
        </div>
      </div>
    </form>
  );
}
