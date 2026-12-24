// Local SQLite only: allow schedules.faculty_id to be NULL so the Schedule
// Status page can remove an instructor assignment.
//
// The app never runs schema migrations at runtime (see docs/DEPLOYMENT.md),
// and SQLite cannot drop NOT NULL with ALTER TABLE. This script rebuilds the
// schedules table in place, copying every row, and recreates the indexes.
// It is idempotent: if the column is already nullable it does nothing.
//
// Usage: npm run migrate:sqlite-faculty-nullable
// Backs up the database to data/backups/ first.

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const Database = require('better-sqlite3');

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = process.env.CSMS_DATA_DIR ? path.resolve(process.env.CSMS_DATA_DIR) : path.join(root, 'data');
const dbPath = path.join(dataDir, 'csms.db');

if (!fs.existsSync(dbPath)) {
  console.error(`No SQLite database at ${dbPath}. Start the app once (or run npm run seed) first.`);
  process.exit(1);
}

const db = new Database(dbPath);
db.pragma('foreign_keys = OFF');

const column = db
  .prepare('PRAGMA table_info(schedules)')
  .all()
  .find((c: any) => c.name === 'faculty_id');
if (!column) {
  console.error('schedules.faculty_id does not exist; nothing to migrate.');
  process.exit(1);
}
if (column.notnull === 0) {
  console.log('schedules.faculty_id is already nullable. Nothing to do.');
  process.exit(0);
}

const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const backupDir = path.join(dataDir, 'backups');
fs.mkdirSync(backupDir, { recursive: true });
const backupPath = path.join(backupDir, `csms-pre-006-${stamp}.db`);
// Checkpoint the WAL first so the file copy includes every committed row.
db.pragma('wal_checkpoint(TRUNCATE)');
fs.copyFileSync(dbPath, backupPath);
console.log(`Backed up database to ${backupPath}`);

const before = db.prepare('SELECT COUNT(*) AS c FROM schedules').get().c;

db.exec(`
BEGIN;

ALTER TABLE schedules RENAME TO schedules_old;

CREATE TABLE schedules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  section_id INTEGER NOT NULL REFERENCES sections(id),
  subject_id INTEGER NOT NULL REFERENCES subjects(id),
  faculty_id INTEGER REFERENCES faculty(id),
  room_id INTEGER NOT NULL REFERENCES rooms(id),
  time_slot_id INTEGER REFERENCES time_slots(id),
  semester_id INTEGER NOT NULL REFERENCES semesters(id),
  component TEXT NOT NULL DEFAULT 'LEC' CHECK (component IN ('LEC', 'LAB')),
  day_of_week TEXT NOT NULL CHECK (day_of_week IN ('monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday')),
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'DRAFT'
    CHECK (status IN ('DRAFT', 'PENDING_REVIEW', 'APPROVED', 'PUBLISHED', 'CANCELLED', 'ARCHIVED')),
  data_environment TEXT NOT NULL DEFAULT 'DEMO',
  published_at TEXT,
  approved_by TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
  CHECK (start_time < end_time)
);

INSERT INTO schedules (
  id, section_id, subject_id, faculty_id, room_id, time_slot_id, semester_id,
  component, day_of_week, start_time, end_time, status, data_environment,
  published_at, approved_by, created_at, updated_at
)
SELECT
  id, section_id, subject_id, faculty_id, room_id, time_slot_id, semester_id,
  component, day_of_week, start_time, end_time, status, data_environment,
  published_at, approved_by, created_at, updated_at
FROM schedules_old;

DROP TABLE schedules_old;

CREATE INDEX IF NOT EXISTS idx_schedules_faculty ON schedules(faculty_id, time_slot_id);
CREATE INDEX IF NOT EXISTS idx_schedules_room ON schedules(room_id, time_slot_id);
CREATE INDEX IF NOT EXISTS idx_schedules_section ON schedules(section_id, time_slot_id);
CREATE INDEX IF NOT EXISTS idx_schedules_semester ON schedules(semester_id);
CREATE INDEX IF NOT EXISTS idx_schedules_semester_status ON schedules(semester_id, status);
CREATE INDEX IF NOT EXISTS idx_schedules_room_day ON schedules(semester_id, day_of_week, room_id);
CREATE INDEX IF NOT EXISTS idx_schedules_faculty_day ON schedules(semester_id, day_of_week, faculty_id);
CREATE INDEX IF NOT EXISTS idx_schedules_section_day ON schedules(semester_id, day_of_week, section_id);

CREATE UNIQUE INDEX IF NOT EXISTS uq_schedules_room_slot
  ON schedules(semester_id, time_slot_id, room_id) WHERE status NOT IN ('CANCELLED', 'ARCHIVED');
CREATE UNIQUE INDEX IF NOT EXISTS uq_schedules_faculty_slot
  ON schedules(semester_id, time_slot_id, faculty_id) WHERE status NOT IN ('CANCELLED', 'ARCHIVED');
CREATE UNIQUE INDEX IF NOT EXISTS uq_schedules_section_slot
  ON schedules(semester_id, time_slot_id, section_id) WHERE status NOT IN ('CANCELLED', 'ARCHIVED');

COMMIT;
`);

// Keep the AUTOINCREMENT counter ahead of the copied ids.
db.prepare("UPDATE sqlite_sequence SET seq = (SELECT MAX(id) FROM schedules) WHERE name = 'schedules'").run();

const after = db.prepare('SELECT COUNT(*) AS c FROM schedules').get().c;
const nullable = db.prepare('PRAGMA table_info(schedules)').all().find((c: any) => c.name === 'faculty_id').notnull === 0;
db.close();

if (after !== before || !nullable) {
  console.error(`Migration check failed: rows ${before} -> ${after}, nullable=${nullable}. Restore ${backupPath} if needed.`);
  process.exit(1);
}
console.log(`Done: schedules.faculty_id is nullable and all ${after} rows were copied.`);