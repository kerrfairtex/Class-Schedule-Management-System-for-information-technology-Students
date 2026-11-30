# Class Schedule Management System
## User Guide

---

### 1. About the System

**Verified UI** (from `app/page.tsx`, `lib/domain/constants.ts`):

The Class Schedule Management System (CSMS) is a department-level academic scheduling Management Information System (MIS) built for the **Tawi-Tawi Regional Agricultural College (TRAC)**, specifically for the **Bachelor of Science in Information Technology (BSIT)** program under the **Institute of Computing Studies**.

The system runs as a Next.js web application with a local-first SQLite backend. It is currently in active development and has **not** been formally adopted as an official institutional platform (per spec §47, stated in the footer of every public page).

**Live URL:** `https://class-schedule-management-system-for-1myk.onrender.com`

**Key facts (from `lib/domain/constants.ts`):**
- Institution: Tawi-Tawi Regional Agricultural College
- Department: Bachelor of Science in Information Technology (BSIT)
- Department code: BSIT
- Location: Nalil, Bongao, Tawi-Tawi, Philippines
- Legal foundation: Batas Pambnea Blg. 384 (April 8, 1983)
- System status (verified code): `DEVELOPMENT`

---

### 2. Who Uses the System

Two roles sign in; students use the public site without an account:

| Role | Description | Route Prefix |
|------|------------|-------------|
| Administrator | Full system access — manages schedules, master data, faculty availability, conflicts | `/admin/*` |
| Faculty | Views assigned teaching load, schedule board, and faculty availability | `/faculty/*` |
| Student / visitor | No account. Views published schedules, rooms, faculty and calendar on the public site | `/schedules`, `/rooms`, … |

**Public (unauthenticated)** users can access informational pages without logging in.

---

### 3. Getting Started

**Step 1:** Open a web browser and navigate to:
```
https://class-schedule-management-system-for-1myk.onrender.com
```

**Step 2:** Students: tap your section under **Choose your section** on the homepage, or use **Schedules**, **Today** or **Rooms** in the menu; no account needed. Administrators and faculty: click the **Sign-in** button at the top right (leads to `/login`).

**Step 3:** On the login page, enter your credentials and click **Sign In**.

**Step 4:** After successful authentication, you are redirected to your role-specific dashboard.

**Note:** No default credentials are provided in the repository. Credentials must be provisioned by an administrator through the Master List interface.

---

### 4. Landing Page

**Verified UI** (from `app/page.tsx`, `components/public/PublicHeader.tsx`, `components/public/PublicFooter.tsx`):

The landing page at `/` is public. Every number on it comes from the database at the
moment the page is opened; nothing is hardcoded. The public site uses one light theme
(white and pale grey with lagoon teal, seagrass green and sand accents).

#### 4.1 Header (every public page)
- **Top strip** (dark teal): the college name; on wider screens also the Institute of
  Computing Studies.
- **Brand:** a teal calendar icon with **TRAC BSIT / Class schedules**. Links to `/`.
- **Menu:** **Schedules**, **Today**, **Rooms**, **Faculty**, **Courses**, **Calendar**,
  **Contact**. The current page is underlined in teal.
- **Sign-in:** outlined teal button at the right, linking to `/login`.
- The header stays at the top of the screen while you scroll.

#### 4.2 Hero
- Dark teal band over a photo of the Information Technology building.
- Today's campus date and time, then the heading **Find your class.** and a one-line
  description ("No account needed").
