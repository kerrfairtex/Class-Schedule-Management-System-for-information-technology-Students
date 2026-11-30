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
| Administrator | Full system access: builds and publishes schedules, manages terms, master data, room bookings, announcements and settings | `/admin/*` |
| Faculty | Views their teaching load and schedule, and marks the periods they cannot teach | `/faculty/*` |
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
- **Choose your section** card: one tile per section, grouped by year level ("1st year",
  "2nd year", …). Each tile shows the section code and how many classes it meets per
  week (e.g. "BSIT-2A, 12 classes"). Tapping a tile opens `/schedules?section=…`. A
  section with no published classes shows "No classes yet" and cannot be opened.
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

**Verified UI** (from `app/login/page.tsx`, `components/LoginForm.tsx`, `app/api/auth/login/route.ts`, `proxy.ts`):

Only administrators and faculty sign in. Students have no accounts.

#### 5.1 How to Reach the Sign-in Page

- The **Sign-in** button in the header of every public page
- **Sign-in** in the footer's About column
- Direct URL: `https://class-schedule-management-system-for-1myk.onrender.com/login`

There is one sign-in page for both roles; where you land depends on your account.

#### 5.2 Sign-in Form

The page is titled **Sign-in** ("Administrators and faculty, TRAC BSIT").

| Field | Placeholder | Required | Notes |
|-------|-------------|----------|-------|
| Username | Employee ID or username | Yes | |
| Password | Enter password | Yes | The eye button shows or hides the password |

Other controls:
- **Forgot password?** opens `/forgot-password` (see 5.6).
- **Sign In** submits the form. The button shows **Signing in...** and then **Signed in**.
- A box for students links to the public schedules and room availability.
- **Back to home** returns to `/`.

If you are already signed in, the page sends you straight to your dashboard.

#### 5.3 What Happens When You Sign In

1. The form posts `{ username, password }` to `/api/auth/login`.
2. The server checks the password (bcrypt) against the `users` table.
3. Failed attempts are limited to **5 per account** and **20 per IP address** in a
   15-minute window.

**On success:** a signed, HTTP-only `csms_session` cookie is set for **8 hours**, and you
are taken to your dashboard:

| Role | Lands on |
|------|----------|
| admin | `/admin/dashboard` |
| faculty | `/faculty/dashboard` |

If your account is marked **Must Change Password** (new accounts and reset passwords),
every portal page sends you to `/change-password` until you choose a new one.

**On failure,** a red message appears above the form:
- "Invalid credentials" (wrong username or password)
- "Too many failed login attempts. Please try again later." (limit reached)
- "Students do not need an account. Class schedules and room availability are public."
  with a link to the public pages (an old student login)

#### 5.4 Change Password — `/change-password`

Reached from **Change Password** in the portal menu, or automatically when a new
password is required ("You must change your password before continuing"). Enter your
current password (not asked when the change is required), then the new password twice.
New passwords need at least 8 characters.

#### 5.5 Logout

**Logout** is at the bottom of the portal sidebar (an icon when the sidebar is
collapsed). It clears the `csms_session` cookie and returns you to the homepage.

#### 5.6 Forgot Password — `/forgot-password`

There is no self-service reset. The page tells you to:
1. Ask a CSMS administrator in the BSIT department office to reset it (bring your
   employee ID).
2. Sign in with the temporary password you are given.
3. Choose a new password when asked.

#### 5.7 Access Restrictions

