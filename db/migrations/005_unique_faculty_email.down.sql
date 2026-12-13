-- 005_unique_faculty_email.down.sql
-- Roll back 005: drop the unique index on faculty email. No data is changed.
--
-- After this, two faculty records could share an email again. The app still
-- refuses a duplicate on the Faculty form, and email sign-in only works for
-- an email that exactly one faculty login has.
--
-- Run as: postgres.

BEGIN;

SET LOCAL search_path TO csms;

DROP INDEX IF EXISTS uq_faculty_email;

COMMIT;
