/**
 * Portal menus, defined once so every admin and faculty page shows the same
 * complete set of links. Labels are sentence case and match each page's
 * title. `group` heads a block of links in the sidebar; `moduleId` picks the
 * icon in PortalLayout.
 */
export interface NavItem {
  href: string;
  label: string;
  group: string;
  moduleId?: string;
}

export const ADMIN_NAV: readonly NavItem[] = [
  { href: '/admin/dashboard', label: 'Dashboard', group: 'Overview', moduleId: 'admin-control' },
  { href: '/admin/schedule-board', label: 'Schedule board', group: 'Timetable', moduleId: 'schedule-board' },
  { href: '/admin/schedules', label: 'Schedule status', group: 'Timetable', moduleId: 'schedule' },
  { href: '/admin/conflicts', label: 'Conflicts', group: 'Timetable', moduleId: 'audit' },
  { href: '/admin/terms', label: 'Terms and periods', group: 'Timetable', moduleId: 'terms' },
  { href: '/admin/faculty-availability', label: 'Faculty availability', group: 'Timetable', moduleId: 'faculty-availability' },
  { href: '/admin/bookings', label: 'Room bookings', group: 'Campus', moduleId: 'bookings' },
  { href: '/admin/announcements', label: 'Announcements', group: 'Campus', moduleId: 'announcements' },
  { href: '/admin/master-list', label: 'Master list', group: 'Records', moduleId: 'master-list' },
  { href: '/admin/audit', label: 'Audit log', group: 'Records', moduleId: 'audit-log' },
  { href: '/admin/evidence', label: 'Evidence', group: 'Records', moduleId: 'evidence' },
  { href: '/admin/settings', label: 'Settings', group: 'Records', moduleId: 'database' },
  { href: '/change-password', label: 'Change password', group: 'Account', moduleId: 'password' },
];

export const FACULTY_NAV: readonly NavItem[] = [
  { href: '/faculty/dashboard', label: 'Your week', group: 'Teaching', moduleId: 'dashboard' },
  { href: '/faculty/schedule', label: 'Teaching schedule', group: 'Teaching', moduleId: 'schedule' },
  { href: '/faculty/availability', label: 'My availability', group: 'Teaching', moduleId: 'faculty-availability' },
  { href: '/schedules', label: 'Public class schedules', group: 'Public site', moduleId: 'student-schedule' },
  { href: '/change-password', label: 'Change password', group: 'Account', moduleId: 'password' },
];

/** The menu with `active` set on the current page. */
export const navFor = (nav: readonly NavItem[], current: string) =>
  nav.map((item) => ({ ...item, active: item.href === current }));
