import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type Database from 'better-sqlite3';

// SQLite has no information_schema, so the blocker check is stubbed. Each
// test sets what it reports and sees which connection it was given.
const blockers = vi.hoisted(() => ({ message: null as string | null, connections: [] as unknown[] }));
vi.mock('@/lib/modules/mod-02-master-list/references', () => ({
  describeBlockers: async (_entity: string, _id: number, _label: string, database?: unknown) => {
    blockers.connections.push(database);
    return blockers.message;
  },
}));

import { createTestDb, destroyTestDb, type TestFixtures } from '@/lib/persistence/test-db';
import { setDb } from '@/lib/persistence/db';
import { createFaculty, deleteFaculty, deleteStudent, updateFaculty } from '@/lib/modules/mod-02-master-list/service';

let db: Database.Database;
let f: TestFixtures;
let tx: { __isPostgres: true; prepare: Database.Database['prepare'] };

/**
 * Stands in for the PostgreSQL facade: `transaction` hands the callback its
 * own connection, and the shared pool refuses statements while a transaction
 * is open, since on PostgreSQL those would run outside it.
 */
function usePostgresLikeDb() {
  let inTransaction = false;
  tx = { __isPostgres: true, prepare: (sql: string) => db.prepare(sql) };
  setDb({
    __isPostgres: true,
    prepare: (sql: string) => {
      if (inTransaction) throw new Error(`pool used inside a transaction: ${sql}`);
      return db.prepare(sql);
    },
    transaction: async <T>(fn: (database: unknown) => Promise<T>): Promise<T> => {
      inTransaction = true;
      db.exec('BEGIN');
      try {
        const result = await fn(tx);
        db.exec('COMMIT');
        return result;
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      } finally {
        inTransaction = false;
      }
    },
  });
}

const count = (sql: string, ...params: unknown[]) =>
  Number((db.prepare(`SELECT COUNT(*) AS c FROM ${sql}`).get(...params) as { c: number }).c);

describe('master list transactions on a PostgreSQL-style connection', () => {
  beforeEach(() => {
    ({ db, fixtures: f } = createTestDb());
    usePostgresLikeDb();
    blockers.message = null;
    blockers.connections = [];
    db.prepare("INSERT INTO users (username, password_hash, role, faculty_id) VALUES ('fac-test', 'x', 'faculty', ?)").run(f.facultyId);
    db.prepare("INSERT INTO users (username, password_hash, role, student_id) VALUES ('stud-test', 'x', 'student', ?)").run(f.studentId);
  });
  afterEach(() => destroyTestDb(db));

  it('creates a faculty member and their login on the transaction connection', async () => {
    const id = await createFaculty(
      { employee_id: 'FAC-NEW', first_name: 'New', last_name: 'Faculty', email: null, phone: null, department_id: f.departmentId } as any,
      [f.subjectId],
      undefined,
      { username: 'fac-new', password: 'Temp-pass-123', must_change_password: 1 }
    );
    expect(count("users WHERE username = 'fac-new' AND faculty_id = ?", id)).toBe(1);
  });

  it('updates a faculty member and their subjects on the transaction connection', async () => {
    await updateFaculty(
      f.facultyId,
      { employee_id: 'FAC-TEST', first_name: 'Renamed', last_name: 'Faculty', email: null, phone: null, department_id: f.departmentId } as any,
      []
    );
    expect(db.prepare('SELECT first_name FROM faculty WHERE id = ?').get(f.facultyId)).toEqual({ first_name: 'Renamed' });
    expect(count('faculty_subjects WHERE faculty_id = ?', f.facultyId)).toBe(0);
    expect(count("audit_logs WHERE action = 'UPDATE' AND entity_type = 'faculty'")).toBe(1);
  });

  it('keeps the login and subjects of a faculty member whose delete is refused', async () => {
    blockers.message = 'Test Faculty is assigned to 1 schedule. Remove or reassign them first.';
    await expect(deleteFaculty(f.facultyId)).rejects.toThrow(/assigned to 1 schedule/);
    expect(blockers.connections).toEqual([tx]);
    expect(count('faculty WHERE id = ?', f.facultyId)).toBe(1);
    expect(count('users WHERE faculty_id = ?', f.facultyId)).toBe(1);
    expect(count('faculty_subjects WHERE faculty_id = ?', f.facultyId)).toBe(1);
    expect(count("audit_logs WHERE action = 'DELETE'")).toBe(0);
  });

  it('deletes an unblocked faculty member with their login, then audits it', async () => {
    await expect(deleteFaculty(f.facultyId)).resolves.toBe(true);
    expect(count('faculty WHERE id = ?', f.facultyId)).toBe(0);
    expect(count('users WHERE faculty_id = ?', f.facultyId)).toBe(0);
    expect(count("audit_logs WHERE action = 'DELETE' AND entity_type = 'faculty'")).toBe(1);
  });

  it('keeps the login of a student whose delete is refused', async () => {
    blockers.message = 'Student is enrolled. Remove or reassign them first.';
    await expect(deleteStudent(f.studentId)).rejects.toThrow(/enrolled/);
    expect(blockers.connections).toEqual([tx]);
    expect(count('users WHERE student_id = ?', f.studentId)).toBe(1);
    expect(count("audit_logs WHERE action = 'DELETE'")).toBe(0);
  });

  it('deletes an unblocked student with their login, then audits it', async () => {
    await expect(deleteStudent(f.studentId)).resolves.toBe(true);
    expect(count('students WHERE id = ?', f.studentId)).toBe(0);
    expect(count('users WHERE student_id = ?', f.studentId)).toBe(0);
    expect(count("audit_logs WHERE action = 'DELETE' AND entity_type = 'student'")).toBe(1);
  });
});
