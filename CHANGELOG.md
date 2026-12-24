# Changelog

## Unreleased

### Sign-in
- **Added:** faculty can sign in with the email on their faculty record as well as their
  Employee ID; the login box already said "Email or ID" but only the ID worked. Failed
  attempts with either count against the same account.
- **Changed:** two faculty records can no longer share an email (case ignored). The
  Faculty form says so under the Email field. Migration
  `005_unique_faculty_email.sql` adds the matching database index; it refuses to run if
  existing faculty already share an email and lists their Employee IDs.

### Master list
- **Added:** a Login section on the Add faculty form. The admin can set the faculty
  member's password there (at least 8 characters); left blank, a temporary password is
  generated and shown once. Faculty sign in with their Employee ID as the username.
- **Fixed:** editing a faculty login in the Users tab no longer unlinks it from its faculty
  record. The Users tab now only adds admin accounts, and editing an account changes only
  whether it is active and must change its password; the username and role are shown but
  fixed (the username field used to accept edits that were never saved). Faculty
  logins are created when a faculty member is added in the Faculty tab.
- **Fixed:** on a phone the Add user password note ("Leave blank to generate a temporary
  password") was cut off inside the box. It now shows in full under the field.
- **Fixed:** the password typed on the Add user and Add faculty forms is now masked, and
  the browser no longer fills in the signed-in admin's own saved password there.
- **Fixed:** creating a login, from the Users tab or by adding a faculty member, is now
  recorded in the audit log. Editing and deleting logins already were.
- **Fixed:** the Faculty tab now shows each teacher's subjects. Editing a teacher loads
  their current subjects, so saving cannot wipe the list by accident, and the form can
  add or remove any number of them. The edit form's Login section can reset the faculty
  password: a temporary password is shown once and must be changed at first sign-in.
  Changing the Employee ID also updates the login username in the same save, and a
  duplicate Employee ID is reported under the field instead of failing silently.
- **Fixed:** resetting a faculty password now resolves the login through the faculty
  record instead of the Employee ID, so a teacher whose login name differs from their
  Employee ID (older or imported rows) no longer gets "User not found". The form shows
  the actual login name and disables reset when the faculty has no login. Username
  lookups are also case-insensitive.
- **Fixed:** on a phone the tab strip pushed Rooms and Users off-screen and made the page
  scroll sideways. The strip now scrolls on its own.
- **Fixed:** each tab shows "Loading…" while it loads and "Could not load … Try again" when
  it fails, instead of "No records yet". Only an expired session goes to the login page, and
  switching tabs quickly can no longer show one tab's rows under another's headings.
- **Fixed:** screen readers hear which tab is selected and hear success and error messages;
  the reset-password user picker has a label. Buttons read "Add subject", "Edit room" and so
  on, in sentence case.
- **Changed:** the Vitest config is now `vitest.config.mts`, which ends the "ESM syntax in a
  file loaded as CommonJS" warning on every test run.

### Printed schedules
- **Changed:** the class list on /schedules follows the registrar's format: one row per
  subject with code, description, units, then lecture and lab time, day (M T W Th F S Su)
  and room side by side, and a total-units row. An instructor's list adds a Section column
  and has no total.
- **Added:** printed timetables open with a college and program letterhead, the term and
  the section or instructor, and print in landscape with a ruled, black-on-white class list.
  The faculty teaching schedule shares the same letterhead.
- **Added:** a "Print or save as PDF" button on the admin schedule board. The printout has
  the letterhead (marked as a working copy, since it includes drafts), the week grid and
  the class list for the chosen set or all sets, without cancelled classes or admin controls.
- **Fixed:** week grids shrink to fit the page when printed instead of being cut off.
- **Added:** a "Print room schedule" button on each room's page (/rooms?room=…). The printout
  has the letterhead with the term and room, the room's weekly classes and its upcoming
  bookings, ready to post on the door.
- **Added:** a "Print all sections" button on /sections. The printout is the letterhead and
  one registrar-format class list per section, with its year level, adviser, home room and
  total units. It always prints every section; the search only filters the list on screen.
- **Added:** a "Print courses" button on /courses. The printout is a prospectus: subjects
  grouped by year and semester in curriculum order, with lecture, lab and total units and a
  total per term, then any subject not yet in the curriculum.
- **Added:** a "Print departments" button on /departments. The printout is a ruled table of
  each department's code, name and number of faculty, with a total. It lists no faculty names,
  like the page itself.
- **Added:** a "Print calendar" button on /academic-calendar. The printout is a ruled table
  of each academic year with its start and end dates and whether it is current.
- **Added:** a "Print announcements" button on /announcements. The printout is the current
  notices under the letterhead, dated "As of" today, in portrait, with no notice split across
  pages where it fits.

### Master list form
- **Fixed:** lecture and lab hours on the subject form are checked in the browser with
  the same rule as the server (0 to 40, in steps of 0.5), so a bad value is highlighted
  instead of being sent as NaN.
- **Fixed:** error and hint ids on the master list form share its `ml-` prefix, so
  screen readers link each message to the right input.
- **Fixed:** adding a user always failed with "Role must be admin, faculty or student":
  the role list sent 1 or 2 instead of the role name. It now defaults to Faculty.
- **Fixed:** when a sign-in outlived its user account (for example after a reseed
  re-created the admin), every add or edit saved the record and then answered "That
  record is still referenced by other records", so a retry said the code already
  existed. The audit log now records such changes without a user instead of failing.

### IT Building look across every page
- **Changed:** page titles, the homepage and the TRAC BSIT wordmark use a condensed heavy
  cut of Archivo in the sign green of the IT Building. The building's floor band (aqua
  stripe, wall yellow, maroon base) closes every public page header and runs down the
  portal sidebar edge, meeting a matching band under the term bar.
