'use client';

import { useState } from 'react';
import {
  toInt,
  toOptionalInt,
  toText,
  toOptionalText,
  toOptionalEmail,
  toIdentifier,
  toHours,
  type FieldErrors,
} from '@/lib/modules/mod-02-master-list/validation';
import {
  masterListAction,
  RECORD_NOUN,
  type MasterListTab,
} from '@/lib/modules/mod-02-master-list/actions';

interface Meta {
  programs: { id: number; code: string }[];
  departments: { id: number; code: string }[];
  sections: { id: number; code: string }[];
  buildings: { id: number; code: string }[];
  subjects: { id: number; code: string; name: string }[];
  faculty?: { id: number; code: string }[];
  rooms?: { id: number; code: string }[];
  semester: { id: number; name: string } | null;
}


export interface EditingRecord {
  id: number;
  values: Record<string, string>;
  /** Subject ids currently assigned, for the Faculty tab's edit form. */
  subjectIds?: number[];
}

interface MasterListFormProps {
  tab: MasterListTab;
  meta: Meta;
  /** When set, the form is in Edit mode for this row. */
  editing: EditingRecord | null;
  /** Subject ids already assigned to a faculty member, used to seed the edit form. */
  initialSubjectIds?: number[];
  onCancel: () => void;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

type Mode = 'create' | 'edit';

export function MasterListForm({
  tab,
  meta,
  editing,
  initialSubjectIds = [],
  onCancel,
  onSuccess,
  onError,
}: MasterListFormProps) {
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<number[]>(initialSubjectIds ?? []);
  const [resetting, setResetting] = useState(false);
  const [resetMessage, setResetMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  // Edit mode is driven by the parent (the page owns the table and the
  // Edit/Delete buttons), so the form never has to guess which row is active.
  const mode: Mode = editing ? 'edit' : 'create';
  const editId = editing ? editing.id : null;
  const editValues = editing ? editing.values : {};

  // Clear stale field errors when the tab changes. Same render-time
  // adjustment pattern as the page: React discards this render output and
  // re-renders immediately, so no cascading render is scheduled.
  const [lastTab, setLastTab] = useState(tab);
  if (lastTab !== tab) {
    setLastTab(tab);
    setFieldErrors({});
  }

  async function handleResetPassword() {
    if (editId === null) {
      setResetMessage({ type: 'error', text: 'No faculty is selected.' });
      return;
    }
    const label = String(editing?.values.login_username ?? editing?.values.employee_id ?? 'this faculty');
    if (!window.confirm(`Generate a new password for the login "${label}"? The old password will stop working.`)) return;

    setResetting(true);
    setResetMessage(null);
    try {
      // Reset through the faculty record. The login name is not always the
      // Employee ID (older or imported rows can differ), so looking the user
      // up by the Employee ID produced "User not found".
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reset-password', facultyId: editId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to reset password');
      setResetMessage({
        type: 'ok',
        text: `Password reset. New password: ${data.newPassword} — show it privately; they must change it at first sign-in.`,
      });
    } catch (err) {
      setResetMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to reset password',
      });
    } finally {
      setResetting(false);
    }
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return; // no double submits

    const form = new FormData(e.currentTarget);
    const raw = Object.fromEntries(form.entries()) as Record<string, string>;
    const errors: FieldErrors = {};
    const body: Record<string, unknown> = {};
    const isEdit = mode === 'edit' && editId !== null;

