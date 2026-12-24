import { getDb, toInsertId, withTransaction } from '@/lib/persistence/db';
import { hashPassword } from '@/lib/modules/mod-01-auth/service';
import type {
  AcademicYear,
  Building,
  Curriculum,
  Department,
  Faculty,
  Program,
  Room,
  Section,
  Semester,
  Student,
  Subject,
  TimeSlot,
  User,
  RoleName,
} from '@/lib/domain/types';
import { DAYS, TIME_SLOTS } from '@/lib/domain/constants';
import { logAudit } from '@/lib/modules/mod-08-database-service/audit';
import { describeBlockers } from '@/lib/modules/mod-02-master-list/references';
import { DomainError, FACULTY_EMAIL_TAKEN, ValidationError } from '@/lib/modules/mod-02-master-list/validation';

// Departments & Programs
export async function getDepartments(): Promise<Department[]> {
  const db = await getDb();
  return db.prepare('SELECT * FROM departments ORDER BY code').all() as Department[];
}

export async function getPrograms(): Promise<Program[]> {
  const db = await getDb();
  return db.prepare('SELECT * FROM programs ORDER BY code').all() as Program[];
}

// Academic Years & Semesters
export async function getAcademicYears(): Promise<AcademicYear[]> {
  const db = await getDb();
  return db.prepare('SELECT * FROM academic_years ORDER BY label DESC').all() as AcademicYear[];
}

export async function getActiveAcademicYear(): Promise<AcademicYear | null> {
  const db = await getDb();
  const ay = await db.prepare('SELECT * FROM academic_years WHERE is_active = 1 LIMIT 1').get() as AcademicYear | undefined;
  return ay ?? null;
}

export async function getSemesters(academicYearId?: number): Promise<Semester[]> {
  const db = await getDb();
  if (academicYearId) {
    return db
      .prepare('SELECT * FROM semesters WHERE academic_year_id = ? ORDER BY name')
      .all(academicYearId) as Semester[];
  }
  return db.prepare('SELECT * FROM semesters ORDER BY name').all() as Semester[];
}

export async function getActiveSemester(): Promise<Semester | null> {
  const db = await getDb();
  const sem = await db.prepare('SELECT * FROM semesters WHERE is_active = 1 LIMIT 1').get() as Semester | undefined;
  return sem ?? null;
}

// Buildings & Rooms
export async function getBuildings(): Promise<Building[]> {
  const db = await getDb();
  return db.prepare('SELECT * FROM buildings ORDER BY code').all() as Building[];
}

export async function createBuilding(code: string, name: string, userId?: number) {
  const db = await getDb();
  const result = await db.prepare('INSERT INTO buildings (code, name) VALUES (?, ?)').run(code, name);
  await logAudit(userId ?? null, 'CREATE', 'building', toInsertId(result));
  return toInsertId(result);
}

export async function getRooms(): Promise<Room[]> {
  const db = await getDb();
  return db
    .prepare(
      `SELECT r.*, b.code AS building_code, b.name AS building_name
       FROM rooms r JOIN buildings b ON b.id = r.building_id ORDER BY b.code, r.code`
    )
    .all() as Room[];
}

/**
 * True when a DELETE actually removed a row.
 * Both adapters report the affected row count in `changes`.
 */
function didDelete(result: any): boolean {
  if (!result) return false;
  const changes = Number(result.changes ?? 0);
  return Number.isFinite(changes) && changes > 0;
}

export async function createRoom(
  buildingId: number,
  code: string,
  name: string,
  capacity: number,
  userId?: number,
  extra: { room_type?: string } = {}
) {
  const db = await getDb();
  const result = await db
    .prepare('INSERT INTO rooms (building_id, code, name, capacity, room_type) VALUES (?, ?, ?, ?, ?)')
    .run(buildingId, code, name, capacity, extra.room_type ?? 'LECTURE');
  const id = toInsertId(result);
  await logAudit(userId ?? null, 'CREATE', 'room', id);
  return id;
}

