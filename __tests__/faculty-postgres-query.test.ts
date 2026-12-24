import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type Database from 'better-sqlite3';

// The faculty list query is used by the Master List > Faculty tab. PostgreSQL
// resolves `.all()` to a Promise (SQLite returns rows directly); this test
// fakes that so the query cannot regress only on the production database.
const state = vi.hoisted(() => ({
  faculty: [
    {
      id: 1,
      employee_id: 'FAC-1',
      first_name: 'Ada',
      last_name: 'Lovelace',
      email: 'ada@example.edu',
      phone: null,
      department_id: 1,
    },
  ],
  links: [{ faculty_id: 1, subject_id: 3, code: 'IT 101', name: 'Intro to Computing' }],
}));

vi.mock('@/lib/persistence/db', () => ({
  getDb: async () => ({
    prepare(sql: string) {
      if (sql.includes('FROM faculty ORDER BY')) return { all: async () => state.faculty };
      if (sql.includes('FROM faculty_subjects')) return { all: async () => state.links };
      if (sql.includes('FROM users')) return { all: async () => [] };
      throw new Error(`Unexpected query: ${sql}`);
    },
  }),
  withTransaction: async (fn: (db: unknown) => unknown) => fn({}),
  toInsertId: () => null,
}));

import { getFacultyWithSubjects } from '@/lib/modules/mod-02-master-list/service';

describe('getFacultyWithSubjects on a PostgreSQL-style driver', () => {
  it('awaits both queries and returns each faculty with its subject ids', async () => {
    const rows = await getFacultyWithSubjects();
    expect(rows).toHaveLength(1);
    expect(rows[0].subject_ids).toEqual([3]);
    expect(rows[0].subjects).toEqual([{ id: 3, code: 'IT 101', name: 'Intro to Computing' }]);
  });
});