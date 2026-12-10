'use client';

import { useState, useSyncExternalStore, useCallback, useEffect } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Menu, X, LayoutDashboard, Users, BookOpen, GraduationCap, Building2, Calendar, AlertTriangle, Activity, Database, CalendarRange, DoorOpen, Megaphone, ScrollText, BadgeCheck, KeyRound, LogOut } from 'lucide-react';
import { ORGANIZATION } from '@/lib/domain/constants';
import { TermBar, type TermBarData } from './TermBar';

interface NavLink {
  href: string;
  label: string;
  /** Sidebar heading this link sits under. Consecutive links share one heading. */
  group?: string;
  icon?: React.ReactNode;
  active?: boolean;
  moduleId?: string;
}

interface PortalLayoutProps {
  role: 'admin' | 'faculty' | 'student';
  name: string;
  details?: { label: string; value: string }[];
  links: NavLink[];
  children: React.ReactNode;
  /** Term, week and conflict count shown under the header. */
  termBar?: TermBarData;
}

const ROLE_LABEL = { admin: 'Administrator', faculty: 'Faculty', student: 'Student' } as const;

const MODULE_ICONS: Record<string, React.ReactNode> = {
  'admin-control': <LayoutDashboard className="h-4 w-4" />,
  'faculty-load': <Users className="h-4 w-4" />,
  'student-schedule': <GraduationCap className="h-4 w-4" />,
  'lab-node-status': <Building2 className="h-4 w-4" />,
  'master-list': <BookOpen className="h-4 w-4" />,
  'schedule-board': <Calendar className="h-4 w-4" />,
  'faculty-availability': <Activity className="h-4 w-4" />,
  'database': <Database className="h-4 w-4" />,
  'audit': <AlertTriangle className="h-4 w-4" />,
  'dashboard': <LayoutDashboard className="h-4 w-4" />,
  'schedule': <Calendar className="h-4 w-4" />,
  'terms': <CalendarRange className="h-4 w-4" />,
  'bookings': <DoorOpen className="h-4 w-4" />,
  'announcements': <Megaphone className="h-4 w-4" />,
  'audit-log': <ScrollText className="h-4 w-4" />,
  'evidence': <BadgeCheck className="h-4 w-4" />,
  'password': <KeyRound className="h-4 w-4" />,
};

function subscribeSidebar(_role: string) {
  // No external subscriptions needed — sidebar state is local React state.
  // We only need a stable subscribe that never invokes the listener.
  return () => {};
}

function getSidebarSnapshot(role: string): string {
  if (typeof window === 'undefined') return 'false';
  return window.localStorage.getItem(`sidebar-collapsed-${role}`) ?? 'false';
}

function getServerSidebarSnapshot(): string {
  return 'false';
}

/** "TRAC BSIT" set like the painted sign on the IT Building. */
function Wordmark({ className = '' }: { className?: string }) {
  return (
    <Link href="/" className={`sign-title text-building-sign ${className}`}>
      {ORGANIZATION.shortName} {ORGANIZATION.departmentCode}
    </Link>
  );
}

/** Links split into runs that share a `group` heading, in menu order. */
function groupLinks<T extends { group?: string }>(links: T[]) {
  const groups: { name?: string; links: T[] }[] = [];
  for (const link of links) {
    const last = groups[groups.length - 1];
    if (last && last.name === link.group) last.links.push(link);
    else groups.push({ name: link.group, links: [link] });
  }
  return groups;
}

export function PortalLayout({
  role,
  name,
  details,
  links,
  children,
  termBar,
}: PortalLayoutProps) {
  const stored = useSyncExternalStore(
    useCallback(() => subscribeSidebar(role), [role]),
    () => getSidebarSnapshot(role),
    getServerSidebarSnapshot
  );
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(stored === 'true');

  // Below lg the sidebar is an off-canvas drawer; at lg and up it is fixed
  // and can be collapsed to icons (that preference is remembered).
  const [mobileOpen, setMobileOpen] = useState(false);

  const toggleSidebar = () => {
    const next = !sidebarCollapsed;
    setSidebarCollapsed(next);
    localStorage.setItem(`sidebar-collapsed-${role}`, JSON.stringify(next));
  };

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMobileOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  const getModuleId = (href: string) => {
    const parts = href.split('/').filter(Boolean);
    return parts.join('-') || 'dashboard';
  };

  return (
    <div className="flex min-h-screen bg-paper">
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-ink/50 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}
      <PortalSidebar
        role={role}
        name={name}
        details={details}
        links={links.map(l => ({ ...l, moduleId: l.moduleId || getModuleId(l.href) }))}
        // The open drawer always shows labels; collapsing is a desktop option.
        collapsed={sidebarCollapsed && !mobileOpen}
        mobileOpen={mobileOpen}
        onToggle={toggleSidebar}
        onClose={() => setMobileOpen(false)}
      />
      <div
        className={`flex min-w-0 flex-1 flex-col ${sidebarCollapsed ? 'lg:ml-20' : 'lg:ml-72'}`}
      >
        <header className="sticky top-0 z-30 border-b border-line bg-surface lg:hidden print:hidden">
          <div className="flex h-14 items-center gap-3 px-4">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="btn-icon"
              aria-label="Open menu"
              aria-expanded={mobileOpen}
              aria-controls="portal-sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Wordmark className="text-2xl" />
            <p className="ml-auto truncate text-sm text-ink-soft">{name}</p>
          </div>
        </header>
        {termBar && <TermBar data={termBar} />}
        {/* Meets the sidebar's band at the corner, like the building's floor band. */}
        <div aria-hidden="true" className="building-band" />
        <main className="flex-1 p-4 pt-6 sm:p-6 sm:pt-8 lg:p-8 lg:pt-10">{children}</main>
      </div>
    </div>
  );
}