    // Parse once, validate, and never let a NaN leave this function.
    switch (tab) {
      case 'faculty': {
        if (mode === 'edit' && initialSubjectIds.length > 0 && selectedSubjectIds.length === 0) {
          const confirmed = window.confirm(
            'This will remove ALL subject assignments for this faculty member. Continue?'
          );
          if (!confirmed) return;
        }
        body.subjectIds = selectedSubjectIds;
        body.data = {
          employee_id: toIdentifier(raw.employee_id, 'employee_id', errors),
          first_name: toText(raw.first_name, 'first_name', errors, { max: 120 }),
          last_name: toText(raw.last_name, 'last_name', errors, { max: 120 }),
          email: toOptionalEmail(raw.email, 'email', errors),
          phone: toOptionalText(raw.phone, 'phone', errors, { max: 40 }),
          department_id: toInt(raw.department_id, 'department_id', errors, { min: 1 }),
        };
        body.password = raw.password || undefined;
        break;
      }
      case 'students': {
        body.data = {
          student_id: toIdentifier(raw.student_id, 'student_id', errors),
          first_name: toText(raw.first_name, 'first_name', errors, { max: 120 }),
          last_name: toText(raw.last_name, 'last_name', errors, { max: 120 }),
          email: toOptionalEmail(raw.email, 'email', errors),
          section_id: toInt(raw.section_id, 'section_id', errors, { min: 1 }),
        };
        break;
      }
      case 'subjects': {
        body.code = toText(raw.code, 'code', errors, { max: 32 });
        body.name = toText(raw.name, 'name', errors, { max: 160 });
        body.program_id = toInt(raw.program_id, 'program_id', errors, { min: 1 });
        // Total units = lecture + lab units (computed on the server).
        body.lec_units = toInt(raw.lec_units ?? '0', 'lec_units', errors, { min: 0, max: 12 });
        body.lab_units = toInt(raw.lab_units ?? '0', 'lab_units', errors, { min: 0, max: 12 });
        body.lec_hours = toHours(raw.lec_hours, 'lec_hours', errors);
        body.lab_hours = toHours(raw.lab_hours, 'lab_hours', errors);
        break;
      }
      case 'sections': {
        body.code = toText(raw.code, 'code', errors, { max: 32 });
        body.program_id = toInt(raw.program_id, 'program_id', errors, { min: 1 });
        body.year_level = toInt(raw.year_level, 'year_level', errors, { min: 1, max: 8 });
        body.semester_id = toInt(
          raw.semester_id || (meta.semester?.id ?? ''),
          'semester_id',
          errors,
          { min: 1 }
        );
        body.capacity = raw.capacity ? toInt(raw.capacity, 'capacity', errors, { min: 1, max: 500 }) : undefined;
        body.adviser_id = raw.adviser_id ? toInt(raw.adviser_id, 'adviser_id', errors, { min: 1 }) : undefined;
        body.home_room_id = raw.home_room_id ? toInt(raw.home_room_id, 'home_room_id', errors, { min: 1 }) : undefined;
        break;
      }
      case 'rooms': {
        body.building_id = toInt(raw.building_id, 'building_id', errors, { min: 1 });
        body.code = toText(raw.code, 'code', errors, { max: 32 });
        body.name = toText(raw.name, 'name', errors, { max: 160 });
        body.capacity = toInt(raw.capacity, 'capacity', errors, { min: 1, max: 2000 });
        body.room_type = raw.room_type || 'LECTURE';
        break;
      }
      case 'users': {
        body.data = {
          username: toText(raw.username, 'username', errors, { max: 120 }),
          role: toText(raw.role, 'role', errors, { max: 20 }),
          is_active: toInt(raw.is_active ?? '1', 'is_active', errors, { min: 0, max: 1 }),
          must_change_password: toInt(
            raw.must_change_password ?? '0',
            'must_change_password',
            errors,
            { min: 0, max: 1 }
          ),
          faculty_id: toOptionalInt(raw.faculty_id, 'faculty_id', errors, { min: 1 }),
          student_id: toOptionalInt(raw.student_id, 'student_id', errors, { min: 1 }),
        };
        body.password = raw.password || undefined;
        break;
      }
      default:
        return;
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      onError('Please correct the highlighted fields');
      return;
    }
    setFieldErrors({});

    if (isEdit) {
      body.action = masterListAction(tab, 'update');
      body.id = editId;
    } else {
      body.action = masterListAction(tab, 'create');
    }

