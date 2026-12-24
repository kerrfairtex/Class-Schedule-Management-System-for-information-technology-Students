import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type Database from 'better-sqlite3';

vi.mock('@/lib/modules/mod-01-auth/session', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/modules/mod-01-auth/session')>();
  return {
    ...actual,
    getSession: async () => ({ id: 1, role: 'admin', username: 'admin' }),
  };
});

import { createTestDb, destroyTestDb, type TestFixtures } from '@/lib/persistence/test-db';
import { POST } from '@/app/api/admin/route';
import { verifyPassword } from '@/lib/modules/mod-01-auth/service';

let db: Database.Database;
let f: TestFixtures;

async function post(body: unknown) {
  const res = await POST(new Request('http://localhost/api/admin', { method: 'POST', body: JSON.stringify(body) }));
  return { status: res.status, json: await res.json().catch(() => null) };
}

function addSubject(code: string) {
  db.prepare('INSERT INTO subjects (code, name, credit_hours, program_id) VALUES (?, ?, 3, ?)').run(
    code,
    `Test ${code}`,
    f.programId
  );
  return Number((db.prepare('SELECT id FROM subjects WHERE code = ?').get(code) as { id: number }).id);
}

function createFaculty(employeeId: string, email: string, subjectIds: number[]) {
  return post({
    action: 'create-faculty',
    data: {
      employee_id: employeeId,
      first_name: 'Test',
      last_name: 'Faculty',
      department_id: f.departmentId,
      email,
    },
    subjectIds,
    password: 'Faculty-pass-1',
  });
}

