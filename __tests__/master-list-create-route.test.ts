import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type Database from 'better-sqlite3';

// A session whose users row no longer exists, as after a reseed re-creates
// the admin with a new id: the cookie still says id 999.
vi.mock('@/lib/modules/mod-01-auth/session', () => ({
  getSession: async () => ({ id: 999, role: 'admin', username: 'admin' }),
}));

import { createTestDb, destroyTestDb, type TestFixtures } from '@/lib/persistence/test-db';
import { POST } from '@/app/api/admin/route';
import { verifyPassword } from '@/lib/modules/mod-01-auth/service';

let db: Database.Database;
let f: TestFixtures;

async function post(body: unknown) {
  const res = await POST(new Request('http://localhost/api/admin', { method: 'POST', body: JSON.stringify(body) }));
  return { status: res.status, json: await res.json() };
}

describe('master list create, with a stale session user id', () => {
  beforeEach(() => ({ db, fixtures: f } = createTestDb()));
  afterEach(() => destroyTestDb(db));

  it('creates a subject and audits it without a user', async () => {
    const res = await post({ action: 'create-subject', code: 'IT 999', name: 'Capstone', program_id: f.programId, lec_units: 3, lab_units: 0 });
    expect(res).toMatchObject({ status: 200, json: { success: true } });
    expect(db.prepare("SELECT user_id FROM audit_logs WHERE entity_type = 'subject'").get()).toEqual({ user_id: null });
  });

  it('creates a section with the body the form sends', async () => {
    const res = await post({ action: 'create-section', code: 'BSIT-3Z', program_id: f.programId, year_level: 3, semester_id: f.semesterId, capacity: 40 });
    expect(res).toMatchObject({ status: 200, json: { success: true } });
  });

  it('creates a user when role is a role name, and rejects a numeric role', async () => {
    const ok = await post({ action: 'create-user', data: { username: 'new.admin', role: 'admin', is_active: 1, must_change_password: 0 } });
    expect(ok).toMatchObject({ status: 200, json: { success: true } });
    const bad = await post({ action: 'create-user', data: { username: 'other', role: '1', is_active: 1, must_change_password: 0 } });
    expect(bad.status).toBe(400);
    expect(bad.json.fields.role).toBeDefined();
  });

  it('records each new login in the audit log', async () => {
    await post({ action: 'create-user', data: { username: 'audited.admin', role: 'admin', is_active: 1, must_change_password: 0 } });
    await post({
      action: 'create-faculty',
      data: { employee_id: 'FAC-AUD', first_name: 'Audit', last_name: 'Faculty', department_id: f.departmentId },
      subjectIds: [],
    });
    const logins = db
      .prepare(
        `SELECT u.username FROM audit_logs a JOIN users u ON u.id = a.entity_id
         WHERE a.action = 'CREATE' AND a.entity_type = 'user' ORDER BY u.username`
      )
      .all();
    expect(logins).toEqual([{ username: 'audited.admin' }, { username: 'fac-aud' }]);
  });

  it('gives a new faculty member the login password typed in the Faculty form', async () => {
    const faculty = { employee_id: 'FAC-PW', first_name: 'Pass', last_name: 'Word', department_id: f.departmentId };
    const res = await post({ action: 'create-faculty', data: faculty, subjectIds: [], password: 'Faculty-pass-1' });
    expect(res).toMatchObject({ status: 200, json: { success: true } });
    expect(res.json.temporaryPassword).toBeUndefined();
    const login = db.prepare("SELECT password_hash, must_change_password FROM users WHERE username = 'fac-pw'").get() as {
      password_hash: string;
      must_change_password: number;
    };
    expect(verifyPassword('Faculty-pass-1', login.password_hash)).toBe(true);
    expect(login.must_change_password).toBe(0);
  });

  it('refuses a faculty password under 8 characters and saves nothing', async () => {
    const faculty = { employee_id: 'FAC-SHORT', first_name: 'Short', last_name: 'Pass', department_id: f.departmentId };
    const res = await post({ action: 'create-faculty', data: faculty, subjectIds: [], password: 'short' });
    expect(res.status).toBe(400);
    expect(res.json.fields.password).toMatch(/at least 8/);
    expect(db.prepare("SELECT id FROM faculty WHERE employee_id = 'FAC-SHORT'").get()).toBeUndefined();
  });

  it('refuses a faculty login here, since the Faculty tab creates it linked to its record', async () => {
    const res = await post({ action: 'create-user', data: { username: 'loose.faculty', role: 'faculty', is_active: 1, must_change_password: 0 } });
    expect(res.status).toBe(400);
    expect(res.json.fields.role).toMatch(/Faculty tab/);
    expect(db.prepare("SELECT id FROM users WHERE username = 'loose.faculty'").get()).toBeUndefined();
  });

  it('edits a faculty login without unlinking it or changing its role', async () => {
    db.prepare("INSERT INTO users (username, password_hash, role, faculty_id) VALUES ('fac-x', 'x', 'faculty', ?)").run(f.facultyId);
    const { id } = db.prepare("SELECT id FROM users WHERE username = 'fac-x'").get() as { id: number };
    // What the Users tab form sends: no faculty_id field.
    const res = await post({ action: 'update-user', id, data: { username: 'fac-x', role: 'admin', is_active: 0, must_change_password: 1 } });
    expect(res).toMatchObject({ status: 200, json: { success: true } });
    expect(db.prepare('SELECT role, faculty_id, is_active, must_change_password FROM users WHERE id = ?').get(id))
      .toEqual({ role: 'faculty', faculty_id: f.facultyId, is_active: 0, must_change_password: 1 });
  });
});