    setLoading(true);
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.fields && Object.keys(data.fields).length > 0) {
          setFieldErrors(data.fields as FieldErrors);
        }
        throw new Error(data.error || 'Failed to save record');
      }
      onSuccess(
        isEdit
          ? 'Record updated successfully'
          : data.temporaryPassword
            ? `Record created. Temporary password: ${data.temporaryPassword} — give it to the user privately; they must change it at first login. It will not be shown again.`
            : 'Record created successfully'
      );
      onCancel();
      (e.target as HTMLFormElement).reset();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to save record');
    } finally {
      setLoading(false);
    }
  }

  const defaults = editValues;

  return (
    <form
      key={editId ?? 'create'}
      onSubmit={submit}
      className="card mb-6 grid gap-4 sm:grid-cols-2"
      noValidate
    >
      <div className="flex items-center justify-between sm:col-span-2">
        <h3 className="font-semibold">
          {mode === 'edit' ? 'Edit' : 'Add'} {RECORD_NOUN[tab]}
        </h3>
        <button
          type="button"
          onClick={() => {
            onCancel();
            setFieldErrors({});
          }}
          className="text-sm text-muted hover:text-ink-soft"
        >
          Cancel
        </button>
      </div>

      {tab === 'faculty' && (
        <>
          <Field name="employee_id" label="Employee ID" required defaultValue={defaults.employee_id} error={fieldErrors.employee_id} />
          <Field name="first_name" label="First Name" required defaultValue={defaults.first_name} error={fieldErrors.first_name} />
          <Field name="last_name" label="Last Name" required defaultValue={defaults.last_name} error={fieldErrors.last_name} />
          <Field
            name="email"
            label="Email"
            type="email"
            hint="They can sign in with this email or their Employee ID. Each faculty member needs a different email."
            defaultValue={defaults.email}
            error={fieldErrors.email}
          />
          <Field name="phone" label="Phone" defaultValue={defaults.phone} error={fieldErrors.phone} />
          <Select
            name="department_id"
            label="Department"
            options={meta.departments}
            required
            defaultValue={defaults.department_id}
            error={fieldErrors.department_id}
          />
          <div className="sm:col-span-2">
            <SubjectMultiSelect
              allSubjects={meta.subjects}
              selectedIds={selectedSubjectIds}
              onChange={setSelectedSubjectIds}
              error={fieldErrors.subjectIds}
              disabled={loading}
            />
          </div>
          {mode === 'edit' && (
            <div className="sm:col-span-2 rounded border border-line p-3">
              <p className="label-field">Login</p>
              <p className="text-sm">
                Username:{' '}
                <span className="font-semibold">
                  {String(editing?.values.login_username ?? '') || '(no login)'}
                </span>
              </p>
              <p className="hint">
                {editing?.values.login_username
                  ? 'The login username follows the Employee ID. Changing the Employee ID updates the username when you save.'
                  : 'This faculty has no login account yet, so there is no password to reset.'}
              </p>
              <button
                type="button"
                onClick={handleResetPassword}
                disabled={!editing?.values.login_username || resetting}
                className="btn-secondary mt-2 disabled:opacity-50"
              >
                {resetting ? 'Resetting...' : 'Reset password'}
              </button>
              {resetMessage && (
                <div
                  role={resetMessage.type === 'error' ? 'alert' : 'status'}
                  className={`mt-2 rounded-lg border px-4 py-3 text-sm ${
                    resetMessage.type === 'error'
                      ? 'border-coral/40 bg-coral-50 text-coral'
                      : 'border-seagrass/40 bg-seagrass-50 text-seagrass'
                  }`}
                >
                  {resetMessage.text}
                </div>
              )}
            </div>
          )}
          {/* Adding a faculty member also creates their login; this is the
              only place a faculty login is made. */}
          {mode === 'create' && (
            <fieldset className="grid gap-4 border-t border-line pt-4 sm:col-span-2 sm:grid-cols-2">
              <legend className="label-field float-left w-full">Login</legend>
              <p className="text-sm text-muted sm:col-span-2">
                They sign in to the faculty portal with their Employee ID (the username) or the email above.
              </p>
              <Field
                name="password"
                label="Password"
                type="password"
                autoComplete="new-password"
                hint="At least 8 characters. Leave blank to generate a temporary password they must change at first sign-in."
                error={fieldErrors.password}
              />
            </fieldset>
          )}
        </>
      )}

      {tab === 'students' && (
        <>
          <Field
            name="student_id"
            label="Student ID"
            required
            defaultValue={defaults.student_id}
            error={fieldErrors.student_id}
            hint="e.g. 2022-0001 or 20250001"
          />
          <Field name="first_name" label="First Name" required defaultValue={defaults.first_name} error={fieldErrors.first_name} />
          <Field name="last_name" label="Last Name" required defaultValue={defaults.last_name} error={fieldErrors.last_name} />
          <Field name="email" label="Email" type="email" defaultValue={defaults.email} error={fieldErrors.email} />
          <Select
            name="section_id"
            label="Section"
            options={meta.sections}
            required
            defaultValue={defaults.section_id}
            error={fieldErrors.section_id}
          />
        </>
      )}

      {tab === 'subjects' && (
        <>
          <Field name="code" label="Subject code" required placeholder="IT 121" defaultValue={defaults.code} error={fieldErrors.code} />
          <Field
            name="name"
            label="Descriptive title"
            required
            placeholder="Data Structures and Algorithms"
            defaultValue={defaults.name}
            error={fieldErrors.name}
          />
          <Field name="lec_units" label="Lecture units" type="number" min="0" max="12" defaultValue={defaults.lec_units ?? '3'} required error={fieldErrors.lec_units} />
          <Field name="lab_units" label="Lab units" type="number" min="0" max="12" defaultValue={defaults.lab_units ?? '0'} required error={fieldErrors.lab_units} />
          <Field
            name="lec_hours"
            label="Lecture hours a week"
            type="number"
            step="0.5"
            min="0"
            max="40"
            defaultValue={defaults.lec_hours}
            error={fieldErrors.lec_hours}
            hint="Leave blank to use one hour per lecture unit"
          />
          <Field
            name="lab_hours"
            label="Lab hours a week"
            type="number"
            step="0.5"
            min="0"
            max="40"
            defaultValue={defaults.lab_hours}
            error={fieldErrors.lab_hours}
            hint="Often 3 hours per lab unit"
          />
          <Select
            name="program_id"
            label="Program"
            options={meta.programs}
            required
            defaultValue={defaults.program_id}
            error={fieldErrors.program_id}
          />
        </>
      )}

      {tab === 'sections' && (
        <>
          <Field name="code" label="Section Code" required placeholder="BSIT-2A" defaultValue={defaults.code} error={fieldErrors.code} />
          <Select
            name="program_id"
            label="Program"
            options={meta.programs}
            required
            defaultValue={defaults.program_id}
            error={fieldErrors.program_id}
          />
          <Field
            name="year_level"
            label="Year Level"
            type="number"
            defaultValue={defaults.year_level ?? '1'}
            required
            error={fieldErrors.year_level}
          />
          <Field name="capacity" label="Class size" type="number" min="1" max="500" defaultValue={defaults.capacity ?? '40'} error={fieldErrors.capacity} hint="Rooms smaller than this are flagged" />
          <Select name="adviser_id" label="Adviser" options={meta.faculty ?? []} defaultValue={defaults.adviser_id} error={fieldErrors.adviser_id} emptyLabel="No adviser yet" />
          <Select name="home_room_id" label="Home room" options={meta.rooms ?? []} defaultValue={defaults.home_room_id} error={fieldErrors.home_room_id} emptyLabel="No home room" />
          <input type="hidden" name="semester_id" value={defaults.semester_id || meta.semester?.id || ''} />
          <div className="text-sm text-muted">
            Active semester: {meta.semester?.name ?? 'None'}
          </div>
        </>
      )}

      {tab === 'rooms' && (
        <>
          <Select
            name="building_id"
            label="Building"
            options={meta.buildings}
            required
            defaultValue={defaults.building_id}
            error={fieldErrors.building_id}
          />
          <Field name="code" label="Room Code" required defaultValue={defaults.code} error={fieldErrors.code} />
          <Field name="name" label="Room Name" required defaultValue={defaults.name} error={fieldErrors.name} />
          <Field
            name="capacity"
            label="Capacity"
            type="number"
            defaultValue={defaults.capacity ?? '40'}
            required
            error={fieldErrors.capacity}
          />
          <Select
            name="room_type"
            label="Room type"
            options={[]}
            stringOptions={[
              { value: 'LECTURE', label: 'Lecture room' },
              { value: 'LAB', label: 'Laboratory' },
            ]}
            required
            defaultValue={defaults.room_type ?? 'LECTURE'}
            error={fieldErrors.room_type}
          />
        </>
      )}

      {tab === 'users' && (
        <>
          {mode === 'edit' ? (
            // The username is the login name and is not changed after the
            // account is created; the update only saves the account status.
            <div>
              <input type="hidden" name="username" value={defaults.username} />
              <p className="label-field">Username</p>
              <p className="py-2 text-sm text-ink">{defaults.username}</p>
              <p className="text-xs text-muted">The username cannot be changed.</p>
            </div>
          ) : (
            <Field name="username" label="Username" required defaultValue={defaults.username} error={fieldErrors.username} />
          )}
          {mode === 'create' && (
            <Field
              name="password"
              label="Password"
              type="password"
              autoComplete="new-password"
              hint="Leave blank to generate a temporary password."
              error={fieldErrors.password}
            />
          )}
          {/* Faculty logins are made with their faculty record in the
              Faculty tab, so this form only adds admins and never changes
              an account's role. */}
          <input type="hidden" name="role" value={mode === 'edit' ? defaults.role : 'admin'} />
          <div>
            <p className="label-field">Role</p>
            <p className="py-2 text-sm text-ink">{mode === 'edit' && defaults.role === 'faculty' ? 'Faculty' : 'Admin'}</p>
            <p className="text-xs text-muted">
              {mode === 'edit'
                ? 'The role cannot be changed.'
                : 'Faculty logins are created when you add a faculty member in the Faculty tab.'}
            </p>
            {fieldErrors.role && <p className="mt-1 text-xs text-coral">{fieldErrors.role}</p>}
          </div>
          <Select
            name="is_active"
            label="Active"
            options={[
              { id: 1, code: 'Yes' },
              { id: 0, code: 'No' },
            ]}
            required
            defaultValue={defaults.is_active ?? '1'}
            error={fieldErrors.is_active}
          />
          <Select
            name="must_change_password"
            label="Must change password"
            options={[
              { id: 0, code: 'No' },
              { id: 1, code: 'Yes' },
            ]}
            required
            defaultValue={defaults.must_change_password ?? '0'}
            error={fieldErrors.must_change_password}
          />
        </>
      )}

      <button type="submit" disabled={loading} className="btn-primary sm:col-span-2">
        {loading ? 'Saving…' : mode === 'edit' ? 'Save changes' : 'Save'}
      </button>
    </form>
  );
}

