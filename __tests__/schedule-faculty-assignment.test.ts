import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import type Database from 'better-sqlite3';
import { createTestDb, destroyTestDb, type TestFixtures } from '@/lib/persistence/test-db';
import { assignScheduleFaculty, createSchedule, transitionSchedule } from '@/lib/modules/mod-03-schedule-engine/service';
import { friendlyDbError } from '@/lib/modules/mod-02-master-list/validation';

let db: Database.Database;
let fixtures: TestFixtures;

const input = () => ({
  section_id: fixtures.sectionId,
  subject_id: fixtures.subjectId,
  faculty_id: fixtures.facultyId,
  room_id: fixtures.roomId,
  time_slot_id: fixtures.timeSlotId,
  semester_id: fixtures.semesterId,
});

const facultyOf = (id: number) =>
  (db.prepare('SELECT faculty_id FROM schedules WHERE id = ?').get(id) as { faculty_id: number | null }).faculty_id;

const statusOf = (id: number) =>
  (db.prepare('SELECT status FROM schedules WHERE id = ?').get(id) as { status: string }).status;

function addFaculty(name: string, subjectId: number | null) {
  const info = db
    .prepare('INSERT INTO faculty (employee_id, first_name, last_name, email, phone, department_id) VALUES (?, ?, ?, ?, ?, ?)')
    .run(`FAC-${name}`, name, 'Test', `fac-${name}@trac.edu.ph`, '09000000000', fixtures.departmentId);
  const id = Number(info.lastInsertRowid);
  if (subjectId !== null) {
    db.prepare('INSERT INTO faculty_subjects (faculty_id, subject_id) VALUES (?, ?)').run(id, subjectId);
  }
  return id;
}

describe('schedule status faculty assignment (MOD-05)', () => {
  beforeEach(() => {
    ({ db, fixtures } = createTestDb());
  });
  afterEach(() => destroyTestDb(db));

  it('assigns another faculty member and sends the class back to draft', async () => {
    const other = addFaculty('Other', fixtures.subjectId);
    const s = await createSchedule(input());
    await transitionSchedule(s.id, 'PENDING_REVIEW');
    await transitionSchedule(s.id, 'APPROVED');

    const result = await assignScheduleFaculty(s.id, other);
    expect(result.schedule.faculty_id).toBe(other);
    expect(facultyOf(s.id)).toBe(other);
    expect(statusOf(s.id)).toBe('DRAFT');
    expect(result.warnings).toEqual([]);
  });

  it('removes the instructor assignment entirely', async () => {
    const s = await createSchedule(input());
    const result = await assignScheduleFaculty(s.id, null);
    expect(result.schedule.faculty_id).toBeNull();
    expect(facultyOf(s.id)).toBeNull();
    expect(statusOf(s.id)).toBe('DRAFT');
  });

  it('lets an administrator assign a faculty member not linked to the subject, with a warning', async () => {
    const other = addFaculty('Unqualified', null); // no faculty_subjects rows
    const s = await createSchedule(input());
    const result = await assignScheduleFaculty(s.id, other);
    expect(facultyOf(s.id)).toBe(other);
    expect(result.warnings.join(' ')).toMatch(/not assigned to teach this subject/i);
  });

  it('still blocks a room, section or instructor clash', async () => {
    const buildingId = (db.prepare('SELECT id FROM buildings LIMIT 1').get() as { id: number }).id;
    const room2 = Number(
      db.prepare('INSERT INTO rooms (building_id, code, name, capacity) VALUES (?, ?, ?, ?)').run(
        buildingId,
        'R102',
        'Room 102',
        40
      ).lastInsertRowid
    );
    const other = addFaculty('Clashing', fixtures.subjectId);
    // Another class at the same time, in another section and room, with the
    // instructor we are about to assign.
    const section2 = Number(
      db
        .prepare(
          'INSERT INTO sections (code, program_id, year_level, semester_id) VALUES (?, (SELECT program_id FROM sections WHERE id = ?), 1, ?)'
        )
        .run('BSIT-1B', fixtures.sectionId, fixtures.semesterId).lastInsertRowid
    );
    await createSchedule({ ...input(), faculty_id: other, room_id: room2, section_id: section2 });
    const s = await createSchedule(input());
    const err = await assignScheduleFaculty(s.id, other).catch((e) => e);
    expect(friendlyDbError(err)).toMatch(/already assigned to another class/i);
  });

  it('locks a published class against an instructor change', async () => {
    const other = addFaculty('Late', fixtures.subjectId);
    const s = await createSchedule(input());
    for (const step of ['PENDING_REVIEW', 'APPROVED', 'PUBLISHED'] as const) {
      expect((await transitionSchedule(s.id, step)).ok).toBe(true);
    }
    const err = await assignScheduleFaculty(s.id, other).catch((e) => e);
    expect(friendlyDbError(err)).toMatch(/^Cannot change the instructor of a published class/);
    expect(facultyOf(s.id)).toBe(fixtures.facultyId);
  });
});