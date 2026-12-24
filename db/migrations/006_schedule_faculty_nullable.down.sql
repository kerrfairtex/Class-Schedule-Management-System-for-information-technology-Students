-- 006_schedule_faculty_nullable.down.sql
--
-- Rollback for 006_schedule_faculty_nullable.sql.
--
-- This puts the NOT NULL constraint back. It FAILS if any schedule has no
-- instructor, because such a row cannot satisfy NOT NULL. Assign an
-- instructor to every unassigned class first, or restore the backup taken
-- before 006. Nothing else is changed.

BEGIN;

DO $$
BEGIN
  IF to_regnamespace('csms') IS NULL THEN
    RAISE EXCEPTION 'schema csms does not exist; nothing to migrate';
  END IF;
END $$;

SET LOCAL search_path TO csms;

DO $$
DECLARE
  unassigned INTEGER;
BEGIN
  SELECT COUNT(*) INTO unassigned FROM schedules WHERE faculty_id IS NULL;
  IF unassigned > 0 THEN
    RAISE EXCEPTION
      '% schedule(s) have no instructor; assign one to each before rolling back 006', unassigned;
  END IF;
END $$;

ALTER TABLE schedules ALTER COLUMN faculty_id SET NOT NULL;

COMMIT;