function Field({
  name,
  label,
  type = 'text',
  autoComplete,
  required,
  placeholder,
  defaultValue,
  error,
  hint,
  step,
  min,
  max,
}: {
  name: string;
  label: string;
  type?: string;
  autoComplete?: string;
  required?: boolean;
  placeholder?: string;
  defaultValue?: string;
  error?: string;
  hint?: string;
  step?: string;
  min?: string;
  max?: string;
}) {
  const id = `ml-${name}`;
  return (
    <div>
      <label htmlFor={id} className="label-field">{label}</label>
      <input
        id={id}
        name={name}
        type={type}
        autoComplete={autoComplete}
        step={step}
        min={min}
        max={max}
        required={required}
        placeholder={placeholder}
        defaultValue={defaultValue}
        className={`input-field ${error ? 'input-field-error' : ''}`}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
      />
      {hint && !error && <p id={`${id}-hint`} className="hint">{hint}</p>}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-xs text-coral">
          {error}
        </p>
      )}
    </div>
  );
}

function Select({
  name,
  label,
  options,
  required,
  defaultValue,
  error,
  emptyLabel = 'Select...',
  stringOptions,
}: {
  name: string;
  label: string;
  options: { id: number; code: string }[];
  required?: boolean;
  defaultValue?: string;
  error?: string;
  emptyLabel?: string;
  /** For non-numeric choices such as room type. */
  stringOptions?: { value: string; label: string }[];
}) {
  const id = `ml-${name}`;
  return (
    <div>
      <label htmlFor={id} className="label-field">{label}</label>
      <select
        id={id}
        name={name}
        required={required}
        defaultValue={defaultValue ?? ''}
        className={`input-field ${error ? 'input-field-error' : ''}`}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
      >
        {!stringOptions && <option value="">{emptyLabel}</option>}
        {stringOptions?.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.code}
          </option>
        ))}
      </select>
      {error && (
        <p id={`${id}-error`} className="mt-1 text-xs text-coral">
          {error}
        </p>
      )}
    </div>
  );
}

