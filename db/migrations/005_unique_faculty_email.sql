-- 005_unique_faculty_email.sql
-- Faculty can sign in with the email on their faculty record as well as
-- their Employee ID, so an email may belong to one faculty record only.
--
-- What changes:
--   * faculty: a unique index on LOWER(email), so "Ana@x.com" and "ana@x.com"
--     count as the same email. Faculty with no email (NULL or '') are not
--     affected; any number of them may have none.
--
-- Properties:
--   * Additive and idempotent: CREATE UNIQUE INDEX IF NOT EXISTS. No data is
--     changed or deleted.
--   * Touches only the csms schema (shared database).
--   * Refuses to finish if two faculty records already share an email. It
--     lists their Employee IDs; give each a different email (or clear one) in
--     Master list > Faculty, then re-run. Nothing is changed in that case.
--
-- Before this runs, the new code still works: email sign-in only accepts an
-- email that exactly one faculty login has, and the Faculty form already
-- refuses a duplicate. The index guards against two saves at the same moment.
--
-- Backup: pg_dump --schema=csms (or a Supabase backup) before running.
-- Rollback: 005_unique_faculty_email.down.sql.
-- Run as: postgres (Supabase SQL editor). Can run before or after deploying.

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
  clashes TEXT;
BEGIN
  SELECT string_agg(ids, '; ') INTO clashes
  FROM (
    SELECT string_agg(employee_id, ', ' ORDER BY employee_id) AS ids
    FROM faculty
    WHERE email IS NOT NULL AND email <> ''
    GROUP BY LOWER(email)
    HAVING count(*) > 1
  ) dup;
  IF clashes IS NOT NULL THEN
    RAISE EXCEPTION 'These faculty share an email (Employee IDs, one group per shared email): %. Give each a different email, then re-run. Nothing was changed.', clashes;
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS uq_faculty_email
  ON faculty (LOWER(email)) WHERE email IS NOT NULL AND email <> '';

COMMIT;

-- Verify (read-only):
--   SELECT indexdef FROM pg_indexes WHERE schemaname = 'csms' AND indexname = 'uq_faculty_email';