describe('faculty edit keeps subjects and login username', () => {
  beforeEach(() => ({ db, fixtures: f } = createTestDb()));
  afterEach(() => destroyTestDb(db));

  function addSubject(code: string) {
    db.prepare('INSERT INTO subjects (code, name, credit_hours, program_id) VALUES (?, ?, 3, ?)').run(code, `Test ${code}`, f.programId);
    return Number((db.prepare('SELECT id FROM subjects WHERE code = ?').get(code) as { id: number }).id);
  }

  function createFacultyWithSubjects(employeeId: string, subjectIds: number[]) {
    return post({
      action: 'create-faculty',
      data: {
        employee_id: employeeId,
        first_name: 'Test',
        last_name: 'Faculty',
        department_id: f.departmentId,
        email: `${employeeId.toLowerCase()}@example.com`,
      },
      subjectIds,
      password: 'Faculty-pass-1',
    });
  }

  function subjectIdsFor(facultyId: number) {
    return (db.prepare('SELECT subject_id FROM faculty_subjects WHERE faculty_id = ? ORDER BY subject_id').all(facultyId) as { subject_id: number }[]).map((r) => r.subject_id);
  }

  function loginFor(facultyId: number) {
    return db.prepare('SELECT id, username FROM users WHERE faculty_id = ?').get(facultyId) as { id: number; username: string };
  }

  it('creates every selected subject and one login', async () => {
    const second = addSubject('IT 102');
    const created = await createFacultyWithSubjects('FAC-MULTI', [f.subjectId, second]);
    expect(created.status).toBe(200);
    expect(subjectIdsFor(created.json.id).sort()).toEqual([f.subjectId, second].sort());
    expect(loginFor(created.json.id).username).toBe('fac-multi');
  });

  it('updates the login username when the Employee ID changes and replaces subjects with the full list', async () => {
    const second = addSubject('IT 103');
    const created = await createFacultyWithSubjects('FAC-SYNC', [f.subjectId, second]);
    const id = created.json.id;
    const res = await post({
      action: 'update-faculty',
      id,
      data: {
        employee_id: 'FAC-SYNC2',
        first_name: 'Test',
        last_name: 'Faculty',
        department_id: f.departmentId,
        email: 'sync@example.com',
      },
      subjectIds: [second],
    });
    expect(res.status).toBe(200);
    expect(db.prepare('SELECT employee_id FROM faculty WHERE id = ?').get(id)).toMatchObject({ employee_id: 'FAC-SYNC2' });
    expect(loginFor(id).username).toBe('fac-sync2');
    expect(subjectIdsFor(id)).toEqual([second]);
  });

  it('does not change the Employee ID or login when the new username is taken', async () => {
    await post({ action: 'create-user', data: { username: 'fac-taken', role: 'admin', is_active: 1, must_change_password: 0 }, password: 'Admin-pass-1' });
    const second = addSubject('IT 104');
    const created = await createFacultyWithSubjects('FAC-TAKEN2', [f.subjectId, second]);
    const id = created.json.id;
    const res = await post({
      action: 'update-faculty',
      id,
      data: { employee_id: 'fac-taken', first_name: 'Test', last_name: 'Faculty', department_id: f.departmentId },
      subjectIds: [f.subjectId, second],
    });
    expect(res.status).toBe(400);
    expect(res.json.fields?.employee_id).toBeDefined();
    expect(db.prepare('SELECT employee_id FROM faculty WHERE id = ?').get(id)).toMatchObject({ employee_id: 'FAC-TAKEN2' });
    expect(loginFor(id).username).toBe('fac-taken2');
  });

  it('creates no faculty when the login username is already taken', async () => {
    await post({ action: 'create-user', data: { username: 'fac-dup', role: 'admin', is_active: 1, must_change_password: 0 }, password: 'Admin-pass-1' });
    const res = await createFacultyWithSubjects('FAC-DUP', [f.subjectId]);
    expect(res.status).toBe(400);
    expect(res.json.fields?.employee_id).toBeDefined();
    expect(db.prepare("SELECT id FROM faculty WHERE employee_id = 'FAC-DUP'").get()).toBeUndefined();
  });
});