- **Changed:** the admin and faculty menus are grouped (Overview, Timetable, Campus,
  Records, Account; Teaching, Public site, Account) and every menu label is sentence case
  and matches its page title, for example "Conflicts" instead of "Conflict Detection" and
  "Schedule status" instead of "Schedule Management". The faculty dashboard is "Your week".
- **Changed:** "Sign-in" is now "Staff sign in", "Logout" is "Sign out", and Title Case
  labels, browser titles and "·"-joined details were rewritten in plain sentence case.
- **Changed:** sign-in, change password, page not found and error pages share the
  wordmark and band; change password links back to your dashboard.
- **Fixed:** the change password labels were not linked to their inputs, so screen
  readers announced unlabeled fields. The grid/list toggle now reports which view is on.

### Section picker
- **Changed:** year groups read "1st year", "2nd year", "3rd year" instead of "Year 1".
- **Changed:** a section with no published classes is shown greyed out as "No classes
  yet" and is not a link, instead of opening an empty timetable.

### Master List
- **Fixed:** Add and Edit Subject always failed with "Enter the lecture and/or lab
  units". The admin API dropped the lecture/lab units and hours before reading them.
  The same bug saved a section's adviser and home room as none, and every room as a
  lecture room.
- **Removed:** the "Login Password" field from the Add student form. Students have no
  accounts, and the server already ignored the value.

### Public site look
- **Changed:** the homepage has a teal hero over the IT building photo, the section
  picker and "Right now" panel as raised white cards, and three linked stat tiles
  (classes in session, rooms free, sections published).
- **Changed:** section buttons are larger tiles that show each section's weekly class
  count (homepage and /schedules).
- **Changed:** the public header has a college name strip, an icon mark and an
  outlined Sign-in button; the footer is dark teal.
- **Changed:** every other public page opens with the same teal title band
  (`PageHero`), and its lists, tables and panels are raised white cards. Pages that
  used a bare `<div>` now use `<main>`; Title Case headings are now sentence case.
- **Removed:** the count-up animation on Courses, Departments and Sections, and the
  now-unused `usePrefersReducedMotion` hook.
- **Docs:** the user guide's public-site sections (landing page, student guide,
  schedules, rooms, programs, calendar, information pages, navigation, buttons,
  workflows, empty states, mobile and accessibility) describe the current pages.
- **Docs:** the user guide's sign-in, administrator and faculty sections match the
  current portal (menus, dashboard, schedule board workflow, master list, settings,
  password change and reset); references to removed files and old screen names are gone.

### Scheduling rules
- **Added:** Settings → Scheduling rules: school day (default 7:00 AM–7:00 PM),
  instructor hours per week (24) and per day (8), and hours in a row without a
  30-minute break (4, for instructors and sections). Stored in `system_settings`;
  no migration.
