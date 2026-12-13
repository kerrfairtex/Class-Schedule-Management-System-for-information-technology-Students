import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type Database from 'better-sqlite3';

// Admin session for the Master list API; sign-in only needs setSession to
// accept the session it is given.
vi.mock('@/lib/modules/mod-01-auth/session', () => ({
  getSession: async () => ({ id: 999, role: 'admin', username: 'admin' }),
  setSession: async () => {},
  changePassword: async () => {},
}));

import { createTestDb, destroyTestDb, type TestFixtures } from '@/lib/persistence/test-db';
import { POST as adminPost } from '@/app/api/admin/route';
import { POST as loginPost } from '@/app/api/auth/login/route';
import { resolveLoginUsername } from '@/lib/modules/mod-01-auth/service';
import { checkLoginAllowed, MAX_FAILURES_PER_ACCOUNT, resetLoginThrottle } from '@/lib/modules/mod-01-auth/rate-limit';

let db: Database.Database;
let f: TestFixtures;

async function call(handler: (req: Request) => Promise<Response>, body: unknown, ip = '10.1.1.1') {
  const res = await handler(
    new Request('http://localhost/api', { method: 'POST', body: JSON.stringify(body), headers: { 'x-forwarded-for': ip } })
  );
  return { status: res.status, json: await res.json() };
}

const PASSWORD = 'Faculty-pass-1';

async function addFaculty(employee_id: string, email?: string) {
  const data = { employee_id, first_name: 'Ana', last_name: 'Reyes', department_id: f.departmentId, ...(email && { email }) };
  return call(adminPost, { action: 'create-faculty', data, subjectIds: [], password: PASSWORD });
}

describe('faculty sign in with their email', () => {
  beforeEach(() => {
    ({ db, fixtures: f } = createTestDb());
    resetLoginThrottle();
  });
  afterEach(() => destroyTestDb(db));

  it('signs in with the email on the faculty record, in any case', async () => {
    expect((await addFaculty('FAC-EM1', 'ana.reyes@gmail.com')).status).toBe(200);
    const res = await call(loginPost, { username: ' Ana.Reyes@Gmail.com ', password: PASSWORD });
    expect(res).toMatchObject({ status: 200, json: { success: true, role: 'faculty' } });
  });

  it('still signs in with the Employee ID', async () => {
    await addFaculty('FAC-EM2', 'em2@gmail.com');
    const res = await call(loginPost, { username: 'FAC-EM2', password: PASSWORD });
    expect(res).toMatchObject({ status: 200, json: { success: true } });
  });

  it('refuses a wrong password or an unknown email the same way', async () => {
    await addFaculty('FAC-EM3', 'em3@gmail.com');
    expect((await call(loginPost, { username: 'em3@gmail.com', password: 'wrong-pass-9' })).status).toBe(401);
    expect((await call(loginPost, { username: 'nobody@gmail.com', password: PASSWORD })).status).toBe(401);
  });

  it('counts failed email and Employee ID attempts against the same account', async () => {
    await addFaculty('FAC-EM4', 'em4@gmail.com');
    for (let i = 0; i < MAX_FAILURES_PER_ACCOUNT; i++) {
      await call(loginPost, { username: 'em4@gmail.com', password: 'wrong-pass-9' }, `10.2.0.${i}`);
    }
    expect(checkLoginAllowed('fac-em4', '10.9.9.9').allowed).toBe(false);
  });

  it('uses what was typed when it is not a faculty email', async () => {
    expect(await resolveLoginUsername('admin')).toBe('admin');
    expect(await resolveLoginUsername('someone@nowhere.test')).toBe('someone@nowhere.test');
  });
});

describe('faculty emails are unique', () => {
  beforeEach(() => ({ db, fixtures: f } = createTestDb()));
  afterEach(() => destroyTestDb(db));

  it('refuses a new faculty member whose email is taken, case ignored, and saves nothing', async () => {
    await addFaculty('FAC-U1', 'same@gmail.com');
    const res = await addFaculty('FAC-U2', 'SAME@gmail.com');
    expect(res.status).toBe(400);
    expect(res.json.fields.email).toBe('That email is already used by another faculty member');
    expect(db.prepare("SELECT id FROM faculty WHERE employee_id = 'FAC-U2'").get()).toBeUndefined();
  });

  it('refuses changing an email to one another faculty member has, but keeps your own', async () => {
    await addFaculty('FAC-U3', 'u3@gmail.com');
    const created = await addFaculty('FAC-U4', 'u4@gmail.com');
    const id = created.json.id;
    const edit = (email: string) =>
      call(adminPost, {
        action: 'update-faculty',
        id,
        data: { employee_id: 'FAC-U4', first_name: 'Ana', last_name: 'Reyes', department_id: f.departmentId, email },
        subjectIds: [],
      });
    expect((await edit('U3@gmail.com')).json.fields?.email).toBe('That email is already used by another faculty member');
    expect((await edit('U4@Gmail.com')).status).toBe(200);
  });

  it('lets any number of faculty have no email', async () => {
    expect((await addFaculty('FAC-N1')).status).toBe(200);
    expect((await addFaculty('FAC-N2')).status).toBe(200);
  });

  it('has the database refuse a duplicate email too', () => {
    const insert = db.prepare('INSERT INTO faculty (employee_id, first_name, last_name, email, department_id) VALUES (?, ?, ?, ?, ?)');
    insert.run('FAC-D1', 'A', 'B', 'dup@gmail.com', f.departmentId);
    expect(() => insert.run('FAC-D2', 'C', 'D', 'Dup@Gmail.com', f.departmentId)).toThrow(/uq_faculty_email/);
  });
});
