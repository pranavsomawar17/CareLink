'use client';

import { useActionState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  addCaseNoteAction,
  closeCaseAction,
  reopenCaseAction,
  updateCaseAction,
} from '@/features/cases/actions';
import { formatDateTime } from '@/lib/utils';
import type { CasePriority, CaseStatus } from '@/types/database';

interface CaseDetailPanelProps {
  slug: string;
  caseRecord: {
    id: string;
    status: CaseStatus;
    priority: CasePriority;
    assigned_worker_id: string | null;
    version: number;
    closure_reason: string | null;
  };
  openTaskCount: number;
  canWrite: boolean;
  canAssign: boolean;
  canClose: boolean;
  workers: Array<{ user_id: string; full_name: string; email: string }>;
  notes: Array<{
    id: string;
    body: string;
    created_at: string;
    profiles: { full_name: string; email: string } | null;
  }>;
}

export function CaseDetailPanel({
  slug,
  caseRecord,
  openTaskCount,
  canWrite,
  canAssign,
  canClose,
  workers,
  notes,
}: CaseDetailPanelProps) {
  const boundUpdate = updateCaseAction.bind(null, slug);
  const [updateState, updateAction, updatePending] = useActionState(boundUpdate, null);

  const boundNote = addCaseNoteAction.bind(null, slug);
  const [noteState, noteAction, notePending] = useActionState(boundNote, null);

  const boundClose = closeCaseAction.bind(null, slug);
  const [closeState, closeAction, closePending] = useActionState(boundClose, null);

  const boundReopen = reopenCaseAction.bind(null, slug);
  const [reopenState, reopenAction, reopenPending] = useActionState(boundReopen, null);

  const isClosed = caseRecord.status === 'closed';

  return (
    <div className="space-y-6">
      {/* Status & Assignment */}
      {canWrite && !isClosed ? (
        <form action={updateAction} className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
          <input type="hidden" name="caseId" value={caseRecord.id} />
          <input type="hidden" name="expectedVersion" value={caseRecord.version} />

          <h3 className="text-sm font-semibold text-[var(--fg)]">Update status &amp; priority</h3>
          {updateState && !updateState.ok ? <Alert variant="error">{updateState.error}</Alert> : null}
          {updateState && updateState.ok ? <Alert variant="success">{updateState.message}</Alert> : null}

          <div className="grid gap-4 sm:grid-cols-3">
            <FormField id="case-status" label="Status">
              <Select id="case-status" name="status" defaultValue={caseRecord.status}>
                <option value="new">New</option>
                <option value="assessment">Assessment</option>
                <option value="active">Active</option>
                <option value="waiting">Waiting</option>
                <option value="resolved">Resolved</option>
              </Select>
            </FormField>

            <FormField id="case-priority" label="Priority">
              <Select id="case-priority" name="priority" defaultValue={caseRecord.priority}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </Select>
            </FormField>

            {canAssign ? (
              <FormField id="case-worker" label="Assigned worker">
                <Select
                  id="case-worker"
                  name="assignedWorkerId"
                  defaultValue={caseRecord.assigned_worker_id ?? ''}
                >
                  <option value="">Unassigned</option>
                  {workers.map((w) => (
                    <option key={w.user_id} value={w.user_id}>
                      {w.full_name || w.email}
                    </option>
                  ))}
                </Select>
              </FormField>
            ) : null}
          </div>

          <Button type="submit" disabled={updatePending}>
            {updatePending ? 'Updating...' : 'Save case changes'}
          </Button>
        </form>
      ) : null}

      {/* Add Note */}
      {canWrite ? (
        <form action={noteAction} className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
          <input type="hidden" name="caseId" value={caseRecord.id} />
          <h3 className="text-sm font-semibold text-[var(--fg)]">Case notes &amp; timeline</h3>
          {noteState && !noteState.ok ? <Alert variant="error">{noteState.error}</Alert> : null}
          {noteState && noteState.ok ? <Alert variant="success">{noteState.message}</Alert> : null}

          <FormField id="note-body" label="Add internal note" required>
            <Textarea id="note-body" name="body" required placeholder="Document assessment, contact attempt, or service coordination..." />
          </FormField>

          <Button type="submit" variant="secondary" disabled={notePending}>
            {notePending ? 'Adding note...' : 'Add note'}
          </Button>
        </form>
      ) : null}

      {/* Notes Timeline */}
      <div className="space-y-3">
        {notes.length === 0 ? (
          <p className="text-sm text-[var(--fg-muted)]">No notes recorded yet.</p>
        ) : (
          notes.map((note) => (
            <div key={note.id} className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--fg-muted)]">
                <span className="font-medium text-[var(--fg)]">
                  {note.profiles?.full_name || note.profiles?.email || 'Staff member'}
                </span>
                <span>{formatDateTime(note.created_at)}</span>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm text-[var(--fg)]">{note.body}</p>
            </div>
          ))
        )}
      </div>

      {/* Close / Reopen */}
      {!isClosed && canClose ? (
        <form action={closeAction} className="space-y-3 rounded-xl border border-red-200 bg-red-50/40 p-5">
          <input type="hidden" name="caseId" value={caseRecord.id} />
          <input type="hidden" name="expectedVersion" value={caseRecord.version} />
          <h3 className="text-sm font-semibold text-red-950">Close case</h3>

          {openTaskCount > 0 ? (
            <Alert variant="warning">
              This case still has {openTaskCount} open task(s). Confirm closure below if you intend to close anyway.
            </Alert>
          ) : null}

          {closeState && !closeState.ok ? <Alert variant="error">{closeState.error}</Alert> : null}

          <FormField id="close-reason" label="Closure reason" required>
            <Input
              id="close-reason"
              name="reason"
              required
              placeholder="e.g. Assistance delivered and household stabilized"
            />
          </FormField>

          <Button type="submit" variant="destructive" disabled={closePending}>
            {closePending ? 'Closing...' : 'Close case'}
          </Button>
        </form>
      ) : null}

      {isClosed && canAssign ? (
        <form action={reopenAction} className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/50 p-5">
          <input type="hidden" name="caseId" value={caseRecord.id} />
          <input type="hidden" name="expectedVersion" value={caseRecord.version} />
          <h3 className="text-sm font-semibold text-amber-950">Reopen closed case</h3>
          {caseRecord.closure_reason ? (
            <p className="text-xs text-amber-900">Previous closure reason: {caseRecord.closure_reason}</p>
          ) : null}
          {reopenState && !reopenState.ok ? <Alert variant="error">{reopenState.error}</Alert> : null}

          <FormField id="reopen-reason" label="Reason for reopening" required>
            <Input id="reopen-reason" name="reason" required placeholder="e.g. Follow-up support requested" />
          </FormField>

          <Button type="submit" variant="secondary" disabled={reopenPending}>
            {reopenPending ? 'Reopening...' : 'Reopen case'}
          </Button>
        </form>
      ) : null}
    </div>
  );
}