- **Changed:** every class added, moved, edited, auto-filled or published is checked
  against these rules, and must have an instructor assigned to its subject in the
  Master List. Breaking a rule blocks saving, like a room clash. A class on several
  days counts all its days toward the weekly load.
- **Removed:** the class form's "Include instructors not assigned to this subject"
  option, since the server now refuses unassigned instructors.
- **Note:** classes already saved or published are not changed; ones that break a rule are
  listed under Conflicts, and a draft that breaks one cannot be published until fixed.

### Flexible class times, lecture/lab, sets
- **Added (database):** migration 004: class day/start/end and LEC/LAB part (existing
  classes back-filled), subject lecture/lab units and hours, room types, section
  adviser and home room. Run before deploying.
- **Added:** classes of any length on any days (MWF, TTh, ...); conflicts are time
  overlaps and name the clashing class; lab-in-lecture-room warning; edit any class;
  drag to any day/time keeping its length; per-set hours check; auto-fill places
  lecture and lab hours separately.
- **Added:** subject "Descriptive title" with lecture/lab units and hours; room type;
  section adviser, home room and class size; "Add sets" for a year level.
- **Changed:** board, public timetables and the faculty schedule draw classes on a
  real time axis, so a 3-hour lab looks three hours long; LEC/LAB shown everywhere.
- **Fixed:** Master List labels are associated with their inputs.

### Production release: design system and department tools
- **Added (database):** migration 003 with `room_bookings` and `announcements` (checks,
  indexes, row level security) and repo definitions of the evidence tables. Run it
  before deploying; see `docs/DEPLOYMENT.md`.
- **Added (admin):** Terms and periods, Room bookings, Announcements, Audit log; a
  dashboard that lists what needs attention.
- **Added (faculty):** own availability, weekly teaching load, today's classes.
- **Added (public):** `/today`, `/announcements`, bookings in room availability, a
  date-based free-room search, a home page built around the timetable.
- **Changed (design):** one light design system (lagoon, seagrass, sand; Atkinson
  Hyperlegible and Archivo) replacing the dark theme, glass effects and "Mission
  Control" copy; every admin page uses the same layout.
- **Removed:** fake status indicators, the unused "Remember me" box, dead components,
  `/api/public/stats`, and 7 unused dependencies.
- **Fixed:** evidence page and verification API used Postgres-only SQL; `npm run seed`
  now seeds the evidence layer.

### Students use the public site (no accounts)
- **Removed (breaking):** student login, `/student/*` pages and `/api/student`. Old links
  redirect to `/schedules`; old student logins are refused with a pointer to the public
  pages. Existing student user rows are left in the database, unused.
- **Added:** `/schedules` finder (by section or instructor, weekly grid or per-day list,
  class list, print, shareable links) and `/rooms` availability (free now on campus time,
  find a free room, weekly room schedule). Shared public navigation on all public pages.
- **Added:** `/forgot-password` page (the login form linked to a 404).
- **Changed:** landing page calls to action point students to schedules and rooms;
  "Staff sign in" for admins and faculty; broken `/admin` and `/student` footer links
  replaced.
- **Changed:** `/faculty` no longer shows employee IDs (login usernames) and runs on SQLite.

### Admin and faculty portals
- **Added:** Settings → Data environment (DEMO / VERIFIED / PRODUCTION), audited,
  optionally applied to the active semester's schedules: the switch that makes
  published classes public.
- **Changed:** one complete admin menu on every admin page (Schedule Status, Conflicts,
  Settings and Evidence had none) and a faculty menu with Change Password.
- **Fixed:** Settings listed the shared database's `public` tables (other apps) and
  rendered them blank; it now lists only CSMS tables.

### Security
- **Fixed:** the login rate limiter exempted "demo" usernames, including `admin`, so the
  production admin account accepted unlimited password guesses. Throttling is now per
  account (5 failures/15 min) and per IP (20 failures/15 min) with no exemptions.

### Schedule board and publishing (MOD-05)
- **Fixed:** draft schedules were public. The landing-page count, `/sections` and the
  student and faculty portals listed every schedule; they now follow one visibility
  rule (staff: all; faculty: approved + published; students: published; public:
  published and non-DEMO).
- **Added:** submit / approve / publish / cancel controls on the Schedule Board, per
  class and in bulk. Before this, nothing could reach Published.
