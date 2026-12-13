# Class Schedule Management System (CSMS)

**Tawi-Tawi Regional Agricultural College (TRAC)** — Bachelor of Science in Information Technology (BSIT)

A department-level Academic Scheduling Management Information System (MIS) built as a **modular monolith** with layered architecture, RBAC, and local-first SQLite deployment for LAN-based client/server access.

## Developers

The CSMS was developed by the following students of the BSIT program:

- Jimlani Paiji K.
- Albashrie Mashul A.
- Haidin Magbanua S.
- Jemmarie Ubias A.
- Aizalyn Kasim D.

The developer list represents the system developers and does not constitute the official TRAC administration or institutional contact directory. For institutional inquiries, contact the official TRAC offices (see `app/contact/page.tsx`).

## Architecture

```
Browser: public site (students, visitors) + Admin / Faculty portals
                │
                ▼
Presentation Layer — Dashboard, Schedule Board, Reports, Auth
                │
                ▼
Application Layer
  MOD-01 Authentication    MOD-05 Manual Adjustment
  MOD-02 Master List       MOD-06 Faculty Portal
  MOD-03 Schedule Engine   MOD-07 Public Student Access
  MOD-04 Conflict Engine   MOD-08 Database Service
  MOD-09 Room Bookings     MOD-10 Announcements
                │
                ▼
Domain Layer — Faculty, Subjects, Sections, Rooms, Schedules, etc.
                │
                ▼
Persistence Layer — PostgreSQL (prod) / SQLite (local), Backup, Transactions
```

## Modules

| Module | Description |
|--------|-------------|
| MOD-01 | RBAC authentication, session management, password hashing |
| MOD-02 | Master list — source of truth for all scheduling entities |
| MOD-03 | Rule-based schedule generation engine |
| MOD-04 | Conflict detection (faculty, room, section overlaps) |
| MOD-05 | Admin drag-and-drop schedule board with live validation |
| MOD-06 | Faculty portal — view and print schedules (read-only) |
| MOD-07 | Public student access — schedule finder by section/instructor, room availability, print (no account) |
| MOD-08 | Database backup, audit logging and the audit log viewer, settings |
| MOD-09 | Room bookings for exams, events, meetings, maintenance (no overlaps with classes) |
| MOD-10 | Dated public announcements |

## Getting Started (local development)

> **Use a local SQLite database for development.** The Supabase project is a
> **shared database used by other apps**, and production data lives in its `csms`
> schema. If `DATABASE_URL` is set (in your shell or a `.env` file) the app connects
> to it, so a "local" run would read and write production. Keep `DATABASE_URL`
> empty locally.

```bash
npm install
DATABASE_URL= npm run seed   # creates ./data/csms.db with the schema and demo data
DATABASE_URL= npm run dev    # http://localhost:3000
```

`npm run seed` is safe to re-run and refuses to run against the production
database (`lib/guards/production-database.ts`). Set `CSMS_DATA_DIR` to put the SQLite
file somewhere other than `./data`.

### Run Tests

```bash
npm test                  # unit, integration and UAT tests (in-memory SQLite)
npm run test:uat          # UAT acceptance tests only
npm run uat:api           # API-level UAT (needs a running local dev server)
bash scripts/verify.sh    # full gate: lint, tests, build, typecheck, secrets scan
```

The test setup refuses to run destructive suites when `DATABASE_URL` points at production.

### Local demo accounts

`npm run seed` creates these accounts **in your local database only**. Every one must
change its password at first login. Override with the env vars shown. The seeder never
runs against production.

| Role | Username | Local password | Override |
|------|----------|----------------|----------|
| Admin | `admin` | `admin123` | `ADMIN_PASSWORD` |
| Faculty | `fac-001` | `faculty123` | `FACULTY_PASSWORD` |

Accounts that admins create in the app have no default password: leave the password
blank and a random temporary password is generated and shown once.

## Tech Stack

