import DetailPage, { Item } from '@/components/glance/DetailPage';
import { PrintHeader } from '@/components/PrintHeader';
import { ClassListTable } from '@/components/public/ClassListTable';
import { getActiveAcademicYear, getActiveSemester, getSections } from '@/lib/modules/mod-02-master-list/service';
import { getPublicSchedules } from '@/lib/modules/mod-03-schedule-engine/service';
import { yearLabel } from '@/lib/modules/mod-03-schedule-engine/public-timetable';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Class sections scheduled — TRAC BSIT CSMS' };

const capitalize = (s = '') => s.charAt(0).toUpperCase() + s.slice(1);

export default async function Page() {
  // Public page: only PUBLISHED, non-DEMO classes of the active semester
  // (spec §35, §63). Drafts stay on the admin Schedule Board.
  const [rows, semester, year] = await Promise.all([getPublicSchedules(), getActiveSemester(), getActiveAcademicYear()]);
  const sections = semester ? await getSections(semester.id) : [];

  const items: Item[] = rows.map((r) => ({
    id: r.id,
    title: `${r.section_code}: ${r.subject_code} ${r.subject_name}`,
    meta: `${capitalize(r.day_of_week)} ${r.start_time}–${r.end_time}, ${r.room_code}, ${r.faculty_name}`,
    tag: `Year ${r.year_level}`,
  }));

  // On paper: every section with published classes, each as a registrar class list.
  const term = [semester?.name, year?.label && `A.Y. ${year.label}`].filter(Boolean).join(', ');
  const scheduled = sections
    .map((sec) => ({ sec, list: rows.filter((r) => r.section_id === sec.id) }))
    .filter(({ list }) => list.length > 0);
  const printContent = (
    <div>
      <PrintHeader title="Class schedules by section" subtitle={term} />
      {scheduled.map(({ sec, list }) => (
        <section key={sec.id} aria-label={`Section ${sec.code}`} className="mb-6 break-inside-avoid">
          <h2 className="text-base font-bold">
            Section {sec.code}, {yearLabel(sec.year_level)}
          </h2>
          <p className="mb-1 text-sm">
            Adviser: {sec.adviser_name ?? 'not set'}
            {sec.home_room_code && `. Home room: ${sec.home_room_code}`}
          </p>
          <ClassListTable caption={`Class list: section ${sec.code}`} entries={list} />
        </section>
      ))}
    </div>
  );

  return (
    <DetailPage
      active="/schedules"
      title="Class sections scheduled"
      subtitle="Published classes this semester"
      items={items}
      emptyText="No class schedules have been published for this semester yet. Check back after the department releases the official timetable."
      print={{ label: 'Print all sections', content: printContent }}
    />
  );
}