- **Added:** manual entry filters subjects by curriculum and faculty by subject,
  disables rooms too small for the section, previews conflicts live, and shows
  availability warnings that used to be dropped.
- **Fixed:** conflict errors reached the admin as "The record could not be saved"; the
  real reason is shown now.
- **Changed:** published classes are locked (cancel instead); moving a reviewed or
  approved class returns it to Draft; cancelled and archived classes free their slot.
- **Changed:** board shows Saturday slots, several classes per cell, loading/empty/error
  states, keyboard and touch actions; admin tool sidebar stacks on small screens.
- **Added:** `db/migrations/002_schedule_publish_workflow.sql` (+ `.down.sql`): the
  workflow columns production already had but no repo file created, and unique indexes
  against double bookings. Must be run manually; see README.

### Security
- New faculty, student and user accounts no longer get the shared default password
  `faculty123` / `student123` when the admin leaves it blank. A random temporary
  password is generated, shown once, and must be changed at first login. Typed
  passwords must be at least 8 characters everywhere.
- `/admin/conflicts`, `/admin/evidence`, `/admin/schedules` and `/admin/settings` now
  require the admin role; any logged-in user could open them before.
- Security headers on every response: CSP, X-Frame-Options, nosniff, Referrer-Policy,
  Permissions-Policy, HSTS (production).
- The landing page no longer loads an unpinned script from unpkg at runtime.
- `approved_by` is bound as a query parameter instead of spliced into SQL.

### Added
- Custom 404 and error pages, `sitemap.xml`, `robots.txt`; optional `SITE_URL`.

### Fixed
- Dashboards and portal schedule pages (`PortalLayout`) are usable on phones: the
  sidebar is an off-canvas drawer below the `lg` breakpoint.
- `npm run seed` now creates the schema and demo data for a local SQLite database; it
  used to do nothing, and the real seeder failed on SQLite.

### Removed
- Stale, unused `postgresql-schema.sql` and the no-op `scripts/seed.ts`.

### Docs
- README and `docs/DEPLOYMENT.md` now describe production as it is (Render + shared
  Supabase PostgreSQL, `csms` schema): setup, env var names, migrations, deploy,
  post-deploy checks and rollback. `.env.example` leaves `DATABASE_URL` empty so local
  runs use SQLite instead of the shared database.

### Fixed
- PostgreSQL adapter uses a connection pool instead of one shared client. Concurrent
  requests no longer share a transaction (a rollback could undo another user's writes),
  and a dropped connection no longer breaks every request until restart.
- Transactions run on a dedicated connection with `SET LOCAL search_path TO csms`.
- The app refuses to start serving if the active schema is not `csms`, so it can never
  read or write another app's tables in the shared database.
- `/api/health` now checks the database and returns 503 when it is down or on the wrong schema.

### Added
- Optional `PG_POOL_MAX` env var (default 5).

### Security
- `scripts/sync-demo-passwords.cjs` no longer runs in production unless
  `CSMS_SYNC_DEMO_PASSWORDS=1`; it used to reset six live accounts' passwords on every
  Render start. Hard-coded fallback passwords were removed; accounts without an env
  password are skipped. All its queries are qualified with `csms.`.
- `scripts/seed-render-db.ts` now calls the production-database guard.

## Unreleased (database role)

### Fixed (Supabase)
- `001_csms_app_role.sql` failed on Supabase with "permission denied to alter role":
  the SQL editor's `postgres` role is not a superuser, and only a holder may set
  SUPERUSER/REPLICATION/BYPASSRLS (and, on Postgres 16+, CREATEDB/CREATEROLE), even
  to switch them off. The role is now created with defaults (none of those), and the
  migration stops with a clear message if an existing `csms_app` has any of them.
  Tested against a non-superuser role on PostgreSQL 18: runs, re-runs, verify queries,
  and the down file.

### Added
- `db/migrations/001_csms_app_role.sql` (+ `.down.sql`): least-privilege `csms_app`
  login role limited to row access in the `csms` schema, with `search_path`, statement
  and idle-transaction timeouts set at login. Not applied automatically; see README.

### Fixed
- Production guard now recognises the project ref for any login role
  (`csms_app.<ref>`) and on direct `db.<ref>.supabase.co` hosts.