function SubjectMultiSelect({
  allSubjects,
  selectedIds,
  onChange,
  error,
  disabled,
}: {
  allSubjects: { id: number; code: string; name: string }[];
  selectedIds: number[];
  onChange: (ids: number[]) => void;
  error?: string;
  disabled?: boolean;
}) {
  return (
    <>
      <p className="label-field">Subjects</p>
      <p className="hint">Select every subject this teacher can teach. Saving replaces the full list; you can leave it empty and add subjects later.</p>
      <div className="mt-1 max-h-48 overflow-y-auto rounded border border-line p-2">
        {allSubjects.length === 0 ? (
          <p className="p-1 text-sm text-muted">No subjects available.</p>
        ) : (
          allSubjects.map((subject) => (
            <label key={subject.id} className="flex items-start gap-2 py-1 text-sm">
              <input
                type="checkbox"
                checked={selectedIds.includes(subject.id)}
                onChange={(e) => {
                  onChange(
                    e.target.checked
                      ? [...selectedIds, subject.id]
                      : selectedIds.filter((id) => id !== subject.id)
                  );
                }}
                disabled={disabled}
              />
              <span>
                {subject.code} — {subject.name}
              </span>
            </label>
          ))
        )}
      </div>
      <p className="mt-1 text-xs text-muted">{selectedIds.length} selected</p>
      {error && <p className="mt-1 text-xs text-coral">{error}</p>}
    </>
  );
}
