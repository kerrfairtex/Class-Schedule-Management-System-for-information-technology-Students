'use client';

import { useId, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiPost } from '@/lib/api/client';

export interface FacultyOption {
  id: number;
  label: string;
}

interface Props {
  schedule: { id: number; faculty_id: number | null; status: string; faculty_name?: string | null };
  faculty: FacultyOption[];
}

const EDITABLE = new Set(['DRAFT', 'PENDING_REVIEW', 'APPROVED']);

/**
 * One row's instructor control on /admin/schedules. Choose any faculty member
 * (or "Remove" to leave the class unassigned) and save. The save is an
 * administrator override: it accepts a faculty member who is not linked to
 * the subject in the Master List, and it can clear the instructor entirely.
 * The class goes back to DRAFT for review.
 */
export function FacultyCell({ schedule, faculty }: Props) {
  const router = useRouter();
  const selectId = useId();
  const [value, setValue] = useState<number | ''>(schedule.faculty_id ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [warnings, setWarnings] = useState<string[]>([]);

  const editable = EDITABLE.has(schedule.status);
  const current = schedule.faculty_id ?? '';
  const dirty = value !== current;

  async function save() {
    if (value === '') {
      const ok = window.confirm(
        'Remove the instructor from this class? It will return to Draft for review.'
      );
      if (!ok) return;
    }
    setBusy(true);
    setError('');
    setMessage('');
    setWarnings([]);
    try {
      const data = await apiPost<{ schedule: { faculty_id: number | null }; warnings?: string[] }>('/api/admin', {
        action: 'assign-faculty',
        scheduleId: schedule.id,
        faculty_id: value === '' ? null : value,
      });
      setWarnings(data.warnings ?? []);
      setMessage('Saved. The class is back in Draft for review.');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the instructor');
    } finally {
      setBusy(false);
    }
  }

  if (!editable) {
    return (
      <div className="text-xs">
        <span>{schedule.faculty_name ?? 'Unassigned'}</span>
        <span className="ml-1 text-muted" title="This status is locked. Cancel the class to change its instructor.">
          🔒 Locked
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        id={selectId}
        value={value}
        onChange={(e) => {
          setValue(e.target.value === '' ? '' : Number(e.target.value));
          setError('');
          setMessage('');
          setWarnings([]);
        }}
        disabled={busy}
        className="max-w-[14rem] rounded border border-line-strong bg-paper px-2 py-1 text-xs"
        aria-label={`Instructor for schedule ${schedule.id}`}
      >
        <option value="">— Remove (unassigned) —</option>
        {faculty.map((f) => (
          <option key={f.id} value={f.id}>
            {f.label}
          </option>
        ))}
      </select>
      <button
        type="button"
        onClick={save}
        disabled={busy || !dirty}
        className="rounded border border-seagrass bg-seagrass-50 px-2 py-1 text-xs font-semibold text-seagrass disabled:cursor-not-allowed disabled:opacity-40"
      >
        {busy ? 'Saving…' : 'Save'}
      </button>
      <span aria-live="polite" className="text-xs">
        {message && <span className="text-seagrass">{message}</span>}
        {error && <span role="alert" className="text-coral">{error}</span>}
        {warnings.length > 0 && (
          <span role="status" className="text-sand-dark">
            {' '}Warning: {warnings.join(' ')}
          </span>
        )}
      </span>
    </div>
  );
}