import Link from 'next/link';
import { ORGANIZATION, DEVELOPERS } from '@/lib/domain/constants';

// Light links on the dark footer; the focus ring is white so it shows on teal.
const footerLink = 'text-white/90 underline-offset-2 hover:text-white hover:underline focus-visible:outline-white';

/** Footer for every public page: official contacts, links, system status. */
export function PublicFooter() {
  return (
    <footer className="mt-16 bg-lagoon-dark text-white print:hidden">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.3fr_1fr_1fr]">
        <div>
          <p className="font-display text-lg font-bold text-white">
            {ORGANIZATION.shortName} {ORGANIZATION.departmentCode} class schedules
          </p>
          <p className="mt-2 max-w-sm text-sm text-white/85">
            {ORGANIZATION.institute}, {ORGANIZATION.college}, {ORGANIZATION.location}.
          </p>
          <p className="mt-4 max-w-sm text-xs text-white/85">
            A class scheduling system built for the BSIT department. It is not yet formally adopted as an official
            institutional platform; schedules are official once published by the department.
          </p>
        </div>

        <nav aria-label="Footer">
          <h2 className="font-display text-sm font-bold text-sand">Students</h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link className={footerLink} href="/schedules">Class schedules</Link></li>
            <li><Link className={footerLink} href="/today">Today&apos;s classes</Link></li>
            <li><Link className={footerLink} href="/rooms">Room availability</Link></li>
            <li><Link className={footerLink} href="/announcements">Announcements</Link></li>
            <li><Link className={footerLink} href="/academic-calendar">Academic calendar</Link></li>
          </ul>
          <h2 className="mt-6 font-display text-sm font-bold text-sand">About</h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link className={footerLink} href="/about">About TRAC BSIT</Link></li>
            <li><Link className={footerLink} href="/user-guide">User guide</Link></li>
            <li><Link className={footerLink} href="/login">Staff sign in</Link></li>
          </ul>
        </nav>

        <div>
          <h2 className="font-display text-sm font-bold text-sand">Contact TRAC</h2>
          <dl className="mt-3 space-y-3 text-sm">
            <div>
              <dt className="text-white/85">Office of the Registrar</dt>
              <dd><a className={footerLink} href="mailto:registrar@trac.edu.ph">registrar@trac.edu.ph</a></dd>
            </div>
            <div>
              <dt className="text-white/85">Office of Admission</dt>
              <dd>
                <a className={footerLink} href="mailto:admission@trac.edu.ph">admission@trac.edu.ph</a>
                <br />
                <a className={footerLink} href="tel:+639517337474">0951 733 7474</a>
              </dd>
            </div>
            <div>
              <dt className="text-white/85">Office of the President</dt>
              <dd><a className={footerLink} href="mailto:op@trac.edu.ph">op@trac.edu.ph</a></dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-white/85">From the TRAC official website, verified 31 August 2026.</p>
        </div>
      </div>
      <div className="border-t border-white/15">
        <p className="mx-auto max-w-6xl px-4 py-4 text-xs text-white/85 sm:px-6">
          © {new Date().getFullYear()} {ORGANIZATION.college}. Built by{' '}
          <Link className={footerLink} href="/developers">{DEVELOPERS.join(', ')}</Link>.
        </p>
      </div>
    </footer>
  );
}
