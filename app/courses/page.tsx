import DetailPage, { Item } from '@/components/glance/DetailPage';
import { PrintHeader } from '@/components/PrintHeader';
import { getCurriculum } from '@/lib/modules/mod-02-master-list/service';
import { yearLabel } from '@/lib/modules/mod-03-schedule-engine/public-timetable';
import { getDb } from '@/lib/persistence/db';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Courses offered — TRAC BSIT CSMS' };

interface SubjectRow {
  id: number;
  code: string;
  name: string;
  credit_hours: number;
  lec_units: number;
  lab_units: number;
}

const SEMESTER_LABEL: Record<number, string> = { 1: 'first semester', 2: 'second semester', 3: 'summer' };

/** One term of the prospectus: its subjects with lecture, lab and total units. */
function TermTable({ heading, subjects }: { heading: string; subjects: SubjectRow[] }) {
  const total = subjects.reduce((sum, s) => sum + Number(s.credit_hours), 0);
  return (
    <section aria-label={heading} className="mb-6 break-inside-avoid">
      <h2 className="mb-1 text-base font-bold">{heading}</h2>
      <table className="data-table class-list">
        <caption className="sr-only">{heading}</caption>
        <thead>
          <tr>
            <th scope="col">Subject code</th>
            <th scope="col">Description</th>
            <th scope="col" className="text-right">Lec units</th>
            <th scope="col" className="text-right">Lab units</th>
            <th scope="col" className="text-right">Units</th>
          </tr>
        </thead>
        <tbody>
          {subjects.map((s) => (
            <tr key={s.id}>
              <td className="whitespace-nowrap font-bold">{s.code}</td>
              <td>{s.name}</td>
              <td className="text-right">{s.lec_units}</td>
              <td className="text-right">{s.lab_units}</td>
              <td className="text-right">{s.credit_hours}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" colSpan={4} className="text-right">Total units</th>
            <td className="text-right font-bold">{total}</td>
          </tr>
        </tfoot>
      </table>
    </section>
  );
}

export default async function Page() {
  const db = await getDb();
  const [rows, curriculum] = await Promise.all([
    db
      .prepare(`SELECT id, code, name, credit_hours, lec_units, lab_units FROM subjects ORDER BY code`)
      .all() as Promise<SubjectRow[]>,
    getCurriculum(),
  ]);

  const items: Item[] = rows.map(r => ({
    id: r.id,
    title: `${r.code} ${r.name}`,
    meta: `${r.credit_hours} credit hours`,
  }));

  // On paper: a prospectus, subjects grouped by year and semester (curriculum
  // order), then any subject not yet placed in the curriculum.
  const byId = new Map(rows.map((r) => [r.id, r]));
  const terms = new Map<string, SubjectRow[]>();
  const placed = new Set<number>();
  for (const c of curriculum) {
    const subject = byId.get(c.subject_id);
    if (!subject) continue;
    const heading = `${yearLabel(c.year_level)}, ${SEMESTER_LABEL[c.semester_number] ?? `term ${c.semester_number}`}`;
    terms.set(heading, [...(terms.get(heading) ?? []), subject]);
    placed.add(subject.id);
  }
  const unplaced = rows.filter((r) => !placed.has(r.id));
  const printContent = (
    <div>
      <PrintHeader title="Courses offered" subtitle="Subjects in the BSIT curriculum, by year and semester" />
      {Array.from(terms, ([heading, subjects]) => (
        <TermTable key={heading} heading={heading.charAt(0).toUpperCase() + heading.slice(1)} subjects={subjects} />
      ))}
      {unplaced.length > 0 && <TermTable heading="Other subjects" subjects={unplaced} />}
    </div>
  );

  return (
    <DetailPage
      active="/courses"
      title="Courses offered"
      subtitle="Subjects in the BSIT curriculum"
      items={items}
      print={{ label: 'Print courses', content: printContent }}
    />
  );
}