describe('faculty master list gaps', () => {
  beforeEach(() => ({ db, fixtures: f } = createTestDb()));
  afterEach(() => destroyTestDb(db));

  it('rejects an Employee ID used by another faculty, field-level, and changes nothing', async () => {
    const first = await createFaculty('FAC-ONE', 'one@example.edu', [f.subjectId]);
    const second = await createFaculty('FAC-TWO', 'two@example.edu', [f.subjectId]);
    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    const id = first.json.id;

    const res = await post({
      action: 'update-faculty',
      id,
      data: {
        employee_id: 'FAC-TWO',
        first_name: 'Test',
        last_name: 'Faculty',
        department_id: f.departmentId,
        email: 'renamed@example.edu',
      },
      subjectIds: [f.subjectId],
    });

    expect(res.status, JSON.stringify(res.json)).toBe(400);
    expect(res.json.fields.employee_id).toBe('That Employee ID is already in use');
    expect(db.prepare('SELECT employee_id FROM faculty WHERE id = ?').get(id)).toMatchObject({ employee_id: 'FAC-ONE' });
  });

  it('rejects creating a faculty whose Employee ID already exists, even without a login', async () => {
    // A faculty row without a login (for example from an import) still owns
    // its Employee ID; creating another one must not slip through.
    db.prepare('INSERT INTO faculty (employee_id, first_name, last_name, department_id) VALUES (?, ?, ?, ?)').run(
      'FAC-NO-LOGIN',
      'Existing',
      'Faculty',
      f.departmentId
    );

    const res = await createFaculty('FAC-NO-LOGIN', 'dupe@example.edu', []);

    expect(res.status).toBe(400);
    expect(res.json.fields.employee_id).toBe('That Employee ID is already in use');
    expect(
      db.prepare("SELECT id FROM faculty WHERE employee_id = 'FAC-NO-LOGIN' AND first_name = 'Dup'").get()
    ).toBeUndefined();
  });

  it('allows a new faculty with no subjects and adds them later', async () => {
    const res = await createFaculty('FAC-NO-SUBJECTS', 'noprerequisite@example.edu', []);
    expect(res.status).toBe(200);
    expect(res.json.id).toBeDefined();

    const login = db.prepare('SELECT username FROM users WHERE faculty_id = ?').get(res.json.id) as { username: string };
    expect(login.username).toBe('fac-no-subjects');
  });

  it('renames the login and replaces subjects when the Employee ID changes', async () => {
    const second = addSubject('IT 102');
    const created = await createFaculty('FAC-SYNC', 'sync@example.edu', [f.subjectId, second]);
    expect(created.status, JSON.stringify(created.json)).toBe(200);
    const id = created.json.id;

    const res = await post({
      action: 'update-faculty',
      id,
      data: {
        employee_id: 'FAC-SYNC2',
        first_name: 'Test',
        last_name: 'Faculty',
        department_id: f.departmentId,
        email: 'sync@example.edu',
      },
      subjectIds: [second],
    });

    expect(res.status, JSON.stringify(res.json)).toBe(200);
    const login = db.prepare('SELECT username FROM users WHERE faculty_id = ?').get(id) as { username: string };
    expect(login.username).toBe('fac-sync2');
    const subjects = db
      .prepare('SELECT subject_id FROM faculty_subjects WHERE faculty_id = ? ORDER BY subject_id')
      .all(id) as { subject_id: number }[];
    expect(subjects.map((r) => r.subject_id)).toEqual([second]);
  });

  it('resets a faculty password and flags the login to change it', async () => {
    // The route logs the reset as the signed-in admin; give that user a row
    // so the audit insert matches a real session.
    db.prepare("INSERT INTO users (id, username, password_hash, role) VALUES (1, 'admin', 'x', 'admin')").run();
    const created = await createFaculty('FAC-RESET', 'reset@example.edu', [f.subjectId]);
    expect(created.status).toBe(200);

    // Uppercase on purpose: the lookup must not depend on the stored case.
    const res = await post({ action: 'reset-password', username: 'FAC-RESET' });
    expect(res.status, JSON.stringify(res.json)).toBe(200);
    expect(typeof res.json.newPassword).toBe('string');
    expect(res.json.newPassword.length).toBeGreaterThanOrEqual(8);

    const user = db.prepare('SELECT password_hash, must_change_password FROM users WHERE username = ?').get('fac-reset') as {
      password_hash: string;
      must_change_password: number;
    };
    expect(verifyPassword(res.json.newPassword, user.password_hash)).toBe(true);
    expect(user.must_change_password).toBe(1);
  });

  it('resets by faculty id when the login name is not the Employee ID', async () => {
    db.prepare("INSERT INTO users (id, username, password_hash, role) VALUES (1, 'admin', 'x', 'admin')").run();
    const created = await createFaculty('FAC-CUSTOM-LOGIN', 'custom-login@example.edu', [f.subjectId]);
    expect(created.status, JSON.stringify(created.json)).toBe(200);
    const id = created.json.id;

    // An imported or older faculty can have a login name that is not the
    // Employee ID. Resetting must still find the login through the faculty row.
    db.prepare("UPDATE users SET username = 'custom-login' WHERE faculty_id = ?").run(id);

    const res = await post({ action: 'reset-password', facultyId: id });
    expect(res.status, JSON.stringify(res.json)).toBe(200);

    const user = db.prepare('SELECT password_hash FROM users WHERE username = ?').get('custom-login') as {
      password_hash: string;
    };
    expect(verifyPassword(res.json.newPassword, user.password_hash)).toBe(true);
  });

  it('says a faculty with no login has no password to reset', async () => {
    db.prepare('INSERT INTO faculty (employee_id, first_name, last_name, department_id) VALUES (?, ?, ?, ?)').run(
      'FAC-NO-LOGIN-RESET',
      'No',
      'Login',
      f.departmentId
    );
    const row = db.prepare('SELECT id FROM faculty WHERE employee_id = ?').get('FAC-NO-LOGIN-RESET') as { id: number };

    const res = await post({ action: 'reset-password', facultyId: row.id });
    expect(res.status).toBe(404);
    expect(res.json.error).toBe('This faculty has no login yet');
  });
});