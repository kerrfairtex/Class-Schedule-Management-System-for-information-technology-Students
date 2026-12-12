import { PageHero } from '@/components/public/PageHero';
import { PublicHeader } from '@/components/public/PublicHeader';
import { PublicFooter } from '@/components/public/PublicFooter';
import { AnnouncementList } from '@/components/public/AnnouncementList';
import { PrintButton } from '@/components/public/PrintButton';
import { PrintHeader } from '@/components/PrintHeader';
import { campusNow, formatCampusDate } from '@/lib/modules/mod-03-schedule-engine/public-timetable';
import { listCurrentAnnouncements } from '@/lib/modules/mod-10-announcements/service';
import { readIfMigrated } from '@/lib/persistence/db';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Announcements — TRAC BSIT',
  description: 'Current notices from the BSIT department: schedule changes, class suspensions, enrollment.',
};

export default async function AnnouncementsPage() {
  const { date } = campusNow();
  const items = await readIfMigrated(() => listCurrentAnnouncements(date, 50), [], 'announcements');
  return (
    <div className="print-portrait min-h-screen">
      <PublicHeader />
      <main>
        <div className="print:hidden">
          <PageHero width="max-w-4xl" title="Announcements" lead="Notices from the BSIT department. Pinned notices come first." />
        </div>
        <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
          <PrintHeader title="Announcements" subtitle={`As of ${formatCampusDate(date, { weekday: false })}`} />
          {items.length > 0 && (
            <div className="mb-4 flex justify-end">
              <PrintButton label="Print announcements" />
            </div>
          )}
          <div className="rounded-xl border border-line bg-surface px-5 pb-1 shadow-card sm:px-6 print:border-0 print:px-0 print:shadow-none">
            <AnnouncementList items={items} empty="There are no announcements right now." />
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