- **Framework:** Next.js 16 (App Router), React, TypeScript; modular monolith
- **Database:** PostgreSQL on Supabase (`csms` schema) in production; SQLite
  (better-sqlite3) for local development and tests, through the same adapter
  (`lib/persistence/db.ts`)
- **Auth:** bcrypt password hashing, signed HTTP-only session cookies (8-hour expiry),
  login rate limit of 5 attempts per 15 minutes per IP
- **Styling:** Tailwind CSS
- **Hosting:** Render web service (Node 20)

## Deployment

Production is a **Render web service** that auto-deploys the `main` branch, connected to
the **Supabase** PostgreSQL database. See [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) for
the full steps, post-deploy checks and rollback.

- Build: `npm install; npm run build`
- Start: `node .next/standalone/server.js`
- Health: `GET /api/health` returns `"database":"up"` when the app and database are OK.

> `render.yaml` is not the source of truth: it still describes a Render-hosted
> database and an SQLite disk. The settings in the Render dashboard are what run.

### Database migrations (PostgreSQL)

The Supabase database is **shared with other apps**. CSMS owns only the `csms` schema;
never change anything outside it. The app never changes the schema on startup:
production changes are numbered SQL files in `db/migrations/`, each additive,
idempotent and paired with a `.down.sql` rollback, run by hand:

1. Read the file. Every migration must touch only `csms`.
2. Take a backup first (Supabase dashboard backup, or `pg_dump -n csms`).
3. Run it as `postgres` in the Supabase SQL editor (or `psql`).
4. To roll back, run the matching `.down.sql`.

| File | What it does |
|---|---|
| `001_csms_app_role.sql` | Least-privilege `csms_app` login role (no password set). Also covers tables added later (default privileges, and policies on tables with row level security such as `room_bookings` and `announcements`). See below. |
| `002_schedule_publish_workflow.sql` | Adds the schedule workflow columns the app relies on, plus unique indexes that stop double-booked rooms, faculty and sections. Refuses to run, changing nothing, if existing rows already clash. |
| `003_bookings_announcements_evidence.sql` | `room_bookings` and `announcements` (with row level security), plus repo definitions of the evidence tables that already exist in production. **Run before deploying the code that uses them**; until then those pages show a notice or nothing. |
| `004_flexible_class_times.sql` | Classes with their own day/start/end and a LEC/LAB part (existing classes back-filled from their period), subject lecture/lab units and hours, room types, section adviser and home room. **Required before deploying the flexible-times release**: the app reads these columns. Down file keeps the columns. |
| `005_unique_faculty_email.sql` | No two faculty records may share an email (case ignored; blank emails allowed), since faculty can sign in with it. Refuses to run, changing nothing, if two already share one, and lists their Employee IDs. Optional for the deploy: the app already refuses duplicates on the Faculty form. |

Fresh local databases get their schema from `initSchema()` in `lib/persistence/db.ts`
(via `npm run seed`). Keep it in step with the migrations.

#### Production database (Render + shared Supabase Postgres)

Production runs on Render with `DATABASE_URL` pointing at a Supabase Postgres database that other apps share. CSMS keeps all of its tables in the `csms` schema. When `DATABASE_URL` is set the app uses Postgres; without it, it falls back to local SQLite.

##### Dedicated `csms_app` role

`db/migrations/001_csms_app_role.sql` creates a login role that can only read and write rows in `csms`. It can't see or change other apps' tables, create or drop tables, or bypass row level security. Its `search_path` is fixed to `csms` at login.

1. **Apply it.** In the Supabase SQL editor (or psql as `postgres`), run `db/migrations/001_csms_app_role.sql`, then the verify queries at the bottom of the file. The last query must return no rows.
2. **Set a password.** Generate one locally with `openssl rand -base64 33 | tr -d '/+='` (letters and digits only, so it needs no URL encoding). Then either run `\password csms_app` in psql, or in the SQL editor run `ALTER ROLE csms_app WITH PASSWORD '<password>';` as an unsaved query. Never commit the password or save it in a snippet.
3. **Point the app at it.** On Render, set `DATABASE_URL` to the session pooler (port 5432) as `csms_app.<project-ref>`:
   `postgresql://csms_app.<project-ref>:<password>@<pooler-host>:5432/postgres`
