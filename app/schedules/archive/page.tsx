import Link from 'next/link';
import { PageHero } from '@/components/public/PageHero';
import { PublicHeader } from '@/components/public/PublicHeader';
import { getDb } from '@/lib/persistence/db';
import { PublicFooter } from '@/components/public/PublicFooter';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Past academic years — TRAC BSIT CSMS' };

export default async function ScheduleArchivePage() {
  const db = await getDb();
  const years = (await db
    .prepare('SELECT id, label, is_active FROM academic_years ORDER BY id DESC')
    .all()) as Array<{ id: number; label: string; is_active: number }>;

  return (
    <div className="min-h-screen">
      <PublicHeader active="/schedules" />
      <main>
        <PageHero
          width="max-w-4xl"
          back={{ href: '/schedules', label: 'Class schedules' }}
          title="Schedules by academic year"
          lead="Published class lists for each academic year. For the current timetable by section, use the class schedules page."
        />
        <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
          {years.length === 0 ? (
            <p className="text-muted">No academic years recorded yet.</p>
          ) : (
            <ul className="space-y-3">
              {years.map((y) => (
                <li key={y.id}>
                  <Link
                    href={`/schedules/${y.id}`}
                    className="flex items-center justify-between rounded-xl border border-line bg-surface p-4 shadow-card hover:border-lagoon"
                  >
                    <span className="text-lg font-medium">A.Y. {y.label}</span>
                    {y.is_active === 1 && (
                      <span className="rounded-full border border-seagrass/40 bg-seagrass-50 px-2 py-0.5 text-xs text-seagrass">
                        Current
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
