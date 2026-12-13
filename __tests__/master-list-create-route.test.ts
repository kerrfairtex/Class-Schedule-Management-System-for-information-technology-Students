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
