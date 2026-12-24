-- 006_schedule_faculty_nullable.sql
--
-- The Schedule Status page lets an administrator assign any faculty member to
-- a class, or remove the instructor assignment entirely. A class with no
-- instructor is valid while it is still in DRAFT / PENDING_REVIEW / APPROVED
-- (it is sent back to DRAFT whenever the instructor changes), so
-- schedules.faculty_id must allow NULL.
--
-- What changes:
--   * schedules.faculty_id: NOT NULL -> nullable. No data is changed or
--     deleted; every existing row keeps its instructor.
--
-- Properties:
--   * One constraint is relaxed. Additive in practice: nothing is inserted,
--     updated or deleted, and every existing row still has a faculty_id.
--   * Touches only the csms schema (shared database).
--   * Idempotent: DROP NOT NULL on an already nullable column succeeds.
--
-- Backup: pg_dump --schema=csms (or a Supabase backup) before running.
-- Rollback: 006_schedule_faculty_nullable.down.sql. That down migration sets
-- NOT NULL again and will fail if any class is currently unassigned; assign
-- an instructor to every such class first (or restore the backup).
--
-- Run as: postgres (Supabase SQL editor), BEFORE deploying the code that can
-- write an unassigned class. Run it with the app stopped or accept a brief
-- lock on the schedules table.

BEGIN;

DO $$
BEGIN
  IF to_regnamespace('csms') IS NULL THEN
    RAISE EXCEPTION 'schema csms does not exist; nothing to migrate';
  END IF;
END $$;

SET LOCAL search_path TO csms;

ALTER TABLE schedules ALTER COLUMN faculty_id DROP NOT NULL;

COMMIT;

-- Verify (read-only):
--   SELECT is_nullable FROM information_schema.columns
--   WHERE table_schema = 'csms' AND table_name = 'schedules'
--     AND column_name = 'faculty_id';   -- expect YES