export async function updateRoom(
  id: number,
  buildingId: number,
  code: string,
  name: string,
  capacity: number,
  userId?: number,
  extra: { room_type?: string } = {}
) {
  const db = await getDb();
  await db
    .prepare('UPDATE rooms SET building_id = ?, code = ?, name = ?, capacity = ?, room_type = COALESCE(?, room_type) WHERE id = ?')
    .run(buildingId, code, name, capacity, extra.room_type ?? null, id);
  await logAudit(userId ?? null, 'UPDATE', 'room', id);
  return id;
}

export async function deleteRoom(id: number, userId?: number): Promise<boolean> {
  const db = await getDb();
  // schedules.room_id references rooms.id with ON DELETE NO ACTION, so a
  // referenced room must not be removed. The counts come from the actual
  // foreign key constraints, so the message always matches the schema.
  const room = (await db.prepare('SELECT code FROM rooms WHERE id = ?').get(id) as { code: string } | undefined);
  const blocked = await describeBlockers('rooms', id, `Room ${room?.code ?? id}`);
  if (blocked) throw new DomainError(blocked);
  const result = await db.prepare('DELETE FROM rooms WHERE id = ?').run(id);
  if (!didDelete(result)) return false;
  await logAudit(userId ?? null, 'DELETE', 'room', id);
  return true;
}

// Subjects & Curriculum
export async function getSubjects(): Promise<Subject[]> {
  const db = await getDb();
  return db.prepare('SELECT * FROM subjects ORDER BY code').all() as Subject[];
}

export interface SubjectHours {
  lec_units?: number;
  lab_units?: number;
  lec_hours?: number;
  lab_hours?: number;
}

/**
 * Units and weekly hours for a subject. When lecture/lab units are given,
 * total units (credit_hours) is their sum; otherwise the subject is treated
 * as all lecture, one hour per unit.
 */
export function subjectHours(creditHours: number, extra: SubjectHours) {
  const given = extra.lec_units !== undefined || extra.lab_units !== undefined;
  const lec_units = given ? extra.lec_units ?? 0 : creditHours;
  const lab_units = given ? extra.lab_units ?? 0 : 0;
  return {
    credit_hours: given ? lec_units + lab_units : creditHours,
    lec_units,
    lab_units,
    lec_hours: extra.lec_hours ?? (given ? lec_units : creditHours),
    lab_hours: extra.lab_hours ?? 0,
  };
}

