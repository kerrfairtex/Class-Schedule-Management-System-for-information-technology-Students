import Image from 'next/image';
import Link from 'next/link';
import { PublicHeader } from '@/components/public/PublicHeader';
import { PublicFooter } from '@/components/public/PublicFooter';
import { SectionPicker } from '@/components/public/SectionPicker';
import { AnnouncementList } from '@/components/public/AnnouncementList';
import { ORGANIZATION } from '@/lib/domain/constants';
import { getActiveSemester, getRooms, getSections } from '@/lib/modules/mod-02-master-list/service';
import { getPublicSchedules } from '@/lib/modules/mod-03-schedule-engine/service';
import { campusNow, formatCampusDate, formatTime, sortByWeek } from '@/lib/modules/mod-03-schedule-engine/public-timetable';
import { listBookings } from '@/lib/modules/mod-09-room-bookings/service';
import { listCurrentAnnouncements } from '@/lib/modules/mod-10-announcements/service';
import { readIfMigrated } from '@/lib/persistence/db';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const now = campusNow();
  const [semester, entries, rooms, bookings, announcements] = await Promise.all([
    getActiveSemester(),
    getPublicSchedules(),
    getRooms(),
    readIfMigrated(() => listBookings({ fromDate: now.date, toDate: now.date }), [], 'room bookings'),
    readIfMigrated(() => listCurrentAnnouncements(now.date, 3), [], 'announcements'),
  ]);
  const sections = semester ? await getSections(semester.id) : [];

  const today = sortByWeek(entries.filter((e) => e.day_of_week === now.day));
  const inSession = today.filter((e) => (e.start_time ?? '') <= now.time && now.time < (e.end_time ?? ''));
  const upNext = today.filter((e) => (e.start_time ?? '') > now.time).slice(0, 3);

  const busyRooms = new Set([
    ...inSession.map((e) => e.room_id),
    ...bookings.filter((b) => b.start_time <= now.time && now.time < b.end_time).map((b) => b.room_id),
  ]);
  const freeRooms = rooms.filter((r) => !busyRooms.has(r.id)).length;

  const countBySection = new Map<number, number>();
  for (const e of entries) countBySection.set(e.section_id, (countBySection.get(e.section_id) ?? 0) + 1);

  const publishedSections = sections.filter((s) => (countBySection.get(s.id) ?? 0) > 0).length;
  const stats = [
    { href: '/today', value: inSession.length, label: inSession.length === 1 ? 'class in session now' : 'classes in session now', tone: 'text-lagoon' },
    { href: '/rooms', value: `${freeRooms} of ${rooms.length}`, label: 'rooms free right now', tone: 'text-seagrass' },
    { href: '/schedules', value: publishedSections, label: publishedSections === 1 ? 'section timetable published' : 'section timetables published', tone: 'text-ink' },
  ];

  return (
    <div className="min-h-screen">
      <PublicHeader />
      <main>
        <section className="relative isolate overflow-hidden bg-lagoon-dark text-white">
          <Image
            src="/it-building.png"
            alt=""
            fill
            priority
            sizes="100vw"
            className="-z-20 object-cover object-[center_45%]"
          />
          {/* Dark teal wash keeps the white text above 7:1 contrast over the photo. */}
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-br from-lagoon-dark/95 via-lagoon-dark/90 to-lagoon/80" />

          <div className="mx-auto grid max-w-6xl gap-8 px-4 pb-20 pt-10 sm:px-6 sm:pb-24 sm:pt-14 lg:grid-cols-[1.35fr_1fr] lg:gap-12">
            <div>
              <p className="inline-flex rounded-full bg-white/15 px-3 py-1 text-sm">
                <time dateTime={`${now.date}T${now.time}`}>
                  {formatCampusDate(now.date)}, {formatTime(now.time)}
                </time>
              </p>
              <h1 className="mt-4 font-display text-5xl font-extrabold leading-[1.02] tracking-tight text-white sm:text-6xl">
                Find your class.
              </h1>
              <p className="mt-4 max-w-prose text-lg text-white/90">
                Weekly timetables, rooms and instructors for every BSIT section at {ORGANIZATION.college}. No account
                needed.
              </p>

              <div className="mt-8 rounded-xl bg-surface p-5 text-ink shadow-card sm:p-6">
                {entries.length === 0 ? (
                  <p className="notice-warning">
                    This semester&apos;s timetable has not been published yet. Check back after the department releases
                    it.
                  </p>
                ) : (
                  <SectionPicker sections={sections} counts={countBySection} heading="Choose your section" />
                )}
              </div>
            </div>

            <aside aria-labelledby="now-heading" className="self-start overflow-hidden rounded-xl bg-surface text-ink shadow-card">
              <div className="flex items-baseline justify-between gap-3 border-b border-line bg-lagoon-50 px-5 py-4">
                <h2 id="now-heading" className="text-lg font-bold">Right now</h2>
                <Link href="/today" className="link text-sm">All of today</Link>
              </div>
              {inSession.length > 0 ? (
                <ul>
                  {inSession.map((e) => (
                    <li key={e.id} className="now-band border-b border-line px-5 py-3 last:border-b-0">
                      <p className="font-semibold">
                        {e.subject_code} <span className="font-normal text-ink-soft">{e.subject_name}</span>
                      </p>
                      <p className="text-sm text-ink-soft">
                        {e.section_code} in{' '}
                        <Link href={`/rooms?room=${encodeURIComponent(e.room_code ?? '')}`} className="link">
                          {e.room_code}
                        </Link>{' '}
                        until {formatTime(e.end_time ?? '')}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-5 py-4 text-ink-soft">No classes in session.</p>
              )}
              {upNext.length > 0 && (
                <div className="border-t border-line px-5 py-4">
                  <h3 className="text-sm font-bold">Coming up today</h3>
                  <ul className="mt-2 space-y-2 text-sm text-ink-soft">
                    {upNext.map((e) => (
                      <li key={e.id} className="flex gap-3">
                        <time className="w-16 shrink-0 font-semibold text-lagoon">{formatTime(e.start_time ?? '')}</time>
                        <span>
                          {e.subject_code}, {e.section_code}, {e.room_code}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </aside>
          </div>
        </section>

        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <ul aria-label="At a glance" className="relative -mt-10 grid gap-3 sm:grid-cols-3 sm:gap-4">
            {stats.map((s) => (
              <li key={s.label}>
                <Link
                  href={s.href}
                  className="block h-full rounded-xl border border-line bg-surface px-5 py-4 shadow-card hover:border-lagoon"
                >
                  <span className={`block font-display text-3xl font-extrabold tabular ${s.tone}`}>{s.value}</span>
                  <span className="block text-sm text-ink-soft">{s.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.35fr_1fr] lg:gap-12">
          <section aria-labelledby="news-heading" className="rounded-xl border border-line bg-surface p-5 shadow-card sm:p-6">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="news-heading" className="text-2xl font-bold">Announcements</h2>
              <Link href="/announcements" className="link text-sm">See all</Link>
            </div>
            <AnnouncementList items={announcements} empty="No announcements right now." />
          </section>

          <section aria-labelledby="about-heading" className="self-start rounded-xl border border-line bg-lagoon-50 p-5 sm:p-6">
            <h2 id="about-heading" className="text-2xl font-bold">BSIT at TRAC</h2>
            <p className="mt-3 text-ink-soft">
              The Bachelor of Science in Information Technology is offered by the {ORGANIZATION.institute} of{' '}
              {ORGANIZATION.college} in {ORGANIZATION.location}. The college was established by Batas Pambansa Blg.
              384 in 1983.
            </p>
            <p className="mt-4">
              <Link href="/about" className="btn-primary">About the program</Link>
            </p>
          </section>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