**Verified code behavior** (from `proxy.ts` and each page's own session check):
- Every `/admin/*` and `/faculty/*` sub-page needs a session; without one you are sent to
  `/login`. The public `/faculty` directory is the exception.
- Admin pages also check that the session belongs to an administrator, and faculty pages
  that it belongs to a faculty member.
- Old `/student/*` links redirect to `/schedules`.

### 6. Administrator Guide

Admin routes are prefixed with `/admin/`. All require admin role authentication.

#### 6.1 Admin Layout and Menu

Every admin page uses the same portal layout (`components/PortalLayout.tsx`, menu in
`lib/domain/navigation.ts`):

- **Sidebar header:** TRAC BSIT (links to the public homepage) and "Administrator:
  {name}". The dashboard also shows the active **Semester**.
- **Menu:** Dashboard, Schedule Board, Schedule Status, Conflicts, Terms & Periods, Room
  Bookings, Announcements, Master List, Faculty Availability, Audit Log, Settings,
  Evidence, Change Password. The current page is highlighted.
- **Logout** at the bottom of the sidebar.
- On wide screens the chevron button collapses the sidebar to icons; on phones and
  tablets the menu button at the top opens it as a drawer (see 21.2).

#### 6.2 Dashboard — `/admin/dashboard`

**Verified UI** (from `app/admin/dashboard/page.tsx`, `components/TermBar.tsx`):

- **Term bar** at the top: **Term** (e.g. "1st Semester, A.Y. 2025-2026"), **Week**
  (ISO week number) and **Conflicts** ("None" in green, or the count in red).
- **Needs attention** notices, each with a link to fix it:
  - No semester is active → **Set the active semester**
  - N class(es) have a blocking conflict → **Review conflicts**
  - N class(es) are waiting for review → **Open the schedule board**
  - Published classes are hidden while data is marked DEMO → **Review data settings**
  - Room bookings and announcements need database migration 003 → **See settings**
- **Classes this semester:** counts for Draft, Pending review, Approved and Published
  ("Classes move from left to right: draft, review, approval, then published for
  students").
- **Manage:** links to Schedule board, Terms and periods, Room bookings,
  Announcements, Master list and Audit log, each with a one-line description.
- **Room bookings, next 7 days:** up to six bookings, with **All bookings**.
- **Records:** counts of faculty, sections, subjects, rooms and student records, plus how
  many announcements are showing on the public site.

#### 6.3 Master List — `/admin/master-list`

**Verified UI** (from `app/admin/master-list/page.tsx`, `components/MasterListForm.tsx`):

"Faculty, students, subjects, sections, rooms and user accounts."

- **Back up database** saves a backup and shows "Backup created: {path}" with a download
  link.
- **Tabs:** Faculty, Students, Subjects, Sections, Rooms, Users.
- **Add {record}** opens the form for the current tab. Each row has **Edit** (opens the
  same form, filled in) and **Delete** (asks "Delete "…"? This cannot be undone.").

| Tab | Columns | Form fields |
|-----|---------|-------------|
| Faculty | Employee ID, name, email, phone | Employee ID, first and last name, email, phone, department, **Primary Subject** |
| Students | Student ID, name, section, email | Student ID, first and last name, email, section |
| Subjects | Subject code, descriptive title, units (lec/lab), hours a week (lec/lab) | Code, title, lecture and lab units, lecture and lab hours a week, program |
| Sections | Code, year, class size, adviser, home room | Section code, program, year level, class size, adviser, home room |
| Rooms | Building, code, name, type, capacity | Building, room code, room name, capacity, room type (lecture room or laboratory) |
| Users | Username, role, external ID, active, must change password | Username, password, role, active, must change password |

- **Passwords:** leave the password blank to generate a temporary one. It is shown once
  ("give it to the user privately; they must change it at first login").
- **Instructor subjects:** a class can only be given to an instructor assigned to its
  subject here.
- **Add sets for a year level** (Sections tab): choose program, year level and how many
  sets. Codes continue from the existing ones (if BSIT-1A exists, 2 sets adds BSIT-1B and
  BSIT-1C).
- **Reset Password:** choose a user and click **Reset Password**. The new temporary
  password is shown once.

#### 6.4 Faculty Availability — `/admin/faculty-availability`

**Verified UI** (from `app/admin/faculty-availability/page.tsx`):

"Mark the periods each instructor cannot teach. The schedule board warns before placing a
class in one."

1. Choose the instructor under **Faculty Member**.
2. Click a period to switch it between available and unavailable. "Availability updated"
   confirms each change.

Instructors can set the same thing themselves under **My Availability** (7.4).

#### 6.5 Schedule Board — `/admin/schedule-board`

**Verified UI** (from `app/admin/schedule-board/page.tsx`, `components/ScheduleBoard.tsx`, `components/ClassForm.tsx`):

"Build each set's week: lectures and labs of any length, on the days they meet. New
classes start as drafts."

**Top controls:**
- **Add a class** opens the class form.
- **Show:** **All sets** or one section. With a section chosen you also see its
  **Adviser**, an **Auto-fill drafts for {section}** button, and the **Hours check**
  table (Subject, Part, Scheduled, Required, marked "done", "N h to go" or "too many").

**Class form** (**Add a class**, or **Edit {subject} lecture/lab, {section}**):

| Field | Notes |
|-------|-------|
| Section (set) | Pre-filled with the section you are viewing |
| Subject, Part | Lecture or Lab |
| Instructor | Only instructors assigned to the subject |
| Room | |
| Days (tick every day it meets) | One day when editing |
| Starts, Length, Ends | Pick a length, or **Other: set the end time** |

While you fill it in, the form shows **Hours this set still needs** and checks for
clashes. **Add class** / **Add class on N days** / **Save changes** saves it;
**Cancel** or **Close** closes it. New and edited classes go to Draft.

**Publishing** panel (for all sets or the chosen one): counts per status, plus
**Submit drafts for review**, **Approve pending** and **Publish approved** (publishing
asks for confirmation). Each class is re-checked as it moves.

**The board:**
- Drag a class to another day or time; it keeps its length and returns to Draft.
- Click a class to select it. You can then **Edit day, time, room or instructor**,
  change its status (**Submit for review**, **Approve**, **Publish**, **Return to
  draft**, **Cancel class**), or **Delete** it ("Delete this class meeting? This cannot be
  undone.").
- Published classes are locked: "Published classes are locked. Cancel this one, then add
  a replacement." Cancelling asks "Cancel this published class? Students will no longer
  see it."

**Scheduling rules:** every add, move, edit and publish is checked for room, instructor
and section clashes, faculty availability, room capacity, and the limits under
**Settings → Scheduling rules** (6.9). Breaking a rule blocks the save.

#### 6.6 Conflicts — `/admin/conflicts`

**Verified UI** (from `app/admin/conflicts/page.tsx`):

Title **Conflict Detection**, with the active semester.

- Three cards: **Schedules With Blocking Conflicts** (count), **Validation Required**
  (classes with blocking conflicts cannot be published) and **Conflict Categories**
  (faculty, room, section, capacity, availability).
- With no conflicts: "No blocking conflicts detected. Schedules in the active semester
  are conflict-free."
- Otherwise one red card per class: ID, **Blocking**, day and time, subject, section,
  instructor and room, and each conflict with its type and message.

Fix a conflict on the Schedule Board by moving, editing or cancelling one of the classes.

#### 6.7 Schedule Status — `/admin/schedules`

**Verified UI** (from `app/admin/schedules/page.tsx`):

Title **Schedule Management**, with the active semester.

- Status cards: Draft, Pending review, Approved, Published, Cancelled, Archived.
- Table of every class this semester: ID, Status, Day, Time, Subject, Section, Faculty,
  Room, Data (data environment) and Published (date).
- Empty: "No schedules yet. Use the Schedule Board to create draft schedules."

Statuses are changed on the Schedule Board, not here.

#### 6.8 Evidence — `/admin/evidence`

**Verified UI** (from `app/admin/evidence/page.tsx`):

Title **Evidence Dashboard**: the institutional facts the site displays and where each
comes from.

- Cards: **Total Facts**, verified or official facts, **Pending**, **Review Overdue**.
- **All Facts:** each fact with its ID, status (VERIFIED, OFFICIAL, GOVERNMENT,
  CORROBORATED, PENDING VERIFICATION, UNVERIFIED, CONFLICTING, DEPRECATED), category,
  review date, value and source.

The public version is `/about/evidence`.

#### 6.9 Settings — `/admin/settings`

**Verified UI** (from `app/admin/settings/page.tsx`, `components/admin/DataEnvironmentForm.tsx`, `components/admin/SchedulingRulesForm.tsx`):

Title **System Settings**, "Data environment and system settings."

1. **Public visibility of schedules:** the public site shows a class only when it is
   Published **and** the data environment is VERIFIED or PRODUCTION.
   - **Data environment:** DEMO (sample data, hidden from the public site), VERIFIED
     (checked against registrar records, public) or PRODUCTION (fully authorized,
     public).
   - Tick **Also apply to existing schedules in {semester}** to update this semester's
     classes too. **Save** asks for confirmation.
2. **Scheduling rules:** **School day starts** and **School day ends**, **Instructor hours
   per week**, **Instructor hours per day**, and **Hours in a row without a break**.
   Click **Save rules**. Every class also needs an instructor assigned to its subject.
3. **Settings:** the stored system settings with descriptions and when they changed.
4. **CSMS database tables:** this app's tables only.
5. **Before going live:** a checklist (remove demo faculty, student records, fake rooms
   and test schedules; verify the institution's details, the current term and published
   schedules; then set the data environment to VERIFIED).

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

Faculty pages are under `/faculty/` (except the public `/faculty` directory) and need a
faculty sign-in.

#### 7.1 Faculty Layout and Menu

Same portal layout as the admin side:
- **Sidebar header:** TRAC BSIT and "Faculty: {name}", with your details (for example
  **Employee ID** and **Semester**).
- **Menu:** Dashboard, My Schedule, My Availability, Public Class Schedules (opens
  `/schedules`), Change Password.
- **Logout** at the bottom of the sidebar.

The public instructor directory is described in 13.6.

#### 7.2 Dashboard — `/faculty/dashboard`

**Verified UI** (from `app/faculty/dashboard/page.tsx`):

Title **Your teaching week**, with the current term.

- **Teaching load:** classes a week, hours a week, subjects and sections, plus **Hours by
  day**. Approved classes that are not yet published are counted and flagged.
- **Today:** today's classes in order, with the one in progress highlighted; or "No
  classes today."
- **Your schedule:** links to **Teaching schedule** ("Weekly grid or list, ready to
  print"), **My availability** and **Change password**.

#### 7.3 My Schedule — `/faculty/schedule`

**Verified UI** (from `app/faculty/schedule/page.tsx`):

Title **Teaching Schedule**: "Your approved and published classes this semester."

- **Grid | List** toggle and **Print / PDF** (opens the print dialog with a "Faculty
  Teaching Schedule" header showing the semester and your name).
- **Grid:** one column per day you teach. Each block shows the subject, Lec or Lab
  (labs in green, lectures in teal), section and room. Approved classes that are not yet
  public say "Not yet published".
- **List:** classes sorted by day and start time, with section and room.

#### 7.4 My Availability — `/faculty/availability`

Tap a period to switch it between **Available** and **Unavailable**; each change is
saved at once. Periods you already teach are labelled. The schedule board warns the
administrator before placing a class in an unavailable period. If no class periods exist
yet, the page says so.

---

### 8. Student Guide (public site, no account)

Students do **not** have accounts. Everything a student needs is on the public site,
reachable from the landing page and from the menu in the header of every public page.
Only classes that the department has **published** (and whose data is marked VERIFIED
or PRODUCTION) appear.

#### 8.1 Find your class schedule — `/schedules`

1. Open the site and tap your section under **Choose your section** (or open
   **Schedules** in the menu).
2. Sections are grouped by year level (1st year, 2nd year, …). Each tile shows how many
   class meetings the section has per week; a greyed-out tile marked "No classes yet"
   has nothing published so far.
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
| `/forgot-password` | Public | Forgot password |
| `/change-password` | Signed in | Change password |
| `/admin/dashboard` | Admin | Dashboard |
| `/admin/schedule-board` | Admin | Schedule Board |
| `/admin/schedules` | Admin | Schedule Status (Schedule Management) |
| `/admin/conflicts` | Admin | Conflicts (Conflict Detection) |
| `/admin/terms` | Admin | Terms & Periods |
| `/admin/bookings` | Admin | Room Bookings |
| `/admin/announcements` | Admin | Announcements |
| `/admin/master-list` | Admin | Master List |
| `/admin/faculty-availability` | Admin | Faculty Availability |
| `/admin/audit` | Admin | Audit Log |
| `/admin/settings` | Admin | Settings |
| `/admin/evidence` | Admin | Evidence |
| `/faculty/dashboard` | Faculty | Dashboard (Your teaching week) |
| `/faculty/schedule` | Faculty | My Schedule (Teaching Schedule) |
| `/faculty/availability` | Faculty | My Availability |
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
| Forgot password? | Login page | Admin, faculty | Opens `/forgot-password` | Reset instructions |
| Add a class | Schedule Board | Admin | Opens the class form | Form appears above the board |
| Add class / Save changes | Class form | Admin | Saves the class as Draft | "N draft meeting(s) added…" or "Class updated…" |
| Show (All sets / section) | Schedule Board | Admin | Filters the board | Shows one section, its adviser and hours check |
| Auto-fill drafts for {section} | Schedule Board | Admin | Generates draft classes for that section | "{section}: N draft meeting(s) added." |
| Submit drafts for review / Approve pending / Publish approved | Schedule Board, Publishing | Admin | Moves every class at that step | "N of M class meeting(s) moved to …" |
| (Drag a class) | Schedule Board grid | Admin | Moves it to another day or time | "{subject} moved to … It is back in Draft for review." |
| (Click a class) | Schedule Board grid | Admin | Selects it | Edit, status and Delete buttons appear |
| Delete | Selected class | Admin | Confirms, then deletes | "Class meeting deleted" |
| (Period button) | Faculty Availability, My Availability | Admin, faculty | Toggles available/unavailable | Saved at once |
| Back up database | Master List | Admin | Creates a backup | "Backup created: {path}" with a download link |
| Add {record} / Edit / Delete | Master List | Admin | Opens the form or deletes the row | "Record created…", "Record updated successfully" |
| Reset Password | Master List | Admin | Gives the chosen user a temporary password | "Password reset for {user}. New password: …" |
| Save / Save rules | Settings | Admin | Saves the data environment or scheduling rules | Confirmation message |
| Grid / List | My Schedule | Faculty | Switches the view | Grid or list of classes |
| Print / PDF | My Schedule | Faculty | Opens the print dialog | Printable schedule |
| Logout | Portal sidebar | Admin, faculty | Signs out | Cookie cleared, back to `/` |

---

### 16. Form Field Reference

#### 16.1 Login Form

| Page | Field | Type | Required | Meaning |
|------|-------|------|----------|---------|
| Login | Username | Text input | Yes | Your employee ID or username |
| Login | Password | Password | Yes | Your account password |

**Validation (verified code):** Both fields must be non-empty (`zod` `min(1)`). Failed
attempts are limited to 5 per account and 20 per IP address every 15 minutes.

#### 16.2 Class Form (Schedule Board)

| Field | Type | Required | Meaning |
|-------|------|----------|---------|
| Section (set) | Select | Yes | The section the class belongs to |
| Subject | Select | Yes | The subject |
| Part | Lecture / Lab | Yes | Which part of the subject this meeting covers |
| Instructor | Select | Yes | Only instructors assigned to the subject are listed |
| Room | Select | Yes | Room or laboratory |
| Days | Checkboxes (one day when editing) | Yes | Every day the class meets |
| Starts / Length / Ends | Time and length | Yes | The class must end after it starts |
| Semester | (automatic) | — | Always the active semester |

#### 16.3 Section and Instructor Choice (Public)

| Page | Field | Type | Meaning |
|------|-------|------|---------|
| `/schedules` | Section tiles | Links | Tap a section to open its timetable |
| `/schedules` | Or an instructor | Select + **Show timetable** | Opens that instructor's timetable |

---

### 17. Role and Permission Matrix

| Capability | Administrator | Faculty | Student / Public (no account) |
|-----------|:-------------:|:-------:|:--------:|
| View public pages (schedules, rooms, today, faculty, calendar, …) | ✓ | ✓ | ✓ |
| Sign in, change own password | ✓ | ✓ | — |
| Admin dashboard | ✓ | — | — |
| Build, edit, auto-fill and publish schedules | ✓ | — | — |
| Review conflicts and schedule status | ✓ | — | — |
| Terms, class periods and the active semester | ✓ | — | — |
| Room bookings and announcements | ✓ | — | — |
| Master data and user accounts, password resets | ✓ | — | — |
| Database backups | ✓ | — | — |
| Settings (data environment, scheduling rules), evidence, audit log | ✓ | — | — |
| Set any instructor's availability | ✓ | — | — |
| Set own availability | — | ✓ | — |
| Faculty dashboard and own teaching schedule (grid/list, print) | — | ✓ | — |

---

### 18. Common Workflows

#### Workflow A — Access the system

1. Open `https://class-schedule-management-system-for-1myk.onrender.com` in a web browser.
2. Click the **Sign-in** button at the top right of the header.
3. Enter your username and password on the login page.
4. Click **Sign In**.
5. The system authenticates your credentials and redirects you to:
   - Admin: `/admin/dashboard` (Dashboard)
   - Faculty: `/faculty/dashboard` (Your teaching week)
6. First sign-in with a temporary password: choose a new password when asked.

#### Workflow B — Student views a schedule

1. Open the homepage (no sign-in).
2. Tap your section under **Choose your section**.
3. The weekly timetable and class list appear.
4. Click **Print timetable**, or bookmark the page address.

#### Workflow C — Faculty views their schedule

1. Sign in with your faculty account.
2. On the dashboard, open **Teaching schedule** (or **My Schedule** in the menu).
3. Use **Grid** or **List** to switch views.
4. Click **Print / PDF** to print or save it.

#### Workflow D — Administrator adds a class

1. Sign in as admin and open **Schedule Board**.
2. Optionally choose the section under **Show**.
3. Click **Add a class**, fill in section, subject, part, instructor, room, days and
   time, then **Add class**.
4. The class appears on the board as Draft. If a rule is broken, the form says why and
   nothing is saved.

#### Workflow E — Administrator auto-fills and publishes a section

1. On **Schedule Board**, choose the section under **Show**.
2. Click **Auto-fill drafts for {section}**. The message lists what was added and what is
   still to do; the **Hours check** table shows the remaining hours.
3. Adjust classes by dragging them or with **Edit day, time, room or instructor**.
4. In **Publishing**, click **Submit drafts for review**, **Approve pending**, then
   **Publish approved** and confirm.
5. If the data environment is still DEMO, published classes stay hidden from the public
   site until you change it under **Settings** (6.9).

#### Workflow F — Administrator or instructor sets availability

1. Admin: open **Faculty Availability** and choose the instructor. Faculty: open **My
   Availability**.
2. Click each period the instructor cannot teach. Each change saves at once.

#### Workflow G — Administrator manages master data

1. Open **Master List** and click **Back up database** before large changes.
2. Choose the tab (Faculty, Students, Subjects, Sections, Rooms, Users).
3. Click **Add {record}**, or **Edit** / **Delete** on a row.
4. For new accounts, leave the password blank and give the user the temporary password
   shown once.

#### Workflow H — User logs out

1. In the admin or faculty portal, go to the bottom of the sidebar (on phones, open the
   menu first).
2. Click **Logout**.
3. The session cookie is cleared and you return to the homepage (`/`).

#### Workflow I — User checks the academic calendar

1. On any public page, click **Calendar** in the header menu, or **Academic calendar**
   in the footer's Students column.
2. The current academic year is marked **Current**.

---

### 19. Notifications, Validation, and Errors

#### 19.1 Success Messages (Verified UI)

Green notices at the top of the page, for example:
- "N draft meeting(s) added. Submit, approve and publish to show students." (class form)
- "Class updated. It is back in Draft for review." (editing a class)
- "{subject} moved to {day} {time}. It is back in Draft for review." (dragging a class)
- "{section}: N draft meeting(s) added." (auto-fill)
- "N of M class meeting(s) moved to Published." (publishing step)
- "Class meeting deleted"
- "Availability updated" (admin availability)
- "Record created successfully" / "Record updated successfully" (Master List); new
  accounts show their temporary password once
- "Backup created: {path}"

#### 19.2 Errors (Verified UI)

Red notices:
- Sign-in: "Invalid credentials", "Too many failed login attempts. Please try again
  later.", or "An error occurred. Please try again." (network)
- Schedule board: the server's reason, for example a room, instructor or section clash,
  an unavailable instructor, an unassigned instructor, or a scheduling rule. A class
  that fails is not saved.
- Publishing step: each class that could not move, with its reason.

#### 19.3 Validation (Verified Code Behavior)

- **Sign-in:** username and password must not be empty.
- **Class form:** every field is required and the class must end after it starts. The
  server re-checks clashes and rules on every save.
- **Master List:** fields are validated per record type (IDs, names, email format,
  numbers in range).
- **Change password:** at least 8 characters, entered twice.

#### 19.4 Loading States

- Sign-in button: "Signing in..." then "Signed in".
- Class form, settings and rules: "Saving…".
- Master List delete: "Deleting..."; Add sets: "Adding…".

### 20. Empty States

| Page | Empty State Message |
|------|--------------------|
| Master List (any tab) | "No records yet. Use the form above to add one." |
| Schedule Board (no classes) | "No classes yet. Use Add a class, or auto-generate drafts for a set." |
| Conflicts | "No blocking conflicts detected." |
| Schedule Status (admin) | "No schedules yet. Use the Schedule Board to create draft schedules." |
| Admin dashboard bookings | "Nothing booked." |
| Faculty dashboard | "No classes today." |
| My Availability (no periods) | "No class periods have been set up yet." |
| Home (`/`) | Section card: "This semester's timetable has not been published yet."; Right now: "No classes in session." |
| Public Schedules (`/schedules`) | Amber box: "This semester's timetable has not been published yet." |
| Public Term Schedules (`/schedules/{term}`) | Amber box: "No classes have been published for this academic year..." |
| Today (`/today`) | "No published classes meet today." with a link to the weekly schedules |
| Announcements | "There are no announcements right now." |
| Courses / Sections / Departments | A card with the empty message, or "No match for …" after a search |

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

#### 21.2 Portal Sidebar on Small Screens

- Below the `lg` breakpoint the sidebar is hidden; the menu button at the top ("Open
  navigation menu") opens it as a drawer, and **X** ("Close navigation menu") or choosing
  a page closes it.
- On wide screens the sidebar is always shown. The chevron button collapses it to icons
  ("Collapse sidebar" / "Expand sidebar").

#### 21.3 Mobile Schedule Viewing
- Public timetables (`/schedules`, a room's page) show a grid on wide screens and one
  list per day on phones.
- The faculty schedule grid and the schedule board scroll sideways on small screens;
  the faculty **List** view is easier to read on a phone.
- Wide tables (class lists, admin tables) scroll sideways inside their card.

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
| Schedule (class meeting) | One meeting of a subject part (lecture or lab) for a section, with an instructor, room, day, start and end time |
| Class period | A day + start/end time window set under Terms & Periods (e.g. Monday 8:30–9:30 AM) |
| Conflict | A scheduling clash (same faculty, room, or section at the same time) — detected automatically |
| Blocking Conflict | A conflict that prevents a schedule from being published (spec §34) |
| DRAFT | Initial status of a newly created schedule |
| PUBLISHED | Final status for schedules publicly displayed on `/schedules/{term}` |
| DEMO | Sample/seed data not authorized for production display (spec §63) |
| VERIFIED | Data confirmed against an authoritative source |
| PRODUCTION | Live institutional data (not sample/seed) |
| Term bar | Strip at the top of the admin dashboard showing the term, week and conflict count |
| Set | Another word for section on the schedule board (e.g. BSIT-1A) |
| Data Environment | A badge on records indicating whether they are PRODUCTION, VERIFIED, or DEMO |

---

### 26. Quick Reference

#### Administrator
1. Click **Sign-in**, enter your admin credentials, click **Sign In**
2. Arrive at the **Dashboard** (`/admin/dashboard`) and check **Needs attention**
3. Build classes on the **Schedule Board**, then submit, approve and publish them
4. Use the sidebar for terms, bookings, announcements, master data and settings
5. Click **Logout** in the sidebar when finished

#### Faculty
1. Click **Sign-in**, enter your faculty credentials, click **Sign In**
2. Arrive at **Your teaching week** (`/faculty/dashboard`)
3. Open **My Schedule**; use **Grid/List** and **Print / PDF** as needed
4. Mark periods you cannot teach under **My Availability**
5. Click **Logout** when finished

#### Student (no account)
1. Open the homepage
2. Tap your section under **Choose your section**; the timetable and class list appear
3. Use **Print timetable** or bookmark the address
4. Use **Rooms** to see which rooms are free now or in a chosen period

---

### 27. Known Limitations

| Feature | Status | Notes |
|--------|--------|-------|
| Self-service password reset | Not available | An administrator resets it (see 5.6) |
| Editing a published class | By design | Published classes are locked; cancel and add a replacement |
| Email notifications | Not available | No email is sent by the system |
| Real-time updates | Not available | Pages show data as of when they were opened; reload to refresh |
| Data export | Print only | Timetables print or save as PDF; there is no CSV export |
| Dark mode | Not available | The app uses one light theme |
| Profile editing | Not available | Users can only change their password; admins edit records in the Master List |
| Room bookings and announcements | Needs migration 003 | Until it is applied, those pages show a notice instead of the form |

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

Feature: Admin dashboard with term bar, needs-attention notices, status counts, manage links
Frontend route: /admin/dashboard
Source file: app/admin/dashboard/page.tsx
Components: components/PortalLayout.tsx, components/TermBar.tsx
Evidence type: Verified UI

Feature: Master List with tabs for faculty/students/subjects/sections/rooms/users, edit, delete, backups, password resets
Frontend route: /admin/master-list
Source file: app/admin/master-list/page.tsx
Form: components/MasterListForm.tsx
Evidence type: Verified UI

Feature: Faculty availability toggle grid
Frontend route: /admin/faculty-availability
Source file: app/admin/faculty-availability/page.tsx
Evidence type: Verified UI

Feature: Schedule Board with class form, drag-and-drop, auto-fill, hours check and publishing
Frontend route: /admin/schedule-board
Source file: app/admin/schedule-board/page.tsx
Board: components/ScheduleBoard.tsx, components/ClassForm.tsx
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

Feature: Settings: data environment, scheduling rules, settings table, go-live checklist
Frontend route: /admin/settings
Source file: app/admin/settings/page.tsx
Components: components/admin/DataEnvironmentForm.tsx, components/admin/SchedulingRulesForm.tsx
Evidence type: Verified UI

Feature: Faculty public roster
Frontend route: /faculty
Source file: app/faculty/page.tsx
Evidence type: Verified UI

Feature: Faculty dashboard (Your teaching week)
Frontend route: /faculty/dashboard
Source file: app/faculty/dashboard/page.tsx
Evidence type: Verified UI

Feature: Faculty teaching schedule (grid/list, print)
Frontend route: /faculty/schedule
Source file: app/faculty/schedule/page.tsx
Components: components/TimeGrid.tsx, components/ScheduleList.tsx

Feature: Faculty availability
Frontend route: /faculty/availability, /admin/faculty-availability
Source file: app/faculty/availability/page.tsx, components/faculty/AvailabilityGrid.tsx
Evidence type: Verified UI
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

Feature: Route protection and forced password change
Frontend route: /admin/*, /faculty/*
Source file: proxy.ts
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

Feature: Term bar on the admin dashboard
Components: components/TermBar.tsx
Evidence type: Verified UI

Feature: Schedule view toggle (Grid/List)
Components: components/PortalLayout.tsx (ViewToggle)
Evidence type: Verified UI

Feature: Schedule data fetching via API
API: lib/api/client.ts (scheduleApi, facultyApi)
Evidence type: Verified code behavior
```

---

### 29. Final Verification

Sections 4–21, 26–28 were checked against the source on 2026-11-30 (branch
`docs/admin-faculty-guide`, after the public-site redesign in PR #51). Admin and faculty
behavior was read from the code, not clicked through on the live site.