4. **Deploy and confirm.** `GET /api/health` should return `"database":"up"`. The app refuses to serve if the active schema isn't `csms`.

Seed and schema scripts (`seed-production.ts`, `seed-render-db.ts`) create tables, so they need the `postgres` role, not `csms_app`.

**Rollback:** set `DATABASE_URL` back to the previous value and redeploy first, then run `db/migrations/001_csms_app_role.down.sql`. It removes only the role, its grants and its `csms_app_all` policies. No tables or rows are touched.

### Environment variables

Names only; never commit values. `.env.example` lists them.

| Name | Where | Purpose |
|---|---|---|
| `DATABASE_URL` | Production | Supabase PostgreSQL, session pooler (port 5432). **Leave empty locally** to use SQLite |
| `SESSION_SECRET` | Production | Signs session cookies (32+ random characters) |
| `NODE_ENV` | Production | `production` |
| `SITE_URL` | Optional | Public origin for sitemap, robots.txt and Open Graph (defaults to the Render URL) |
| `PG_POOL_MAX` | Optional | PostgreSQL pool size (default 5) |
| `CSMS_DATA_DIR` | Local | SQLite directory (default `./data`) |
| `ADMIN_PASSWORD`, `FACULTY_PASSWORD` | Local | Passwords for the local demo accounts |
| `SEED_DEFAULT_USERS` | Local | `0` to skip creating demo accounts |
| `CSMS_ALLOW_PRODUCTION_WRITES` | Never set by default | `1` overrides the production-database guard. Only for a deliberate, reviewed production fix |
| `CSMS_SYNC_DEMO_PASSWORDS` | Never in production | `1` lets the start script sync demo passwords |
| `CSMS_DISABLE_MUST_CHANGE_PASSWORD` | Testing only | `1` skips the forced password change |

## Students: no account needed

Students and visitors use the public site; only administrators and faculty sign in.

- **`/schedules`**: pick a section (or an instructor) to get the weekly timetable and
  class list; shareable `?section=` / `?faculty=` links and a print button.
- **`/rooms`**: which rooms are free right now (campus time, Asia/Manila), a "find a
  free room" search by day and period, and each room's weekly schedule.
- `/faculty`, `/courses`, `/academic-calendar`, `/contact`.

Old `/student/*` links redirect to `/schedules`. Student records stay in the Master
List (sections need them), but they never get a login, and the API refuses the
student role.

## Design system

One light theme, defined as tokens in `tailwind.config.ts` and component classes in
`app/globals.css`. Use the tokens, not raw colours.

| Token | Use |
|---|---|
| `paper`, `surface` | Page background, cards |
| `ink`, `ink-soft`, `muted` | Text: main, secondary, hints |
| `line`, `line-strong` | Borders, form-control borders |
| `lagoon` | Primary actions and links |
| `seagrass`, `coral` | Success / free, error / taken |
| `sand` (`.now-band`) | The current period: the one accent moment |

Type: Atkinson Hyperlegible for text, Archivo for headings (`font-display`). Shared
classes: `.page-title`, `.page-lead`, `.card`, `.btn-primary`, `.btn-secondary`,
`.input-field`, `.select-field`, `.data-table`, `.notice-info|success|warning|error`,
`.link`. Public pages use `PublicHeader` and `PublicFooter`; admin and faculty pages use
`PortalLayout`.

## Building a class schedule

1. **Master List → Subjects:** subject code, descriptive title, lecture and lab units,
   lecture and lab hours a week (e.g. IT 121: 2 lecture units + 1 lab unit, 2 lecture
   hours + 3 lab hours).
2. **Master List → Rooms:** mark each room as a lecture room or a laboratory.
3. **Master List → Sections:** **Add sets** for a year level (BSIT-1A, 1B, ...), then
   open each set to choose its adviser, home room and class size.