- **Choose your section** card: one tile per section, grouped by year level. Each tile
  shows the section code and how many classes it meets per week (e.g. "BSIT-2A,
  12 classes"). Tapping a tile opens `/schedules?section=…`.
- If nothing is published this semester, the card shows "This semester's timetable has
  not been published yet." instead of the tiles.

#### 4.3 Right now panel
White card beside the section picker (below it on phones):
- **Right now:** classes in session, highlighted in sand, with subject, section, room
  (links to the room) and end time; or "No classes in session."
- **Coming up today:** the next three classes with start times.
- **All of today** link to `/today`.

#### 4.4 At a glance tiles
Three tiles overlapping the bottom of the hero. Each is a link:
- **Classes in session now** → `/today`
- **Rooms free right now** ("N of M") → `/rooms`
- **Section timetables published** → `/schedules`

#### 4.5 Announcements and program
- **Announcements:** the three newest current notices (pinned ones marked **Pinned**),
  with **See all** linking to `/announcements`.
- **BSIT at TRAC:** short description of the program and college, with an
  **About the program** button linking to `/about`.

#### 4.6 Footer (every public page)
Dark teal, three columns:
1. **TRAC BSIT class schedules:** institute and college, plus the notice that the system
   is not yet formally adopted as an official institutional platform.
2. **Students:** Class schedules, Today's classes, Room availability, Announcements,
   Academic calendar. **About:** About TRAC BSIT, User guide, Sign-in.
3. **Contact TRAC:** Office of the Registrar (registrar@trac.edu.ph), Office of Admission
   (admission@trac.edu.ph, 0951 733 7474), Office of the President (op@trac.edu.ph).

Bottom line: copyright and the developer names, linking to `/developers`.

#### 4.7 Other public pages
Every other public page starts with the same **teal title band**: the page title, a
short description and, on sub-pages, a back link (for example **All rooms** or
**All academic years**). Lists, tables and panels below it are white cards.

### 5. Login and Authentication

**Verified UI** (from `app/login/page.tsx`, `components/LoginForm.tsx`):

#### 5.1 How to Reach the Login Page

Click any of these:
- **Sign-in** in the navbar (also on mobile)
- **Sign-in** in the footer
- Direct URL: `https://class-schedule-management-system-for-1myk.onrender.com/login`

All three navbar portal links point to the same login page; role selection happens server-side after authentication based on the user's account.

#### 5.2 Login Form Fields

| Field | Label | Type | Required | Purpose |
|-------|-------|------|----------|---------|
| `username` | Username | Text input | Yes | Your assigned username (typically employee ID or student ID, lowercase) |
| `password` | Password | Password | Yes | Your password |

#### 5.3 Controls on the Login Page

| Control | Behavior |
|---------|----------|
| **Sign In** button | Submits credentials via POST to `/api/auth/login` |
| **Back to home** link | Returns to `/` |

#### 5.4 Authentication Flow

1. User enters username and password, clicks **Sign In**.
2. The form submits a POST request to `/api/auth/login` with JSON body `{ username, password }`.
3. The server validates credentials against the `users` table in SQLite (bcrypt password verification).
4. Rate limiting: 5 login attempts per 15-minute window per IP address (verified in `app/api/auth/login/route.ts`).

**On success:**
- A signed HTTP-only cookie (`csms_session`) is set (8-hour expiry)
- The server returns JSON `{ success: true, role: "admin"|"faculty", redirect: "/admin/dashboard" | "/faculty/dashboard" }`. A student account is refused (403) with a link to `/schedules`.
- Failed sign-ins are limited to 5 per account and 20 per IP address every 15 minutes.
- The UI navigates to the role-specific dashboard

**On failure:**
- Error message displayed in a red alert box: "Invalid credentials" or "Too many login attempts. Please try again later." (HTTP 401 or 429)
- The user remains on the login page

#### 5.5 Role-Based Redirects

| Role | Redirect Destination After Login |
|------|---------------------------------|
| admin | `/admin/dashboard` |
| faculty | `/faculty/dashboard` |

#### 5.6 Logout

Logout is performed via a POST form submission to `/api/auth/logout`. The logout button appears in the sidebar of every portal layout (`PortalLayout` component). On click:
1. The `csms_session` cookie is deleted
2. The user is redirected to `/` (homepage) via HTTP 303

#### 5.7 Access Restrictions

**Verified code behavior** (from `middleware.ts`):
- Public routes (no auth required): `/`, `/login`, `/about`, `/about/evidence`, `/schedules`, `/programs`, `/faculty`, `/rooms`, `/academic-calendar`, `/contact`
- Protected routes (auth required): `/admin/*`, `/faculty/*` (except the public `/faculty` directory). `/student/*` redirects to `/schedules`.
- If an unauthenticated user attempts to access a protected route, they are redirected to `/login`
- Root paths `/admin`, `/faculty`, `/student` (without subpages) are technically public per middleware but serve as entry points

**Note:** The middleware only runs on `/admin/:path*` and `/faculty/:path*`. Protected subpages redirect to `/login` if no session cookie is present.

---

### 6. Administrator Guide

Admin routes are prefixed with `/admin/`. All require admin role authentication.

#### 6.1 Admin Navigation Sidebar

The admin sidebar (`PortalSidebar` from `components/PortalLayout.tsx`) contains:

| Link | Label | Module |
|------|-------|--------|
| `/admin/dashboard` | Mission Control | System overview |
| `/admin/master-list` | Master List | Data management |
| `/admin/faculty-availability` | Faculty Availability | Instructor availability |
| `/admin/schedule-board` | Schedule Board | Building and publishing schedules |
| `/admin/schedules` | (linked from conflicts page only) | Scheduling workflow |
| `/admin/conflicts` | Conflicts | Conflict report |
| `/admin/evidence` | (linked from settings page only) | Source-of-truth |
| `/admin/settings` | (linked from evidence page only) | System config |

**Important:** The sidebar only contains the four main links (Dashboard, Master List, Faculty Availability, Schedule Board). The remaining admin pages (Schedules, Conflicts, Evidence, Settings) are reachable only through links in their sibling pages, NOT from the sidebar directly.

#### 6.2 Admin Dashboard — `/admin/dashboard`

**Verified UI** (from `app/admin/dashboard/page.tsx`):

The dashboard is wrapped in `PortalLayout` with role `admin`. It displays:

**Telemetry Bar** (top of content area):
- Academic Term: Shows active semester name (e.g., "AY 2024-2025 • First Semester")
- Active Week: "Week N" (calculated from current date)
- System Health: "SYSTEM NOMINAL" (green) when 0 conflicts, "DEGRADED PERFORMANCE" (amber) when conflicts > 0
- Conflict Alerts: Number of detected conflicts

**System Telemetry cards (6 MetricCards):**
1. Active Personnel — Faculty + Students total (split view: faculty as trend value, students as sub-value)
2. Enrolled IT Students — total student count
3. Active Subjects — total subjects count
4. Active Sections — total sections count
5. Lab Nodes — total rooms count (labeled "Lab Nodes")
6. Scheduled Operations — total schedules (shows conflicts as red trend if > 0)

**Operational Commands (QuickLink buttons):**
1. **Master List** — Manages faculty, subjects, rooms, sections, and curriculum
2. **Schedule Board** — Generate schedules, drag-and-drop manual adjustments
3. **Faculty Load Matrix** — View and configure faculty availability constraints
4. **Audit Logs** — Review system audit trail (`/api/admin?resource=audit`)

**Sidebar details** show:
- Role: ADMIN (uppercase)
- Administrator name
- College: TRAC
- Semester: Active semester name

#### 6.3 Master List — `/admin/master-list`

**Verified UI** (from `app/admin/master-list/page.tsx`, `components/MasterListForm.tsx`):

**Page header:**
- Title: "Master List"
- Subtitle: "Faculty, students, subjects, sections, rooms and user accounts."
- **Back up database** button — creates a SQLite backup file

**Tabs** (5 tabs):
- Faculty
- Students
- Subjects
- Sections
- Rooms

Each tab shows a data table with columns specific to that entity:

| Tab | Columns |
|-----|---------|
| Faculty | Employee ID, Name, Email, Phone |
| Students | Student ID, Name, Section, Email |
| Subjects | Code, Name, Credits |
| Sections | Code, Year Level |
| Rooms | Building, Code, Name, Capacity |

**Table behavior:**
- Empty state: "No records yet. Use the form above to add one."
- Record count: Shows "N record(s)" below the table
- Data is fetched from `/api/admin?resource=faculty|students|subjects|sections|rooms`

**Create forms** (collapses into the MasterListForm component, opened per tab):

When the "Add" form is submitted, it POSTs to `/api/admin` with:
- **Faculty:** `{ action: "create-faculty", data: { employee_id, first_name, last_name, email, phone, department_id }, subjectIds: [], password: "faculty123" }`
- **Students:** `{ action: "create-student", data: { student_id, first_name, last_name, email, section_id }, no password: student records never get a login }`
- **Subjects:** `{ action: "create-subject", code, name, credit_hours, program_id }`
- **Sections:** `{ action: "create-section", code, program_id, year_level, semester_id }`
- **Rooms:** `{ action: "create-room", building_id, code, name, capacity }`

The forms are dynamically rendered by `MasterListForm.tsx` based on the active tab. They are collapsed by default and expand into a form with fields populated from the metadata API (`/api/admin?resource=meta`).

#### 6.4 Faculty Availability — `/admin/faculty-availability`

**Verified UI** (from `app/admin/faculty-availability/page.tsx`):

**Page header:**
- Title: "Faculty Availability"
- Subtitle: "Mark the periods each instructor cannot teach. The schedule board warns before placing a class in one."

**Controls:**
1. **Faculty Member dropdown** — Selects a faculty member from a list (employee_id — full_name format)
2. After selecting a faculty member, a grid of time-slot buttons loads

**Time-slot grid:**
- Each slot is a clickable button showing day, start–end time, and available/unavailable status
- Green button (border-green-200): Available
- Red button (border-red-200): Unavailable
- Clicking toggles the status via POST to `/api/admin` with `{ action: "set-availability", facultyId, timeSlotId, isAvailable }`
- Status message appears: "Availability updated" in a blue alert box

#### 6.5 Schedule Board — `/admin/schedule-board`

**Verified UI** (from `app/admin/schedule-board/page.tsx`, `components/ScheduleBoard.tsx`):

**Page header:**
- Title: "Schedule Board"
- Subtitle: "Build each set's week: lectures and labs of any length, on the days they meet."

**Controls:**
1. **Add Schedule Manually** button — Opens the `ManualScheduleForm` form inline
2. **Filter section:** dropdown — Filters the board by section (default: "All sections")
3. **Auto-generate:** Buttons for each section — Click a section button to auto-generate schedules

**Manual Schedule Form** (when expanded):
Five dropdown fields:
- **Section** — Lists active sections by code
- **Subject** — Lists subjects (code — name format)
- **Faculty** — Lists faculty (employee_id — first_name last_name format)
- **Room** — Lists rooms (code — name format)
- **Time Slot** — Lists time slots (Day start–end format)
- **Create Schedule** button — Submits the form

On success: "Schedule created" message, form collapses, board refreshes.

**Schedule Board grid (ScheduleBoard component):**
- A table grid with time slots on rows and days (Monday–Friday) as columns
- Each cell with a schedule entry shows: subject code, section code, faculty name, room code
- Drag-and-drop: Schedule entries are draggable; dropping onto an empty slot moves the schedule (checked for conflicts)
- Delete icon (Trash2): Click to remove a schedule entry (requires `confirm("Remove this schedule entry?")`)
- Status messages appear for successful moves ("Schedule updated successfully") and errors

#### 6.6 Conflicts — `/admin/conflicts`

**Verified UI** (from `app/admin/conflicts/page.tsx`):

**Not in sidebar** — reachable only via the "Conflicts →" link in the schedules admin page.

**Page structure:**
- **Back link:** ← Admin Portal (links to `/login`)
- **Forward link:** Schedules → (links to `/admin/schedules`)
- **Title:** "Conflict Detection"
- **Active semester display**

**Status cards (3 metrics):**
1. Schedules With Blocking Conflicts (red card) — count of schedules with blocking conflicts
2. Validation Required (green card) — explanatory text: "Schedules with blocking conflicts cannot transition to PUBLISHED (spec §34)"
3. Conflict Categories (neutral card) — lists: faculty, room, section, capacity, availability

**Conflict display:**
- If no blocking conflicts: Green box with "No blocking conflicts detected."
- If conflicts exist: Red-bordered articles per schedule, showing:
  - Schedule ID (#N)
  - Status badge: "Blocking"
  - Day and time
  - Subject code · Section · Faculty · Room
  - List of conflict types (faculty, room, section, time, capacity, availability)

**Note:** This page reads directly from the SQLite database via server-side rendering (`getDb()`).

#### 6.7 Schedules — `/admin/schedules`

**Verified UI** (from `app/admin/schedules/page.tsx`):

**Not in sidebar** — reachable only via the "Schedules →" link in the conflicts admin page.

**Page structure:**
- **Back link:** ← Admin Portal (links to `/login`)
- **Forward link:** Conflicts → (links to `/admin/conflicts`)
- **Title:** "Schedule Management"
- **Active semester display**

**Status summary cards (6):**
- DRAFT — count
- PENDING REVIEW — count
- APPROVED — count
- PUBLISHED — count
- CANCELLED — count
- ARCHIVED — count

Status workflow per spec: DRAFT → PENDING_REVIEW → APPROVED → PUBLISHED

**Schedule table (when schedules exist):**
Columns: ID, Status, Day, Time, Subject, Section, Faculty, Room, Data, Published

If no schedules: Amber box with "No schedules yet. Use the Schedule Board to create draft schedules."

#### 6.8 Evidence Dashboard — `/admin/evidence`

**Verified UI** (from `app/admin/evidence/page.tsx`):

**Not in sidebar** — reachable only via the "Evidence →" link in the settings page.

**Page structure:**
- **Back link:** ← Admin Portal (links to `/login`)
- **Forward link:** Settings → (links to `/admin/settings`)
- **Title:** "Evidence Dashboard"
- **Subtitle:** "Source-of-Truth overview (spec §66)."

**Summary cards (4):**
1. Total Facts — count of all institutional facts
2. Verified / Official — count of VERIFIED + OFFICIAL status facts
3. Pending — count of PENDING_VERIFICATION facts
4. Review Overdue — count of facts past their review date (red)

**All Facts table** below — each fact is displayed as an article with:
- ID (code format)
- Status badge (VERIFIED, OFFICIAL, GOVERNMENT, CORROBORATED, PENDING VERIFICATION, UNVERIFIED, CONFLICTING, DEPRECATED)
- Category tag
- Review Due date (if applicable)
- Key (with underscores converted to spaces)
- Value
- Source ID and verification date

#### 6.9 System Settings — `/admin/settings`

**Verified UI** (from `app/admin/settings/page.tsx`):

**Not in sidebar** — reachable only via the "Settings →" link in the evidence page.

**Page structure:**
- **Back link:** ← Admin Portal (links to `/login`)
- **Forward link:** Evidence → (links to `/admin/evidence`)
- **Title:** "System Settings"
- **Subtitle:** "Deployment environment and source-of-truth configuration (spec §64)."

Two sections:
1. **Settings table** — key-value pairs of system settings with descriptions and last-updated timestamps
2. **Database tables list** — lists all SQLite tables in the database (for diagnostics)

---

#### 6.10 Terms and periods — `/admin/terms`

- **Academic years:** add one as `2026-2027` (optional start and end dates), then add its
  semesters (1st Semester, 2nd Semester, Summer).
- **Make active:** exactly one semester is active. Switching changes what the schedule
  board, auto-generation and the public site show; you are asked to confirm.
- **Class periods:** add a period by day, start and end; overlapping periods on the same
  day are refused. **Remove** works only for periods no class uses.

#### 6.11 Room bookings — `/admin/bookings`

Book a room for an exam, event, meeting or maintenance on a date and time. The booking is
refused if it overlaps another booking in that room or a class that meets there on that
weekday; the message names the clash. Bookings show on the public **Rooms** and **Today**
pages. **Cancel** removes a booking.

#### 6.12 Announcements — `/admin/announcements`

Post a title and plain-text notice with a start date and an optional end date. Pinned
notices come first. Each notice shows as **Scheduled**, **Showing** or **Ended**; open
**Edit** to change it or **Delete** to remove it. The home page shows the newest three.

#### 6.13 Audit log — `/admin/audit`

Every change (who, when, what, details), newest first, 50 per page. Filter by action or
record type; the address can be shared.

> Room bookings and announcements need database migration 003. Until it is applied those
> pages show a notice instead of the form.

### 7. Faculty Guide

Faculty routes are prefixed with `/faculty/`. All require faculty role authentication.

#### 7.1 Faculty Navigation Sidebar

The faculty sidebar (same `PortalSidebar` in `components/Sidebar.tsx`) contains:

| Link | Label |
|------|-------|
| `/faculty/dashboard` | Mission Log |
| `/faculty/schedule` | Schedule Matrix |

The sidebar header shows:
- Role: FACULTY
- Faculty member's full name
- Department code: BSIT
- Employee ID
- Email
- Semester (active)

#### 7.2 Faculty Public Roster — `/faculty`

**Verified UI** (from `app/faculty/page.tsx`):

This is a **public page** (listed in middleware PUBLIC routes) that displays a faculty directory. Each faculty member's card shows:
- Full name
- Employee ID and department code
- Subjects taught (comma-separated)
- Data environment status badge (PRODUCTION = green, VERIFIED = teal, DEMO = amber)

No login required.

#### 7.3 Faculty Dashboard — `/faculty/dashboard`

**Verified UI** (from `app/faculty/dashboard/page.tsx`):

Wrapped in `PortalLayout` with role `faculty`.

**Telemetry Bar:**
- Academic Term: Active semester name
- Active Week: "Week N"
- System Health: "SYSTEM NOMINAL" (always healthy for faculty view)
- Conflict Alerts: 0 (always — faculty view doesn't detect conflicts)

**Teaching Telemetry cards (4 MetricCards):**
1. Assigned Subjects — unique subject count
2. Active Sections — unique section count
3. Weekly Classes — total schedule entries
4. Upcoming Today — classes on the current day (max 5)

**Navigation Commands (QuickLink buttons):**
1. **Schedule Matrix** — Grid and list views with print export
2. **Class Roster** — List view with section details

**Upcoming Operations** (if classes on today):
List of today's classes showing subject_code — section_code and day/time.

#### 7.4 Faculty Schedule — `/faculty/schedule`

**Verified UI** (from `app/faculty/schedule/page.tsx`):

Wrapped in `PortalLayout` with role `faculty`.

**Page header:**
- Title: "Teaching Schedule"
- Subtitle: "Your approved and published classes this semester."
- Semester displays in the sidebar details

**Controls (top-right):**
1. **ViewToggle** — Two buttons: Grid | List
2. **Print / PDF** button — Triggers `window.print()`

**Print header** renders on print: "Faculty Teaching Schedule" with semester and instructor name.

**Grid view** (`ScheduleGrid` component):
- Table with time slots on the left and days (Mon–Fri) as columns
- Each cell shows subject badge, subject name, room code, faculty name
- Course badges are color-coded:
  - **SE** (Software Engineering) — blue badge
  - **NET** (Networking) — purple badge
  - **SYS** (Systems Administration) — orange badge
  - **GEN** (General Education) — green badge

**List view** (`ScheduleList` component):
- Sorted by day then start time
- Each entry shows: subject badge, subject name, day/time, room code/name
- Faculty name shown in green when `showFaculty` is enabled

---

#### 7.5 My availability — `/faculty/availability`

Tap a period to switch it between **Available** and **Unavailable**; each change is
saved at once. Periods you already teach are labelled. The schedule board warns the
administrator before placing a class in an unavailable period.

#### 7.6 Dashboard teaching load

The faculty dashboard shows classes and hours per week, subjects and sections, hours by
day, and today's classes with the current one highlighted. Approved classes that are not
yet published are counted and flagged.

### 8. Student Guide (public site, no account)

Students do **not** have accounts. Everything a student needs is on the public site,
reachable from the landing page and from the menu in the header of every public page.
Only classes that the department has **published** (and whose data is marked VERIFIED
or PRODUCTION) appear.

#### 8.1 Find your class schedule — `/schedules`

1. Open the site and tap your section under **Choose your section** (or open
   **Schedules** in the menu).
2. Sections are grouped by year level. Each tile shows how many class meetings the
   section has per week.
3. Your weekly timetable appears: a grid on computers, one list per day on phones.
   The current class period is highlighted.
4. Below it, the **Class list** shows subject, instructor, day, time and room.
5. Click **Print timetable**, or copy the address (e.g. `/schedules?section=BSIT-2A`)
   to save or share it.

To see an instructor's timetable instead, choose them under **Or an instructor** and
click **Show timetable** (`/schedules?faculty={id}`). Room and instructor names in a timetable
are links.

If nothing is published yet, the page says so. Past years are under
**Past academic years** (`/schedules/archive`).

#### 8.2 Room availability — `/rooms`

- Each room card shows **Free now** or **In use** on the campus clock (Philippine
  time), with the current or next class.
- **Find a free room**: choose a **Date** and **Period**, then **Search**. Rooms free
  then get a green border and a **Free then** label.
- Click a room to see its **Weekly classes** and **Upcoming bookings** (exams and
  events).

Availability reflects the published class schedule only; a room may still be booked for
an exam or event.

#### 8.3 Today and announcements

- **`/today`**: every class meeting today, grouped by period, with the current period
  highlighted and finished ones dimmed; today's room bookings below.
- **`/announcements`**: current notices from the department (also the newest three on the
  home page).

#### 8.4 Other public pages

| Page | What it shows |
|---|---|
| `/faculty` | Instructors, their subjects, and a link to each teaching schedule |
| `/courses` | Subjects in the BSIT curriculum, with a search box |
| `/sections` | Sections with published classes this semester |
| `/departments` | Academic departments |
| `/programs` | Programs offered under the Institute of Computing Studies |
| `/academic-calendar` | Academic years and the current term |
| `/contact` | TRAC office contacts |
| `/about`, `/about/evidence` | About the system, and the sources behind its institutional facts |

If a student opens the old `/student/...` links, they are redirected to `/schedules`.
Signing in with an old student account shows a message pointing to the public pages.

### 9. Schedule Management

#### 9.1 Public Schedules — `/schedules`

**Verified UI** (from `app/schedules/page.tsx`). Public; see 8.1 for how students use it.

**Page structure:**
- Teal title band: **Class schedules**, the current term, "The published timetable for
  every section. No account needed."
- **Find a schedule** card: **Choose your section** tiles, then **Or an instructor**
  (dropdown) and **Show timetable**.
- After choosing: the weekly timetable, **Print timetable**, and the **Class list**
  table (Subject, Part, Instructor or Section, Day, Time, Room).
- Footnote linking to the academic calendar and **past academic years**.

**Empty state:** "This semester's timetable has not been published yet." with a link to
contact the department. An unknown section or instructor shows "That section or
instructor has no published classes this semester."

#### 9.2 Past academic years — `/schedules/archive` and `/schedules/[term]`

**Verified UI** (from `app/schedules/archive/page.tsx`, `app/schedules/[term]/page.tsx`):

- `/schedules/archive`: title band **Schedules by academic year** with a back link to
  **Class schedules**; one card per academic year ("A.Y. 2025-2026"), the current one
  marked **Current**.
- `/schedules/[term]` (`[term]` is the academic year ID): title band **A.Y. {label}**
  with the semester names and a back link **All academic years**; a table of published
  classes (Section, Day, Time, Subject, Faculty, Room).

**Empty state:** "No classes have been published for this academic year. Schedules
appear here after the department approves and publishes them."

#### 9.3 Schedules in the Admin Context

Admin schedules are managed through:
1. **Schedule Board** (`/admin/schedule-board`) — Create drafts, drag-and-drop edit, delete
2. **Schedule Management** (`/admin/schedules`) — View all schedules by status (not in sidebar; linked from Conflicts page)
3. **Conflicts** (`/admin/conflicts`) — Detect and review conflicts (not in sidebar; linked from Schedules page)

**Schedule status workflow:** DRAFT → PENDING REVIEW → APPROVED → PUBLISHED

Only PUBLISHED schedules appear on the public `/schedules/[term]` pages. Schedules with blocking conflicts cannot transition to PUBLISHED (spec §34).

---

### 10. Rooms — `/rooms`

**Verified UI** (from `app/rooms/page.tsx`). Public; see 8.2 for how students use it.

- Title band **Rooms** with the campus time, plus "Classes are not in session." outside
  class hours.
- **Find a free room** card: **Date**, **Period**, **Search**. The result reads
  "N of M rooms are free on …".
- One card per room: code, name, building and seats; a **Free now** (green) or
  **In use** (red) label; and the current class, booking or next class.
- Single room (`/rooms?room=IT-101`): title band with the room code, back link
  **All rooms**, then **Weekly classes** and **Upcoming bookings**.

**Empty state:** "No rooms have been added yet."

---

### 11. Programs — `/programs`

**Verified UI** (from `app/programs/page.tsx`). Public.

- Title band **Programs**: "Programs offered under the Institute of Computing Studies.
  Sample data is tagged DEMO."
- One card per program: code badge (e.g. "BSIT"), name, department, and section and
  subject counts.

**Empty state:** "No programs defined."

---

### 12. Academic Calendar — `/academic-calendar`

**Verified UI** (from `app/academic-calendar/page.tsx`). Public.

- Title band **Academic calendar**: "Academic years and semesters. Only one semester is
  current at a time."
- One card per academic year: "Academic Year {label}", the date range when set, and a
  **Current** (green) or **Inactive** label.

**Empty state:** "No academic years defined."

**Not available:** semester detail views or a month-view calendar.

---

### 13. Public Information Pages

#### 13.1 About — `/about`

**Verified UI** (from `app/about/page.tsx`):

**Public page.**

Content sections:
1. **Institution** — Legal name, canonical location, establishment year, legal foundation
2. **Mission** — Mission statement (from DB)
3. **Vision** — Vision statement (from DB)
4. **Mandate** — Four-fold thrust (from DB)
5. **Programs** — Currently offered programs (BSIT, BSIS)
6. **System status** — Disclaimer about non-adoption

Title band: **About this system**. At the bottom, the **See the sources for these facts** button links to `/about/evidence`.

#### 13.2 About Evidence — `/about/evidence`

**Verified UI** (from `app/about/evidence/page.tsx` — imported but file exists):

This is the **public** evidence page (title band **Source of truth**, back link **About this system**). It shows institutional facts with their verification status, sources, and review dates. Status categories: VERIFIED, OFFICIAL, GOVERNMENT, CORROBORATED, PENDING VERIFICATION, UNVERIFIED.

#### 13.3 Contact — `/contact`

**Verified UI** (from `app/contact/page.tsx`):

**Public page.** Title band **Contact** with the college name and address, then one
card per contact from the database (two columns on wider screens).

Each contact card shows:
- Office name (teal)
- Contact value (email as `mailto:` link, phone as `tel:` link, otherwise plain text)
- Data environment status (PRODUCTION, VERIFIED, or PENDING/DEMO)
- Verification date (if applicable)

Source attribution at bottom: "Source: TRAC official website (SRC-TRAC-WEB, accessed 2026-08-31)."

Also includes a **System developers** section linking to `/developers`.

#### 13.4 Developers — `/developers`

**Verified UI** (from `app/developers/page.tsx`):

**Public page.** Shows developer attribution:
- Title band: **Developers** (with TRAC BSIT CSMS, the college and the program)
- **Development team** section — Ordered list of the 5 BSIT student developers
- **About developer attribution** section — Explains that developer names are system credits only; institutional contacts are preferred via `/contact`
- Footer copyright

#### 13.5 User Guidelines — `/user-guidelines`

**Verified UI** (from `app/user-guidelines/page.tsx`, live-verified at the URL above):

**Public page.** Title band **User guidelines**, then:
- Access Guidelines — role-based login instructions (admin, faculty, student)
- Browser & Device Requirements — desktop browsers, JavaScript, cookies
- Data Integrity & Conflict Resolution — conflict handling steps
- System Status — development disclaimer

#### 13.6 Faculty Roster — `/faculty`

**Verified UI** (from `app/faculty/page.tsx`):

**Public page.** Title band **Faculty**, then one card per instructor: name, department, subjects handled and a link to their teaching schedule ("Teaching schedule, N classes a week"), or "No published classes this semester."

---

### 14. Navigation Reference

Complete list of all user-facing routes:

| Route | Access | Page Name |
|-------|--------|-----------|
| `/` | Public | Home (Find your class) |
| `/login` | Public | Login |
| `/about` | Public | About |
| `/about/evidence` | Public | Source of truth |
| `/contact` | Public | Contact |
| `/developers` | Public | Developers |
| `/user-guidelines` | Public | User guidelines |
| `/user-guide` | Public | User guide (this document) |
| `/faculty` | Public | Faculty |
| `/programs` | Public | Programs |
| `/academic-calendar` | Public | Academic calendar |
| `/today` | Public | Today's classes |
| `/announcements` | Public | Announcements |
| `/courses` | Public | Courses offered |
| `/sections` | Public | Class sections scheduled |
| `/departments` | Public | Academic departments |
| `/schedules/archive` | Public | Schedules by academic year |
| `/schedules/{term}` | Public | One academic year's published classes |
| `/admin/dashboard` | Admin | Mission Control |
| `/admin/master-list` | Admin | Master List |
| `/admin/faculty-availability` | Admin | Faculty Availability |
| `/admin/schedule-board` | Admin | Schedule Board |
| `/admin/schedules` | Admin | Schedule Management |
| `/admin/conflicts` | Admin | Conflict Detection |
| `/admin/evidence` | Admin | Evidence Dashboard |
| `/admin/settings` | Admin | System Settings |
| `/faculty/dashboard` | Faculty | Faculty Dashboard |
| `/faculty/schedule` | Faculty | Teaching Schedule |
| `/schedules` | Public | Class schedule finder (by section or instructor) |
| `/rooms` | Public | Room availability |

---

### 15. Button and Control Reference

| Button / Control | Location | User Role | What It Does | Result |
|------------------|----------|-----------|-------------|--------|
| Sign-in | Header, every public page | Public | Links to `/login` | Opens login page |
| Section tile (48px tall) | Home and `/schedules` | Public | Links to `/schedules?section=…` | Shows that section's timetable |
| Show timetable | `/schedules` | Public | Submits the instructor choice | Shows that instructor's timetable |
| At a glance tile | Home | Public | Links to `/today`, `/rooms` or `/schedules` | Opens that page |
| Search | `/rooms` | Public | Submits date and period | Marks rooms free then |
| Print timetable | `/schedules` | Public | Opens the browser print dialog | Prints the timetable |
| Sign In | Login form | All roles | Submits POST to `/api/auth/login` | Role-based redirect to dashboard |
| Back link (e.g. All rooms) | Title band on sub-pages | Public | Links to the parent page | Returns to the list |
| Back to home | Login page | All roles | Links to `/` | Returns to landing page |
| Add Schedule Manually | Schedule Board | Admin | Opens `ManualScheduleForm` | Displays form fields below button |
| Create Schedule | Manual Schedule Form | Admin | POSTs to `/api/admin` | "Schedule created", board refreshes |
| Close | Manual Schedule Form | Admin | Collapses the form | Form disappears |
| Filter section: (dropdown) | Schedule Board | Admin | Filters board by section | Shows only schedules for selected section |
| {Section code} button | Schedule Board | Admin | Auto-generates schedules for that section | "Generated N schedules." message |
| (Drag schedule block) | Schedule Board grid | Admin | Drags to another time slot | "Schedule updated successfully" or error |
| Delete (trash icon) | Schedule Board grid | Admin | Shows confirm dialog, then deletes | "Schedule removed" or error |
| (Time slot button) | Faculty Availability | Admin | Toggles availability status | "Availability updated" message |
| Back up database | Master List | Admin | POSTs `{ action: "backup" }` | "Backup created: {path}" message |
| Faculty tab / Students tab / Subjects tab / Sections tab / Rooms tab | Master List | Admin | Switches data table view | Shows corresponding table + create form |
| Grid | Schedule pages | Faculty | Sets view to grid | Renders ScheduleGrid component |
| List | Schedule pages | Faculty | Sets view to list | Renders ScheduleList component |
| Print / PDF | Schedule pages | Faculty, public | Calls `window.print()` | Browser print dialog |
| Section chip | `/schedules` | Public | Opens that section's timetable | Weekly grid + class list |
| Find a free room → Search | `/rooms` | Public | Lists rooms free in the chosen period | Free rooms highlighted |
| Logout | Sidebar (all portals) | All roles | POSTs to `/api/auth/logout` | Cookie cleared, redirect to `/` |

---

### 16. Form Field Reference

#### 16.1 Login Form

| Page | Field | Type | Required | Meaning |
|------|-------|------|----------|---------|
| Login | Username | Text input | Yes | Your assigned username (employee ID or student ID) |
| Login | Password | Password | Yes | Your account password |

**Validation (verified code):** Both fields must be non-empty; submitted via `zod` schema with `min(1)` constraint. Rate-limited to 5 attempts per 15 minutes per IP.

#### 16.2 Manual Schedule Entry

| Page | Field | Type | Required | Meaning |
|------|-------|------|----------|---------|
| Schedule Board (ManualScheduleForm) | Section | Select dropdown | Yes | Academic section the schedule belongs to |
| Schedule Board (ManualScheduleForm) | Subject | Select dropdown | Yes | Course/subject assigned to this schedule |
| Schedule Board (ManualScheduleForm) | Faculty | Select dropdown | Yes | Instructor/faculty member assigned |
| Schedule Board (ManualScheduleForm) | Room | Select dropdown | Yes | Physical room or lab assigned |
| Schedule Board (ManualScheduleForm) | Time Slot | Select dropdown | Yes | Day + start/end time window |
| Schedule Board (ManualScheduleForm) | Semester | Hidden (from active semester) | Yes (auto) | Inferred from active semester — not user-editable |

#### 16.3 Section Search (Student)

| Page | Field | Type | Required | Meaning |
|------|-------|------|----------|---------|
| Student Schedule | Section code | Text input (datalist) | Yes | Enter or select a section code (e.g., "BSIT-2A") to look up its schedule |

---

### 17. Role and Permission Matrix

| Capability | Administrator | Faculty | Student / Public (no account) |
|-----------|--------------:|--------:|--------:|
| View public pages | ✓ | ✓ | ✓ |
| Login | ✓ | ✓ | — |
| View admin dashboard (Mission Control) | ✓ | — | — |
| Manage master data (faculty, student records, subjects, sections, rooms) | ✓ | — | — |
| Set faculty availability constraints | ✓ | — | — |
| View/edit schedule board | ✓ | — | — |
| Auto-generate schedules | ✓ | — | — |
| View conflict detection report | ✓ | — | — |
| View schedule management table | ✓ | — | — |
| Access evidence dashboard | ✓ | — | — |
| Access system settings | ✓ | — | — |
| Create database backups | ✓ | — | — |
| View faculty dashboard (Mission Log) | — | ✓ | — |
| View teaching schedule (grid/list) | — | ✓ | — |
| Print teaching schedule | — | ✓ | — |
| View any section or instructor timetable | ✓ | ✓ | ✓ |
| View faculty roster | — | — | ✓ |
| View programs list | — | — | ✓ |
| View rooms list | — | — | ✓ |
| View academic calendar | — | — | ✓ |
| View public schedules (published only) | — | — | ✓ |


---

### 18. Common Workflows

#### Workflow A — Access the system

1. Open `https://class-schedule-management-system-for-1myk.onrender.com` in a web browser.
2. Click the **Sign-in** button at the top right of the header.
3. Enter your username and password on the login page.
4. Click **Sign In**.
5. The system authenticates your credentials and redirects you to:
   - Admin: `/admin/dashboard` (Mission Control)
   - Faculty: `/faculty/dashboard` (Mission Log)

#### Workflow B — Student views a schedule

1. Open the homepage (no sign-in).
2. Tap your section under **Choose your section**.
3. The weekly timetable and class list appear.
4. Click **Print timetable**, or bookmark the page address.

#### Workflow C — Faculty views their schedule

1. Navigate to `.../login` from the homepage.
2. Enter faculty credentials, click **Sign In**.
3. Arrive at the Faculty Dashboard (Mission Log).
4. Click **Schedule Matrix** in the Navigation Commands.
5. The grid view of your assigned teaching schedule appears.
6. Use the **Grid**/**List** toggle to switch views.
7. Click **Print / PDF** to export.

#### Workflow D — Administrator creates a schedule

1. Log in as admin → arrive at `/admin/dashboard`.
2. Click **Schedule Board** in the Operational Commands.
3. Click **Add Schedule Manually**.
4. Fill in: Section, Subject, Faculty, Room, Time Slot.
5. Click **Create Schedule**.
6. The board refreshes and shows the new schedule entry.
7. If conflicts exist, check `/admin/conflicts` for details.

#### Workflow E — Administrator auto-generates schedules

1. Log in as admin → arrive at `/admin/dashboard`.
2. Click **Schedule Board** in the Operational Commands.
3. Find the **Auto-generate** button group below the filter.
4. Click the button for the section you want to auto-generate (e.g., "BSIT-2A").
5. A message appears: "Generated N schedules." (where N is the count).
6. Review the generated schedules on the board.

#### Workflow F — Administrator manages faculty availability

1. Log in as admin → arrive at `/admin/dashboard`.
2. Click **Faculty Load Matrix** in the Operational Commands.
3. Select a faculty member from the dropdown.
4. View the time-slot grid for that faculty member.
5. Click any time-slot button to toggle between "Available" (green) and "Unavailable" (red).
6. The status message "Availability updated" appears at the top.

#### Workflow G — Administrator manages master data

1. Log in as admin → arrive at `/admin/dashboard`.
2. Click **Master List** in the Operational Commands or sidebar.
3. Click the tab for the entity you want to manage (Faculty, Students, Subjects, Sections, Rooms).
4. View existing records in the table below.
5. Click **Back up database** to create a backup before making changes.

#### Workflow H — User logs out

1. In any portal (admin/faculty/student), locate the sidebar header.
2. Scroll to the bottom of the sidebar.
3. Click the **Logout** button (red text with a logout SVG icon).
4. The session cookie is cleared.
5. You are redirected to the homepage (`/`).

#### Workflow I — User checks the academic calendar

1. On any public page, click **Calendar** in the header menu, or **Academic calendar**
   in the footer's Students column.
2. The current academic year is marked **Current**.

---

### 19. Notifications, Validation, and Errors

#### 19.1 Success Notifications (Verified UI)

Success messages appear in blue or green alert boxes at the top of the page:
- `"Schedule created"` (blue) — after creating a schedule in the Schedule Board
- `"Schedule updated successfully"` (green) — after dragging a schedule block
- `"Schedule removed"` (green) — after deleting a schedule block
- `"Availability updated"` (blue) — after toggling faculty availability
- `"Generated N schedules."` (blue) — after auto-generating schedules
- `"Record created successfully"` (green) — after creating master data
- `"Backup created: {path}"` (green) — after database backup

#### 19.2 Error Notifications (Verified UI)

Error messages appear in red alert boxes:
- On login failure: `"Invalid credentials"` (HTTP 401) or `"An error occurred. Please try again."` (network error)
- Rate limited: `"Too many login attempts. Please try again later."` (HTTP 429)
- On schedule creation failure: The error message from the API response
- On schedule move/delete failure: `"Move failed"` or `"Delete failed"` or the API error message

#### 19.3 Validation (Verified Code Behavior)

- **Login form:** Username and password must be non-empty (zod `min(1)`)
- **Manual Schedule Form:** All five dropdowns (Section, Subject, Faculty, Room, Time Slot) are `required`
- **Master List forms:** Fields validated per entity type (employee_id, first_name, last_name, email format, etc.)
- **API rate limiting:** 5 login attempts per 15 minutes per IP address

#### 19.4 Loading States

- Login button shows `"Signing in..."` during submission
- Schedule creation button shows `"Saving..."` during submission
- Master List form submission blocks the form during processing

---

### 20. Empty States

| Page | Empty State Message |
|------|--------------------|
| Master List (any tab) | "No records yet. Use the form above to add one." |
| Master List (table) | "{N} record(s)" shows even when N=0 |
| Schedule Board (no schedules) | The board shows empty dashed-border slots for each time slot |
| Faculty Availability (no slots) | Grid of buttons still loads (based on time slots from DB) |
| Schedule Management (admin) | "No schedules yet. Use the Schedule Board to create draft schedules." |
| Home (`/`) | Section card: "This semester's timetable has not been published yet."; Right now: "No classes in session." |
| Public Schedules (`/schedules`) | Amber box: "This semester's timetable has not been published yet." |
| Public Term Schedules (`/schedules/{term}`) | Amber box: "No classes have been published for this academic year..." |
| Today (`/today`) | "No published classes meet today." with a link to the weekly schedules |
| Announcements | "There are no announcements right now." |
| Courses / Sections / Departments | A card with the empty message, or "No match for …" after a search |
| Student Schedule (no classes) | Grid shows time-slot table with empty cells; List shows "No classes scheduled." card in gray |
| Schedule List (filtered, no results) | "No classes scheduled." card centered with gray text |

---

### 21. Responsive/Mobile Usage

**Verified UI** (from `app/page.tsx`, `components/PortalLayout.tsx`):

#### 21.1 Mobile Header Behavior
- On phones the header shows the brand and **Sign-in** on the first row, and the menu
  (**Schedules**, **Today**, **Rooms**, **Faculty**, **Courses**, **Calendar**,
  **Contact**) on a second row that scrolls sideways.
- On wider screens (`md` and up) the menu sits on one row between the brand and
  **Sign-in**.
- On the homepage, the section picker, the Right now panel and the three At a glance
  tiles stack in one column on phones.

#### 21.2 Mobile Sidebar Behavior
- The sidebar in portal pages has a toggle button (chevron icons) visible on `lg:hidden`.
- Desktop: Sidebar is always expanded (72px margin).
- Collapsed mode: Sidebar shrinks to icon-only width (5rem margin).
- The toggle button is always visible for collapsing/expanding.

#### 21.3 Mobile Schedule Viewing
- Schedule Grid and List components use `overflow-x-auto` for horizontal scrolling on small screens.
- The grid table has `min-w-[900px]` to accommodate all columns.
- Faculty/Student schedule pages show the same grid/list toggle on all screen sizes.

**Not verified:**
- Whether the mobile experience is fully optimized or whether there are intentional mobile-only layouts.

---

### 22. Accessibility

**Verified UI features** (from source code analysis):

| Feature | Evidence |
|---------|----------|
| Semantic HTML | `<nav>`, `<main>`, `<header>`, `<footer>`, `<section>`, `<article>`, `<aside>`, `<table>`, `<form>` used throughout |
| Labelled regions | Public pages label their sections and navigation (`aria-label="Main"`, `aria-labelledby` on the homepage's Right now, Announcements and At a glance areas); the current menu item has `aria-current="page"` |
| aria-label on buttons | Collapsed sidebar toggle: `aria-label="Expand sidebar"` / `aria-label="Collapse sidebar"` |
| aria-label on inputs | None found in visible form inputs |
| Focus states | Every focusable element gets a 2px teal outline on keyboard focus (`:focus-visible` in `app/globals.css`); links on the dark teal footer and title bands use a white outline |
| Alt text | The homepage hero photo is decorative (`alt=""`) because the heading carries the meaning |
| Table headers | All tables use `<th>` headers with `border-b` styling |
| Color contrast | Light theme tokens in `tailwind.config.ts`: lagoon teal 6.1:1 and ink 14:1 on white; white text on the dark teal bands is above 7:1. Sand is used only as a background, never for text on white |
| Print styles | `print:hidden` hides the header, footer and controls; title bands print as dark text on white; `PrintHeader` adds print-only headers on faculty pages |

**Not verified:** WCAG 2.1 compliance, screen reader testing, keyboard-only navigation testing.

---

### 23. Security and Account Safety

**Verified code behavior:**

| Security Feature | Source | Details |
|-----------------|--------|---------|
| Session cookie | `lib/modules/mod-01-auth/session.ts` | Cookie name: `csms_session`, HTTP-only, SameSite=Lax, 8-hour max-age, Secure in production |
| Password hashing | `lib/modules/mod-01-auth/service.ts` | bcrypt with 10 salt rounds (`bcryptjs.hashSync`) |
| Rate limiting | `app/api/auth/login/route.ts` | 5 login attempts per 15 minutes per IP address; in-memory store |
| Role authorization | `lib/modules/mod-01-auth/service.ts` | Admin pages require `session.role === 'admin'`; faculty require `'faculty'`; student requires `'student'` |
| Route protection | `proxy.ts` | Redirects to `/login` if no session cookie on `/admin/*` and `/faculty/*` subpages |
| Session signing | `lib/modules/mod-01-auth/session.ts` | HMAC-SHA256 signed payload (requires `SESSION_SECRET` in production) |
| API authorization | `app/api/admin/route.ts`, `app/api/faculty/route.ts` | All portal API routes call `getSession()` + `authorize()` — returns 401 if unauthenticated/unauthorized |
| Rate limit headers | `app/api/auth/login/route.ts` | Returns `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset` headers |

**Not exposed to users:** No passwords, tokens, or API keys are visible in the UI. No secrets from `.env` files are exposed.

---

### 24. Troubleshooting

| Problem | Possible Cause | Recommended Action |
|---------|----------------|-------------------|
| Cannot log in | Invalid credentials | Verify username and password; contact administrator to confirm account exists |
| "Too many login attempts" | Rate limit exceeded (5 attempts/15 min) | Wait 15 minutes and retry, or contact an administrator |
| "An error occurred" on login | Network or server error | Refresh the page and retry |
| Page redirects to login | Session expired or no valid session | Log in again |
| Schedule Board shows no data | No schedules created for active semester | Click "Add Schedule Manually" or auto-generate for a section |
| "No ACTIVE semester" | No semester marked active in database | Contact administrator to activate a semester/semester |
| Master List shows "No records" | Tables are empty | Use the form to add records, or seed the database |
| Faculty Availability grid empty | No time slots in database | Contact administrator to configure time slots |
| Schedule not visible on public pages | Schedule is DRAFT or not PUBLISHED | Only PUBLISHED schedules with no blocking conflicts appear on `/schedules/{term}` |
| Search other sections returns nothing | Section code not found | Verify the section code format (e.g., "BSIT-2A") |
| Print layout looks wrong | CSS print media not loaded | Use the Print / PDF button; check browser print settings |

---

### 25. Glossary

| Term | Definition |
|------|-----------|
| Academic Year | A 12-month scheduling period (e.g., "2024-2025"), displayed on the Academic Calendar page |
| Section | A group of students taking the same subjects (e.g., "BSIT-2A"); displayed in the Master List |
| Semester | Part of an academic year (e.g., "First Semester"); only one semester is active at a time |
| Subject | An academic course with a code (e.g., "IT 201") and credit hours; listed in the Master List |
| Faculty | An instructor/teacher with an employee ID; listed in the Master List and assigned to schedules |
| Student | A BSIT student enrolled in a section; sees their personal schedule after login |
| Room | A physical space (classroom/lab) with a code, name, and capacity; assigned to schedules |
| Building | A structure containing rooms; rooms are grouped under buildings |
| Schedule | A time-slot assignment linking a section, subject, faculty, room, and time slot |
| Time Slot | A day + start/end time window (e.g., Monday 08:30–09:30) |
| Conflict | A scheduling clash (same faculty, room, or section at the same time) — detected automatically |
| Blocking Conflict | A conflict that prevents a schedule from being published (spec §34) |
| DRAFT | Initial status of a newly created schedule |
| PUBLISHED | Final status for schedules publicly displayed on `/schedules/{term}` |
| DEMO | Sample/seed data not authorized for production display (spec §63) |
| VERIFIED | Data confirmed against an authoritative source |
| PRODUCTION | Live institutional data (not sample/seed) |
| Mission Control | Admin dashboard name |
| Mission Log | Faculty and Student dashboard name |
| Telemetry Bar | Top status bar showing term, week, health, and conflict count |
| Data Environment | A badge on records indicating whether they are PRODUCTION, VERIFIED, or DEMO |

---

### 26. Quick Reference

#### Administrator
1. Navigate to `.../login`
2. Enter admin credentials, click **Sign In**
3. Arrive at **Mission Control** (`/admin/dashboard`)
4. Use **Operational Commands** to access Master List, Schedule Board, Faculty Availability, or Audit Logs
5. Manage data, create/edit/delete schedules, set availability, detect conflicts
6. Click **Logout** in the sidebar when finished

#### Faculty
1. Navigate to `.../login`
2. Enter faculty credentials, click **Sign In**
3. Arrive at **Mission Log** (`/faculty/dashboard`)
4. Click **Schedule Matrix** to view teaching schedule
5. Use **Grid/List** toggle and **Print / PDF** as needed
6. Click **Logout** when finished

#### Student (no account)
1. Open the homepage
2. Tap your section under **Choose your section**; the timetable and class list appear
3. Use **Print timetable** or bookmark the address
4. Use **Rooms** to see which rooms are free now or in a chosen period

---

### 27. Verified Limitations / Unverified Features

| Feature | Status | Notes |
|--------|--------|-------|
| Schedule creation (admin) | Verified UI | Via ManualScheduleForm on Schedule Board |
| Schedule editing (admin) | Verified UI | Drag-and-drop on Schedule Board |
| Schedule deletion (admin) | Verified UI | Trash2 icon on Schedule Board (with confirm) |
| Schedule auto-generation (admin) | Verified UI | Per-section buttons on Schedule Board |
| Schedule status change (admin) | Not verified | Status workflow (DRAFT→PUBLISHED) described in code but no UI control found for transitioning status |
| Conflict resolution (admin) | Not verified | Conflicts are displayed but no UI exists to resolve them directly |
| Master data editing (admin) | Verified UI | Create forms exist in Master List tabs |
| Master data editing (admin) | Not verified | No inline edit or delete controls visible for existing records |
| Faculty editing (admin via Master List) | Not verified | Creation form exists; edit/delete controls not found |
| Student schedule sharing (student) | Verified UI | Section search feature |
| Email notifications | Not verified | No email UI or notification center found |
| Real-time updates | Not verified | Data loaded via initial fetch + manual refresh; no WebSocket or polling observed |
| Mobile app | Not verified | No PWA manifest or mobile-specific routes found |
| CSV export | Not verified | No export controls found in any page |
| Dark mode toggle | Not available | The app uses one light theme; there is no dark mode |
| Profile editing | Not verified | No user profile edit pages found for any role |

---

### 28. Evidence Appendix

```text
Feature: Landing page with header, photo hero, section picker, Right now panel, at-a-glance tiles, announcements
Frontend route: /
Source file: app/page.tsx
Evidence type: Verified UI

Feature: Login with username/password, rate limiting
Frontend route: /login
Source file: app/login/page.tsx, components/LoginForm.tsx
API: app/api/auth/login/route.ts
Evidence type: Verified UI + Verified code behavior

Feature: Admin dashboard with telemetry, metric cards, quick links
Frontend route: /admin/dashboard
Source file: app/admin/dashboard/page.tsx
Components: components/PortalLayout.tsx, components/DashboardComponents.tsx
Evidence type: Verified UI

Feature: Master List with tabs for faculty/students/subjects/sections/rooms
Frontend route: /admin/master-list
Source file: app/admin/master-list/page.tsx
Form: components/MasterListForm.tsx
Evidence type: Verified UI

Feature: Faculty availability toggle grid
Frontend route: /admin/faculty-availability
Source file: app/admin/faculty-availability/page.tsx
Evidence type: Verified UI

Feature: Schedule Board with drag-and-drop and manual entry
Frontend route: /admin/schedule-board
Source file: app/admin/schedule-board/page.tsx
Board: components/ScheduleBoard.tsx, components/ManualScheduleForm.tsx
Evidence type: Verified UI

Feature: Admin conflict detection report
Frontend route: /admin/conflicts
Source file: app/admin/conflicts/page.tsx
Evidence type: Verified UI

Feature: Admin schedule management table with status cards
Frontend route: /admin/schedules
Source file: app/admin/schedules/page.tsx
Evidence type: Verified UI

Feature: Evidence dashboard with source-of-truth facts
Frontend route: /admin/evidence
Source file: app/admin/evidence/page.tsx
Evidence type: Verified UI

Feature: System settings table
Frontend route: /admin/settings
Source file: app/admin/settings/page.tsx
Evidence type: Verified UI

Feature: Faculty public roster
Frontend route: /faculty
Source file: app/faculty/page.tsx
Evidence type: Verified UI

Feature: Faculty dashboard (Mission Log)
Frontend route: /faculty/dashboard
Source file: app/faculty/dashboard/page.tsx
Evidence type: Verified UI

Feature: Faculty teaching schedule (grid/list, print)
Frontend route: /faculty/schedule
Source file: app/faculty/schedule/page.tsx
Components: components/ScheduleGrid.tsx, components/ScheduleList.tsx
Evidence type: Verified UI

Feature: Public class schedule finder (by section or instructor), print
Frontend route: /schedules
Source file: app/schedules/page.tsx
Components: components/public/WeeklyTimetable.tsx
Evidence type: Verified UI

Feature: Public schedules by academic year
Frontend route: /schedules/archive
Source file: app/schedules/archive/page.tsx
Evidence type: Verified UI

Feature: Public term-specific published schedules table
Frontend route: /schedules/[term]
Source file: app/schedules/[term]/page.tsx
Evidence type: Verified UI + Verified code behavior

Feature: Room availability (free now, find a free room, weekly room schedule)
Frontend route: /rooms
Source file: app/rooms/page.tsx
Evidence type: Verified UI

Feature: Programs listing
Frontend route: /programs
Source file: app/programs/page.tsx
Evidence type: Verified UI

Feature: Academic calendar listing
Frontend route: /academic-calendar
Source file: app/academic-calendar/page.tsx
Evidence type: Verified UI

Feature: About page with institutional facts
Frontend route: /about
Source file: app/about/page.tsx
Evidence type: Verified UI

Feature: Contact page with institutional contacts
Frontend route: /contact
Source file: app/contact/page.tsx
Evidence type: Verified UI

Feature: Developers page with attribution
Frontend route: /developers
Source file: app/developers/page.tsx
Evidence type: Verified UI

Feature: User guidelines page
Frontend route: /user-guidelines
Source file: app/user-guidelines/page.tsx
Evidence type: Verified UI

Feature: Role-based authentication with session cookies
Frontend route: /login
Source file: lib/modules/mod-01-auth/session.ts, lib/modules/mod-01-auth/service.ts
Evidence type: Verified code behavior

Feature: Middleware route protection
Frontend route: (all routes)
Source file: middleware.ts
Evidence type: Verified code behavior

Feature: Course badge categorization (SE/NET/SYS/GEN)
Components: components/CourseBadge.tsx
Evidence type: Verified UI

Feature: Course badge color classes
CSS: app/globals.css (course-badge-* classes)
Evidence type: Verified code behavior

Feature: Sidebar with collapsed/expanded toggle, persistence
Components: components/PortalLayout.tsx
Evidence type: Verified UI

Feature: Telemetry/status bar on dashboards
Components: components/TelemetryBar.tsx
Evidence type: Verified UI

Feature: Schedule view toggle (Grid/List)
Components: components/PortalLayout.tsx (ViewToggle)
Evidence type: Verified UI

Feature: Schedule data fetching via API
API: lib/api/client.ts (scheduleApi, facultyApi, studentApi)
Evidence type: Verified code behavior
```

---

### 29. Final Verification

All routes and features documented above were inspected from the repository at commit db7f803, with the exception of the newly-added `/user-guidelines` page (added after db7f803 at commit 5e5b29a) and its footer link, both of which were verified live at the production URL.

**Live verification:**
- `https://class-schedule-management-system-for-1myk.onrender.com/user-guidelines` — HTTP 200, title "User Guidelines — TRAC BSIT CSMS"
- `https://class-schedule-management-system-for-1myk.onrender.com/` — footer contains "User Guidelines" link
- Build (`npm run build`) succeeded with 29 routes including `/user-guidelines`