export async function createSubject(
  code: string,
  name: string,
  creditHours: number,
  programId: number,
  userId?: number,
  extra: SubjectHours = {}
) {
  const db = await getDb();
  const h = subjectHours(creditHours, extra);
  const result = await db
    .prepare(
      `INSERT INTO subjects (code, name, credit_hours, program_id, lec_units, lab_units, lec_hours, lab_hours)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(code, name, h.credit_hours, programId, h.lec_units, h.lab_units, h.lec_hours, h.lab_hours);
  const id = toInsertId(result);
  await logAudit(userId ?? null, 'CREATE', 'subject', id);
  return id;
}

export async function updateSubject(
  id: number,
  code: string,
  name: string,
  creditHours: number,
  programId: number,
  userId?: number,
  extra: SubjectHours = {}
) {
  const db = await getDb();
  const h = subjectHours(creditHours, extra);
  await db
    .prepare(
      `UPDATE subjects SET code = ?, name = ?, credit_hours = ?, program_id = ?,
       lec_units = ?, lab_units = ?, lec_hours = ?, lab_hours = ? WHERE id = ?`
    )
    .run(code, name, h.credit_hours, programId, h.lec_units, h.lab_units, h.lec_hours, h.lab_hours, id);
  await logAudit(userId ?? null, 'UPDATE', 'subject', id);
  return id;
}

export async function deleteSubject(id: number, userId?: number): Promise<boolean> {
  const db = await getDb();
  // curriculum.subject_id, faculty_subjects.subject_id and
  // schedules.subject_id reference subjects.id with ON DELETE NO ACTION.
  const subject = (await db.prepare('SELECT code, name FROM subjects WHERE id = ?').get(id) as { code: string; name: string } | undefined);
  const label = subject ? `${subject.code} (${subject.name})` : `Subject ${id}`;
  const blocked = await describeBlockers('subjects', id, label);
  if (blocked) throw new DomainError(blocked);
  const result = await db.prepare('DELETE FROM subjects WHERE id = ?').run(id);
  if (!didDelete(result)) return false;
  await logAudit(userId ?? null, 'DELETE', 'subject', id);
  return true;
}

export async function getCurriculum(programId?: number): Promise<Curriculum[]> {
  const db = await getDb();
  const sql = `
    SELECT c.*, s.code AS subject_code, s.name AS subject_name
    FROM curriculum c JOIN subjects s ON s.id = c.subject_id
    ${programId ? 'WHERE c.program_id = ?' : ''}
    ORDER BY c.year_level, c.semester_number, s.code
  `;
  return (programId
    ? db.prepare(sql).all(programId)
    : db.prepare(sql).all()) as Curriculum[];
}

export async function addCurriculumEntry(
  programId: number,
  subjectId: number,
  yearLevel: number,
  semesterNumber: number,
  userId?: number
) {
  const db = await getDb();
  const result = await db
    .prepare(
      `INSERT INTO curriculum (program_id, subject_id, year_level, semester_number)
       VALUES (?, ?, ?, ?)`
    )
    .run(programId, subjectId, yearLevel, semesterNumber);
  const id = toInsertId(result);
  await logAudit(userId ?? null, 'CREATE', 'curriculum', id);
  return id;
}

// Sections
const SECTION_SELECT = `
  SELECT sec.*, f.first_name || ' ' || f.last_name AS adviser_name, r.code AS home_room_code
  FROM sections sec
  LEFT JOIN faculty f ON f.id = sec.adviser_id
  LEFT JOIN rooms r ON r.id = sec.home_room_id`;

export async function getSections(semesterId?: number): Promise<Section[]> {
  const db = await getDb();
  if (semesterId) {
    return db.prepare(`${SECTION_SELECT} WHERE sec.semester_id = ? ORDER BY sec.code`).all(semesterId) as Section[];
  }
  return db.prepare(`${SECTION_SELECT} ORDER BY sec.code`).all() as Section[];
}

export interface SectionDetails {
  capacity?: number;
  adviser_id?: number | null;
  home_room_id?: number | null;
}

/**
 * Add the next `count` sets for a year level: BSIT-1A, BSIT-1B, ... Existing
 * codes are skipped, so asking for 3 sets when 1A exists adds 1B, 1C, 1D.
 */
export async function createSectionSets(
  programId: number,
  yearLevel: number,
  count: number,
  semesterId: number,
  userId?: number
): Promise<string[]> {
  if (!Number.isInteger(count) || count < 1 || count > 12) throw new DomainError('Add between 1 and 12 sets at a time.');
  const db = await getDb();
  const program = (await db.prepare('SELECT code FROM programs WHERE id = ?').get(programId)) as { code: string } | undefined;
  if (!program) throw new DomainError('The selected Program no longer exists');
  const existing = new Set(
    ((await db.prepare('SELECT code FROM sections').all()) as { code: string }[]).map((r) => r.code.toUpperCase())
  );
  const created: string[] = [];
  for (let i = 0; i < 26 && created.length < count; i++) {
    const code = `${program.code}-${yearLevel}${String.fromCharCode(65 + i)}`;
    if (existing.has(code.toUpperCase())) continue;
    await createSection(code, programId, yearLevel, semesterId, userId);
    created.push(code);
  }
  if (created.length < count) throw new DomainError(`Only ${created.length} more set(s) fit (A to Z) for year ${yearLevel}.`);
  return created;
}

export async function createSection(
  code: string,
  programId: number,
  yearLevel: number,
  semesterId: number,
  userId?: number,
  extra: SectionDetails = {}
) {
  const db = await getDb();
  const result = await db
    .prepare(
      `INSERT INTO sections (code, program_id, year_level, semester_id, capacity, adviser_id, home_room_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(code, programId, yearLevel, semesterId, extra.capacity ?? 40, extra.adviser_id ?? null, extra.home_room_id ?? null);
  const id = toInsertId(result);
  await logAudit(userId ?? null, 'CREATE', 'section', id);
  return id;
}

export async function updateSection(
  id: number,
  code: string,
  programId: number,
  yearLevel: number,
  semesterId: number,
  userId?: number,
  extra: SectionDetails = {}
) {
  const db = await getDb();
  await db
    .prepare(
      `UPDATE sections SET code = ?, program_id = ?, year_level = ?, semester_id = ?,
       capacity = COALESCE(?, capacity), adviser_id = ?, home_room_id = ? WHERE id = ?`
    )
    .run(code, programId, yearLevel, semesterId, extra.capacity ?? null, extra.adviser_id ?? null, extra.home_room_id ?? null, id);
  await logAudit(userId ?? null, 'UPDATE', 'section', id);
  return id;
}

export async function deleteSection(id: number, userId?: number): Promise<boolean> {
  const db = await getDb();
  // students.section_id and schedules.section_id reference sections.id with
  // ON DELETE NO ACTION, so a referenced section cannot be removed.
  const section = (await db.prepare('SELECT code FROM sections WHERE id = ?').get(id) as { code: string } | undefined);
  const blocked = await describeBlockers('sections', id, `Section ${section?.code ?? id}`);
  if (blocked) throw new DomainError(blocked);
  const result = await db.prepare('DELETE FROM sections WHERE id = ?').run(id);
  if (!didDelete(result)) return false;
  await logAudit(userId ?? null, 'DELETE', 'section', id);
  return true;
}

// Faculty
export async function getFaculty(): Promise<Faculty[]> {
  const db = await getDb();
  return db
    .prepare('SELECT * FROM faculty ORDER BY last_name, first_name')
    .all() as Faculty[];
}

export type FacultyWithSubjects = Faculty & {
  subject_ids: number[];
  subjects: { id: number; code: string; name: string }[];
  /** The login name actually linked to this faculty, if it has one. */
  login_username: string | null;
};

/**
 * Faculty rows for the Master List, including every subject assigned to each
 * teacher. The edit form needs the current subjects so saving cannot replace
 * them with an empty or partial list by accident.
 */
export async function getFacultyWithSubjects(): Promise<FacultyWithSubjects[]> {
  const db = await getDb();
  // PostgreSQL's driver resolves `.all()` to a Promise; SQLite returns the
  // rows directly. Awaiting both keeps this query working on either backend.
  const faculty = (await db.prepare('SELECT * FROM faculty ORDER BY last_name, first_name').all()) as Faculty[];
  if (faculty.length === 0) return [];

  const placeholders = faculty.map(() => '?').join(', ');
  const rows = (await db
     .prepare(
       `SELECT fs.faculty_id AS faculty_id, s.id AS subject_id, s.code AS code, s.name AS name
       FROM faculty_subjects fs
       JOIN subjects s ON s.id = fs.subject_id
       WHERE fs.faculty_id IN (${placeholders})
       ORDER BY s.code`
     )
     .all(...faculty.map((f) => f.id))) as { faculty_id: number; subject_id: number; code: string; name: string }[];

  const byFaculty = new Map<number, { id: number; code: string; name: string }[]>();
  for (const row of rows) {
    const list = byFaculty.get(row.faculty_id) ?? [];
    list.push({ id: row.subject_id, code: row.code, name: row.name });
    byFaculty.set(row.faculty_id, list);
  }

  // The login name is the source of truth for resetting a password. It is the
  // Employee ID for faculty created here, but older or imported rows can have a
  // different login, so the form must not assume they are the same.
  const logins = (await db
    .prepare("SELECT faculty_id, username FROM users WHERE role = 'faculty' AND faculty_id IS NOT NULL")
    .all()) as { faculty_id: number; username: string }[];
  const loginByFaculty = new Map(logins.map((login) => [login.faculty_id, login.username]));

  return faculty.map((f) => {
    const subjects = byFaculty.get(f.id) ?? [];
    return {
      ...f,
      subject_ids: subjects.map((s) => s.id),
      subjects,
      login_username: loginByFaculty.get(f.id) ?? null,
    };
  });
}

/**
 * Faculty sign in with their email as well as their Employee ID, so an email
 * may belong to one faculty record only (case ignored). The uq_faculty_email
 * index enforces this too; checking first puts the message on the Email field.
 */
async function assertFacultyEmailFree(
  email: string | null | undefined,
  exceptId?: number,
  database?: any
) {
  if (!email) return;
  const db = database ?? await getDb();
  const taken = await db
    .prepare('SELECT id FROM faculty WHERE LOWER(email) = LOWER(?) AND id <> ? LIMIT 1')
    .get(email, exceptId ?? 0);
  if (taken) throw new ValidationError('email', FACULTY_EMAIL_TAKEN);
}

async function insertFacultyRow(
  db: any,
  data: Omit<Faculty, 'id'>,
  subjectIds: number[]
): Promise<number> {
  const result = await db
    .prepare(
      `INSERT INTO faculty (employee_id, first_name, last_name, email, phone, department_id)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(
      data.employee_id,
      data.first_name,
      data.last_name,
      data.email,
      data.phone,
      data.department_id
    );
  const facultyId = toInsertId(result);
  if (facultyId === null) {
    throw new Error('Faculty record was created but its ID could not be read');
  }
  const insertSubject = db.prepare(
    'INSERT INTO faculty_subjects (faculty_id, subject_id) VALUES (?, ?)'
  );
  for (const subjectId of subjectIds) {
    await insertSubject.run(facultyId, subjectId);
  }
  return facultyId;
}

export async function createFaculty(
  data: Omit<Faculty, 'id'>,
  subjectIds: number[],
  userId?: number
) {
  return withTransaction(async (db) => {
    await assertFacultyEmailFree(data.email, undefined, db);
    const facultyId = await insertFacultyRow(db, data, subjectIds);
    await logAudit(userId ?? null, 'CREATE', 'faculty', facultyId);
    return facultyId;
  });
}

/**
 * Create a faculty member and their login in one transaction.
 *
 * The Faculty tab creates both. If the login fails (for example the Employee
 * ID is already a username), the faculty row and its subject assignments are
 * rolled back, so no orphan is left behind.
 */
export async function createFacultyWithLogin(
  data: Omit<Faculty, 'id'>,
  subjectIds: number[],
  login: {
    username: string;
    password: string;
    role: RoleName;
    must_change_password: number;
  },
  userId?: number
): Promise<{ facultyId: number; loginId: number }> {
  return withTransaction(async (db) => {
    await assertFacultyEmailFree(data.email, undefined, db);

    const takenUser = (await db
      .prepare('SELECT id FROM users WHERE LOWER(username) = LOWER(?) LIMIT 1')
      .get(login.username)) as { id: number } | undefined;
    if (takenUser) {
      throw new ValidationError('employee_id', 'That Employee ID is already used by a login');
    }
    // A faculty row can exist without a login (for example after an import),
    // and the Employee ID is unique on that table too. Checking it here turns
    // the database's raw unique-constraint error into a field-level message.
    const takenFaculty = (await db
      .prepare('SELECT id FROM faculty WHERE employee_id = ? LIMIT 1')
      .get(data.employee_id)) as { id: number } | undefined;
    if (takenFaculty) {
      throw new ValidationError('employee_id', 'That Employee ID is already in use');
    }

    const facultyId = await insertFacultyRow(db, data, subjectIds);
    const passwordHash = hashPassword(login.password);
    const userResult = await db
      .prepare(
        `INSERT INTO users (username, password_hash, role, faculty_id, student_id, must_change_password)
         VALUES (?, ?, ?, ?, NULL, ?)`
      )
      .run(login.username, passwordHash, login.role, facultyId, login.must_change_password);
    const loginId = toInsertId(userResult);
    if (loginId === null) {
      throw new Error('Login was created but its ID could not be read');
    }
    await logAudit(userId ?? null, 'CREATE', 'faculty', facultyId);
    await logAudit(userId ?? null, 'CREATE', 'user', loginId);
    return { facultyId, loginId };
  });
}

export async function updateFaculty(
  id: number,
  data: Omit<Faculty, 'id'>,
  subjectIds: number[],
  userId?: number
) {
  return withTransaction(async (db) => {
    const current = (await db
      .prepare('SELECT employee_id FROM faculty WHERE id = ?')
      .get(id)) as { employee_id: string } | undefined;
    if (!current) throw new DomainError('Faculty not found');

    await assertFacultyEmailFree(data.email, id, db);

    // The Employee ID is unique on the faculty table as well. Check it before
    // the UPDATE so a clash is reported under the field, not as a raw SQL error.
    const takenFaculty = (await db
      .prepare('SELECT id FROM faculty WHERE employee_id = ? AND id <> ? LIMIT 1')
      .get(data.employee_id, id)) as { id: number } | undefined;
    if (takenFaculty) {
      throw new ValidationError('employee_id', 'That Employee ID is already in use');
    }

    // The login username is the Employee ID. Change it in this same
    // transaction so editing the Employee ID cannot leave a stale login.
    const user = (await db
      .prepare('SELECT id, username FROM users WHERE faculty_id = ?')
      .get(id)) as { id: number; username: string } | undefined;
    const newUsername = data.employee_id.toLowerCase();
    if (user && user.username.toLowerCase() !== newUsername) {
      const taken = (await db
        .prepare('SELECT id FROM users WHERE LOWER(username) = LOWER(?) AND id <> ? LIMIT 1')
        .get(newUsername, user.id)) as { id: number } | undefined;
      if (taken) {
        throw new ValidationError('employee_id', 'That Employee ID is already used by another login');
      }
    }

    await db
      .prepare(
        `UPDATE faculty SET employee_id = ?, first_name = ?, last_name = ?, email = ?, phone = ?, department_id = ?
         WHERE id = ?`
      )
      .run(
        data.employee_id,
        data.first_name,
        data.last_name,
        data.email,
        data.phone,
        data.department_id,
        id
      );

    if (user && user.username.toLowerCase() !== newUsername) {
      await db.prepare('UPDATE users SET username = ? WHERE id = ?').run(newUsername, user.id);
    }

    await db.prepare('DELETE FROM faculty_subjects WHERE faculty_id = ?').run(id);
    const insertSubject = db.prepare(
      'INSERT INTO faculty_subjects (faculty_id, subject_id) VALUES (?, ?)'
    );
    for (const subjectId of subjectIds) {
      await insertSubject.run(id, subjectId);
    }
    await logAudit(userId ?? null, 'UPDATE', 'faculty', id);
    return id;
  });
}

export async function deleteFaculty(id: number, userId?: number): Promise<boolean> {
  const db = await getDb();
  // schedules.faculty_id references faculty.id with ON DELETE NO ACTION, so
  // a faculty member who is on a schedule must not be removed. The schedule
  // is NOT deleted automatically - the admin reassigns it.
  const faculty = (await db
    .prepare('SELECT first_name, last_name, employee_id FROM faculty WHERE id = ?')
    .get(id) as { first_name: string; last_name: string; employee_id: string } | undefined);
  const label = faculty
    ? `${faculty.first_name} ${faculty.last_name}`
    : `Faculty ${id}`;
  return withTransaction(async () => {
    // Delete referencing rows FIRST. users.faculty_id and
    // faculty_subjects.faculty_id have NO ACTION delete rules, so removing
    // the faculty row before them raises a foreign key violation. These are
    // the rows the delete owns, so they are not blockers.
    await db.prepare('DELETE FROM faculty_availability WHERE faculty_id = ?').run(id);
    await db.prepare('DELETE FROM faculty_subjects WHERE faculty_id = ?').run(id);
    // audit_logs.user_id is nullable, so the audit trail of the login
    // accounts is kept and the actor is detached. Without this the FK
    // violation on audit_logs fires while the user row is being removed and
    // the delete fails with a generic "still referenced" message.
    await db
      .prepare('UPDATE audit_logs SET user_id = NULL WHERE user_id IN (SELECT id FROM users WHERE faculty_id = ?)')
      .run(id);
    await db.prepare('DELETE FROM users WHERE faculty_id = ?').run(id);
    // schedules.faculty_id references faculty.id with ON DELETE NO ACTION,
    // so a faculty member who is on a schedule must not be removed. The
    // schedule is NOT deleted automatically - the admin reassigns it.
    const blocked = await describeBlockers('faculty', id, label);
    if (blocked) throw new DomainError(blocked);
    const result = await db.prepare('DELETE FROM faculty WHERE id = ?').run(id);
    if (!didDelete(result)) return false;
    await logAudit(userId ?? null, 'DELETE', 'faculty', id);
    return true;
  });
}

// Students
export async function getStudents(): Promise<Student[]> {
  const db = await getDb();
  return db
    .prepare(
      `SELECT s.*, sec.code AS section_code
       FROM students s JOIN sections sec ON sec.id = s.section_id
       ORDER BY s.student_id`
    )
    .all() as Student[];
}

export async function createStudent(
  data: Omit<Student, 'id' | 'section_code'>,
  userId?: number
) {
  const db = await getDb();
  const result = await db
    .prepare(
      `INSERT INTO students (student_id, first_name, last_name, email, section_id)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(data.student_id, data.first_name, data.last_name, data.email, data.section_id);
  const id = toInsertId(result);
  await logAudit(userId ?? null, 'CREATE', 'student', id);
  return id;
}

export async function updateStudent(
  id: number,
  data: Omit<Student, 'id' | 'section_code'>,
  userId?: number
) {
  const db = await getDb();
  await db
    .prepare(
      `UPDATE students SET student_id = ?, first_name = ?, last_name = ?, email = ?, section_id = ?
       WHERE id = ?`
    )
    .run(data.student_id, data.first_name, data.last_name, data.email, data.section_id, id);
  await logAudit(userId ?? null, 'UPDATE', 'student', id);
  return id;
}

export async function deleteStudent(id: number, userId?: number): Promise<boolean> {
  const db = await getDb();
  // users.student_id references students.id with ON DELETE NO ACTION, so a
  // student who still has a login account must not be removed.
  const student = (await db
    .prepare('SELECT student_id, first_name, last_name FROM students WHERE id = ?')
    .get(id) as { student_id: string; first_name: string; last_name: string } | undefined);
  const label = student
    ? `${student.first_name} ${student.last_name} (${student.student_id})`
    : `Student ${id}`;
  return withTransaction(async () => {
    // users.student_id references students.id — remove the user first. The
    // login account is part of the delete, so it is not a blocker. Its
    // audit rows are detached first because audit_logs.user_id is nullable
    // and would otherwise raise a foreign key violation here.
    await db
      .prepare('UPDATE audit_logs SET user_id = NULL WHERE user_id IN (SELECT id FROM users WHERE student_id = ?)')
      .run(id);
    await db.prepare('DELETE FROM users WHERE student_id = ?').run(id);
    const blocked = await describeBlockers('students', id, label);
    if (blocked) throw new DomainError(blocked);
    const result = await db.prepare('DELETE FROM students WHERE id = ?').run(id);
    if (!didDelete(result)) return false;
    await logAudit(userId ?? null, 'DELETE', 'student', id);
    return true;
  });
}

// Users
export async function getUsers(): Promise<User[]> {
  const db = await getDb();
  return db
    .prepare(
      `SELECT u.id, u.username, u.role, u.is_active, u.must_change_password,
              u.faculty_id, u.student_id,
              CASE
                WHEN u.role = 'faculty' THEN (SELECT employee_id FROM faculty WHERE id = u.faculty_id)
                WHEN u.role = 'student' THEN (SELECT student_id FROM students WHERE id = u.student_id)
                ELSE NULL
              END AS external_id
       FROM users u
       ORDER BY u.role, u.username`
    )
    .all() as User[];
}

/**
 * Edit an account's status. The role and the faculty link are fixed when the
 * account is created (a faculty login comes with its faculty record), so
 * they are never changed here: the form has no faculty field, and writing
 * one would unlink a faculty member from their own login.
 */
export async function updateUser(
  id: number,
  data: { is_active: number; must_change_password: number },
  userId?: number
) {
  const db = await getDb();
  await db
    .prepare('UPDATE users SET is_active = ?, must_change_password = ? WHERE id = ?')
    .run(data.is_active, data.must_change_password, id);
  await logAudit(userId ?? null, 'UPDATE', 'user', id);
  return id;
}

export async function deleteUser(id: number, userId?: number): Promise<boolean> {
  const db = await getDb();
  const user = (await db
    .prepare('SELECT username FROM users WHERE id = ?')
    .get(id) as { username: string } | undefined);
  // audit_logs.user_id references users.id with ON DELETE NO ACTION, so a
  // user with audit history cannot be removed. The rule is unchanged; only
  // the message is now specific.
  const blocked = await describeBlockers('users', id, `Account ${user?.username ?? id}`);
  if (blocked) throw new DomainError(blocked);
  const result = await db.prepare('DELETE FROM users WHERE id = ?').run(id);
  if (!didDelete(result)) return false;
  await logAudit(userId ?? null, 'DELETE', 'user', id);
  return true;
}

// Time Slots
export async function getTimeSlots(): Promise<TimeSlot[]> {
  const db = await getDb();
  return db
    .prepare('SELECT * FROM time_slots ORDER BY day_of_week, start_time')
    .all() as TimeSlot[];
}

export async function ensureTimeSlots() {
  const db = await getDb();
  const count = (db.prepare('SELECT COUNT(*) as c FROM time_slots').get() as { c: number }).c;
  if (count > 0) return;

  const insert = db.prepare(
    'INSERT INTO time_slots (day_of_week, start_time, end_time) VALUES (?, ?, ?)'
  );
  for (const day of DAYS) {
    for (const slot of TIME_SLOTS) {
      await insert.run(day, slot.start, slot.end);
    }
  }
}

export async function getDashboardStats() {
  const db = await getDb();
  const facultyRow = await db.prepare('SELECT COUNT(*) as c FROM faculty').get() as { c: number } | null;
  const studentsRow = await db.prepare('SELECT COUNT(*) as c FROM students').get() as { c: number } | null;
  const subjectsRow = await db.prepare('SELECT COUNT(*) as c FROM subjects').get() as { c: number } | null;
  const sectionsRow = await db.prepare('SELECT COUNT(*) as c FROM sections').get() as { c: number } | null;
  const roomsRow = await db.prepare('SELECT COUNT(*) as c FROM rooms').get() as { c: number } | null;
  const schedulesRow = await db.prepare('SELECT COUNT(*) as c FROM schedules').get() as { c: number } | null;
  return {
    faculty: facultyRow?.c ?? 0,
    students: studentsRow?.c ?? 0,
    subjects: subjectsRow?.c ?? 0,
    sections: sectionsRow?.c ?? 0,
    rooms: roomsRow?.c ?? 0,
    schedules: schedulesRow?.c ?? 0,
  };
}
