import Link from 'next/link';
import { CalendarDays } from 'lucide-react';
import { ORGANIZATION } from '@/lib/domain/constants';

export const PUBLIC_NAV = [
  { href: '/schedules', label: 'Schedules' },
  { href: '/today', label: 'Today' },
  { href: '/rooms', label: 'Rooms' },
  { href: '/faculty', label: 'Faculty' },
  { href: '/courses', label: 'Courses' },
  { href: '/academic-calendar', label: 'Calendar' },
  { href: '/contact', label: 'Contact' },
] as const;

/** Navigation shared by the public pages. Students need no account. */
export function PublicHeader({ active }: { active?: string }) {
  return (
    <header className="sticky top-0 z-40 bg-surface shadow-card print:hidden">
      <div className="bg-lagoon-dark text-white">
        <p className="mx-auto max-w-6xl truncate px-4 py-1.5 text-xs sm:px-6">
          {ORGANIZATION.college}
          <span className="hidden sm:inline">, {ORGANIZATION.institute}</span>
        </p>
      </div>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 py-3"
          aria-label={`${ORGANIZATION.shortName} ${ORGANIZATION.departmentCode} class schedules, home`}
        >
          <span aria-hidden="true" className="grid h-9 w-9 place-items-center rounded-lg bg-lagoon text-white">
            <CalendarDays className="h-5 w-5" />
          </span>
          <span className="leading-tight">
            <span className="block font-display text-lg font-extrabold tracking-tight text-lagoon">
              {ORGANIZATION.shortName} {ORGANIZATION.departmentCode}
            </span>
            <span className="block text-xs text-muted">Class schedules</span>
          </span>
        </Link>
        <Link
          href="/login"
          className="ml-auto inline-flex min-h-[40px] items-center rounded-md border border-lagoon px-3.5 text-sm font-semibold text-lagoon hover:bg-lagoon hover:text-white md:order-last md:ml-0"
        >
          Sign-in
        </Link>
        <nav
          aria-label="Main"
          className="-mx-4 w-full overflow-x-auto border-t border-line px-4 md:mx-0 md:w-auto md:flex-1 md:border-t-0 md:px-0"
        >
          <ul className="flex gap-1">
            {PUBLIC_NAV.map((l) => {
              const current = active === l.href;
              return (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    aria-current={current ? 'page' : undefined}
                    className={`block whitespace-nowrap border-b-[3px] px-2.5 py-3 text-sm font-semibold md:py-5 ${
                      current ? 'border-lagoon text-lagoon' : 'border-transparent text-ink-soft hover:text-lagoon'
                    }`}
                  >
                    {l.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </header>
  );
}