interface PortalSidebarProps {
  role: 'admin' | 'faculty' | 'student';
  name: string;
  details?: { label: string; value: string }[];
  links: NavLink[];
  collapsed: boolean;
  mobileOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
}

function PortalSidebar({ role, name, details, links, collapsed, mobileOpen, onToggle, onClose }: PortalSidebarProps) {
  return (
    <aside
      id="portal-sidebar"
      aria-label={`${ROLE_LABEL[role]} menu`}
      className={`sidebar ${collapsed ? 'sidebar-collapsed' : ''} ${mobileOpen ? 'translate-x-0' : 'invisible -translate-x-full'} lg:visible lg:translate-x-0`}
    >
      <div className={`flex items-start justify-between gap-2 px-4 pb-4 pt-5 ${collapsed ? 'lg:justify-center lg:px-2' : ''}`}>
        {!collapsed && (
          <div className="min-w-0">
            <Wordmark className="block text-4xl" />
            <p className="mt-2 text-sm font-semibold text-ink">{ROLE_LABEL[role]}</p>
            <p className="truncate text-sm text-ink-soft">{name}</p>
          </div>
        )}
        <button
          type="button"
          onClick={onToggle}
          className="btn-icon hidden flex-shrink-0 lg:inline-flex"
          aria-label={collapsed ? 'Expand menu' : 'Collapse menu'}
          suppressHydrationWarning
        >
          {collapsed ? <ChevronRight className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="btn-icon flex-shrink-0 lg:hidden"
          aria-label="Close menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {!collapsed && details && details.length > 0 && (
        <dl className="mx-4 space-y-1 border-y border-line py-3 text-sm">
          {details.map((d) => (
            <div key={d.label} className="flex justify-between gap-3">
              <dt className="text-muted">{d.label}</dt>
              <dd className="truncate font-semibold text-ink">{d.value}</dd>
            </div>
          ))}
        </dl>
      )}

      <nav className="flex-1 overflow-y-auto px-3 pb-4 pt-2">
        {groupLinks(links).map((group, gi) => {
          const headingId = group.name ? `nav-${role}-${gi}` : undefined;
          return (
            <div key={`${group.name ?? 'links'}-${gi}`} className={gi > 0 ? 'mt-4 lg:mt-3' : 'mt-1'}>
              {group.name && !collapsed && (
                <p id={headingId} className="sidebar-group">{group.name}</p>
              )}
              {group.name && collapsed && gi > 0 && <hr className="mx-3 mb-2 border-line" />}
              <ul aria-labelledby={collapsed ? undefined : headingId} className="space-y-0.5">
                {group.links.map((link) => {
                  const Icon = link.icon || MODULE_ICONS[link.moduleId || ''] || <LayoutDashboard className="h-4 w-4" />;
                  const isActive = link.active;
                  return (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className={`sidebar-link ${isActive ? 'sidebar-link-active' : ''} ${collapsed ? 'sidebar-link-collapsed' : ''}`}
                        title={collapsed ? link.label : undefined}
                        aria-label={collapsed ? link.label : undefined}
                        aria-current={isActive ? 'page' : undefined}
                        onClick={onClose}
                      >
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center" aria-hidden="true">
                          {Icon}
                        </span>
                        {!collapsed && <span className="truncate">{link.label}</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className={`border-t border-line ${collapsed ? 'flex justify-center p-3' : 'p-4'}`}>
        <form action="/api/auth/logout" method="POST">
          {collapsed ? (
            <button type="submit" className="btn-icon" title="Sign out" aria-label="Sign out">
              <LogOut className="h-5 w-5" aria-hidden="true" />
            </button>
          ) : (
            <button type="submit" className="btn-secondary w-full">
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign out
            </button>
          )}
        </form>
      </div>
    </aside>
  );
}

export function PrintHeader({
  title,
  subtitle,
  name,
}: {
  title: string;
  subtitle?: string;
  name?: string;
}) {
  return (
    <div className="mb-4 hidden print:block print-header border-b-2 border-line pb-4">
      <p className="text-sm font-medium text-muted">{ORGANIZATION.college}</p>
      <p className="text-sm text-muted">{ORGANIZATION.department}</p>
      <p className="text-lg font-bold text-ink">{title}</p>
      {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
      {name && <p className="text-sm text-muted">{name}</p>}
    </div>
  );
}

export function ViewToggle({
  view,
  onChange,
}: {
  view: 'grid' | 'list';
  onChange: (v: 'grid' | 'list') => void;
}) {
  return (
    <div role="group" aria-label="Layout" className="flex overflow-hidden rounded-md border border-line-strong bg-surface print:hidden">
      <button
        type="button"
        onClick={() => onChange('grid')}
        aria-pressed={view === 'grid'}
        className={`px-3 py-1.5 text-sm font-medium transition ${view === 'grid' ? 'bg-lagoon text-white' : 'text-muted hover:text-ink'}`}
      >
        Grid
      </button>
      <button
        type="button"
        onClick={() => onChange('list')}
        aria-pressed={view === 'list'}
        className={`px-3 py-1.5 text-sm font-medium transition ${view === 'list' ? 'bg-lagoon text-white' : 'text-muted hover:text-ink'}`}
      >
        List
      </button>
    </div>
  );
}