4. **Schedule board → Add a class:** set, subject, lecture or lab part, instructor,
   room, the days it meets (tick MWF, TTh, ...), start time and length (1 to 4 hours or
   any end time). Conflicts are checked on every chosen day before saving. Or use
   **Auto-fill drafts** for a set, which places each subject's lecture and lab hours.
5. **Hours check** (choose a set on the board): scheduled vs required hours per subject
   part, so nothing is missing or doubled.
6. Drag a class to another day or time (it keeps its length), or select it to edit,
   change status or delete. Then submit, approve and publish.

A clash is any **overlap** on the same day for the same room, instructor or set
(back-to-back is fine). Standard class periods (Terms and periods) remain the grid for
faculty availability, the free-room search and auto-fill.

## Schedule publishing workflow

Schedules are created on the **Schedule Board** (`/admin/schedule-board`) as **Draft**,
either manually or by auto-generation, and move through:

`Draft → Pending review → Approved → Published` (then `Cancelled` / `Archived`).

| Who | Sees |
|---|---|
| Admin (board, `/admin/schedules`) | Every status |
| Faculty portal | Approved and Published |
| Public site and students (`/`, `/schedules`, `/rooms`, `/faculty`, `/sections`) | Published, and only when the deployment's `data_environment` setting is `VERIFIED` or `PRODUCTION` (DEMO data is never public) |

To make published classes public, an admin sets **Settings → Data environment** to
VERIFIED (optionally applied to the active semester's existing schedules) once the
data has been checked against registrar records.

Published classes are locked: cancel one instead of moving or deleting it. Moving a
class that is pending review or approved returns it to Draft. Publishing is refused
while a blocking conflict exists. The rule lives in
`lib/modules/mod-03-schedule-engine/visibility.ts`; use it for any new schedule list.

## Project Structure

```
lib/
├── domain/              # Domain entities and constants
├── persistence/         # PostgreSQL/SQLite adapter, schema, seed, transactions
└── modules/
    ├── mod-01-auth/     # Authentication & RBAC
    ├── mod-02-master-list/
    ├── mod-03-schedule-engine/
    ├── mod-04-conflict-engine/
    ├── mod-08-database-service/
    ├── mod-09-room-bookings/
    └── mod-10-announcements/
app/
├── admin/               # Dashboard, schedule board, terms, bookings, announcements, audit, settings
├── faculty/             # Dashboard (teaching load), schedule, own availability
├── schedules/ today/ rooms/ announcements/   # Public pages (no login)
├── api/                 # REST API routes (presentation ↔ application layer)
components/public/       # PublicHeader/Footer, WeeklyTimetable, SectionPicker
db/migrations/           # Numbered, idempotent SQL with .down.sql rollbacks
proxy.ts                 # Route protection (MOD-01 RBAC)
lib/api/                 # Typed frontend API client
```

## Development Roadmap

- [x] Phase 1: Authentication, Master List, Database schema
- [x] Phase 2: Schedule Generation, Conflict Detection
- [x] Phase 3: Manual Adjustment, Faculty Portal, Student Portal (fullstack dashboards, grid/list views, print/PDF, manual CRUD)
- [x] Phase 4: Database Service (backup, audit logging)
- [x] Phase 5: Unit tests for MOD-03/MOD-04
- [x] Phase 5: Integration tests (auth + scheduling workflows)
- [x] Phase 5: User acceptance testing (UAT) — see [docs/UAT.md](docs/UAT.md)
- [x] Phase 6: Publishing workflow, public schedule finder and room availability, no student accounts
- [x] Phase 7: Terms and periods, room bookings, announcements, audit log, faculty availability and load, design system

## Reference

Workflow inspired by [University-TimetableManagement-Portal](https://github.com/namanadlakha3/University-TimetableManagement-Portal). Scoped strictly to department-level BSIT scheduling — no grading, attendance, or enrollment features.
