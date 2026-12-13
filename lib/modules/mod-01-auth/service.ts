import bcrypt from 'bcryptjs';
import { getDb, toInsertId } from '@/lib/persistence/db';
import type { RoleName, SessionUser, User } from '@/lib/domain/types';

const SALT_ROUNDS = 10;

export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, SALT_ROUNDS);
}

export function verifyPassword(password: string, hash: string): boolean {
  return bcrypt.compareSync(password, hash);
}

/**
 * Turn what was typed in the login box into a username. Faculty may type the
 * email on their faculty record instead of their Employee ID; it is matched
 * case-insensitively and only when exactly one faculty login has it. Anything
 * else (including an admin username that contains "@") is used as typed, so
 * the rate limit and the password check always see one name per account.
 */
export async function resolveLoginUsername(typed: string): Promise<string> {
  if (!typed.includes('@')) return typed;
  const db = await getDb();
  const rows = (await db
    .prepare(
      `SELECT u.username FROM users u JOIN faculty f ON f.id = u.faculty_id
       WHERE u.role = 'faculty' AND LOWER(f.email) = LOWER(?) LIMIT 2`
    )
    .all(typed)) as { username: string }[];
  return rows.length === 1 ? rows[0].username : typed;
}

export async function authenticate(username: string, password: string): Promise<User | null> {
  const db = await getDb();
  // Usernames are matched case-insensitively. The login route lowercases the
  // submitted username, so an exact comparison would miss any account whose
  // stored username is not already lowercase (e.g. a student id like
  // '2025-0001' seeded in caps, or a row created before this rule).
  const user = db
    .prepare('SELECT * FROM users WHERE LOWER(username) = LOWER(?) AND is_active = 1')
    .get(username) as Promise<User | undefined>;
  // .get() returns a Promise on the PostgreSQL adapter; await it for both backends.
  const resolvedUser = await user;

  if (!resolvedUser || !verifyPassword(password, resolvedUser.password_hash)) return null;
  return resolvedUser;
}

export async function getUserById(id: number): Promise<User | null> {
  const db = await getDb();
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as Promise<User | undefined>;
  return (await row) || null;
}

/** Insert a login and return its id (null if the adapter cannot report it). */
export async function createUser(data: {
  username: string;
  password: string;
  role: RoleName;
  faculty_id?: number;
  student_id?: number;
  must_change_password?: number;
}): Promise<number | null> {
  const db = await getDb();
  const result = await db.prepare(
    `INSERT INTO users (username, password_hash, role, faculty_id, student_id, must_change_password)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(
    data.username,
    hashPassword(data.password),
    data.role,
    data.faculty_id ?? null,
    data.student_id ?? null,
    data.must_change_password ?? 0
  );
  return toInsertId(result);
}

export async function toSessionUser(user: User): Promise<SessionUser> {
  const db = await getDb();
  let name = user.username;

  if (user.role === 'faculty' && user.faculty_id) {
    const f = await (db
      .prepare('SELECT first_name, last_name FROM faculty WHERE id = ?')
      .get(user.faculty_id) as Promise<{ first_name: string; last_name: string } | undefined>);
    if (f) name = `${f.first_name} ${f.last_name}`;
  }

  if (user.role === 'student' && user.student_id) {
    const s = await (db
      .prepare('SELECT first_name, last_name FROM students WHERE id = ?')
      .get(user.student_id) as Promise<{ first_name: string; last_name: string } | undefined>);
    if (s) name = `${s.first_name} ${s.last_name}`;
  }

  if (user.role === 'admin') name = 'Administrator';

  return {
    id: user.id,
    username: user.username,
    role: user.role,
    facultyId: user.faculty_id ?? undefined,
    studentId: user.student_id ?? undefined,
    name,
    mustChangePassword: user.must_change_password === 1,
  };
}

export function authorize(session: SessionUser | null, roles: RoleName[]): boolean {
  return !!session && roles.includes(session.role);
}

export function generateRandomPassword(length: number = 16): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$%&*';
  const bytes = require('crypto').randomBytes(length);
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars[bytes[i] % chars.length];
  }
  return result;
}

export const MIN_PASSWORD_LENGTH = 8;

/**
 * The first password for a new login. An admin-typed password must be at
 * least 8 characters; when none is given, a random temporary one is made
 * and the user must change it at first login. There is no shared default
 * password: one would let anyone sign in to every account an admin forgot
 * to set.
 */
export function initialPassword(
  raw: unknown
): { password: string; temporary: boolean } | { error: string } {
  const typed = raw === undefined || raw === null ? '' : String(raw);
  if (typed === '') return { password: generateRandomPassword(), temporary: true };
  if (typed.length < MIN_PASSWORD_LENGTH) {
    return { error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters` };
  }
  return { password: typed, temporary: false };
}

/**
 * Where each role lands after signing in. Students are absent on purpose:
 * they have no accounts, because schedules and room availability are public.
 */
export const PORTAL_HOME: Partial<Record<RoleName, string>> = {
  admin: '/admin/dashboard',
  faculty: '/faculty/dashboard',
};

/** Only staff roles with a portal may sign in. */
export function canSignIn(role: RoleName): boolean {
  return role in PORTAL_HOME;
}
