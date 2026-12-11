import Link from 'next/link';
import type { Schedule } from '@/lib/domain/types';
import { classListRows, type ClassListMeeting } from '@/lib/modules/mod-03-schedule-engine/public-timetable';

/** Time, day and room cells for one part (lecture or lab); a dash when it has none. */
function MeetingCells({ meetings }: { meetings: ClassListMeeting[] }) {
  if (meetings.length === 0) {
    const none = (
      <td>
        <span aria-hidden="true">–</span>
        <span className="sr-only">None</span>
      </td>
    );
    return <>{none}{none}{none}</>;
  }
  const lines = (pick: (m: ClassListMeeting) => React.ReactNode) =>
    meetings.map((m, i) => <div key={i}>{pick(m)}</div>);
  return (
    <>
      <td className="whitespace-nowrap">{lines((m) => m.time)}</td>
      <td>{lines((m) => m.days)}</td>
      <td>
        {lines((m) => (
          <Link href={`/rooms?room=${encodeURIComponent(m.room)}`} className="link print:no-underline print:text-ink">
            {m.room}
          </Link>
        ))}
      </td>
    </>
  );
}

/**
 * The registrar's class-list format: one row per subject, with its lecture and
 * lab time, day and room side by side. An instructor's list adds the section.
 */
export function ClassListTable({
  caption,
  entries,
  showSection = false,
}: {
  caption: string;
  entries: Schedule[];
  showSection?: boolean;
}) {
  const rows = classListRows(entries);
  const totalUnits = rows.reduce((sum, r) => sum + (r.units ?? 0), 0);
  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-surface shadow-card print:overflow-visible print:rounded-none print:shadow-none">
      <table className="data-table class-list min-w-[880px] print:min-w-0">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {showSection && <th scope="col" rowSpan={2}>Section</th>}
            <th scope="col" rowSpan={2}>Subject code</th>
            <th scope="col" rowSpan={2}>Description</th>
            <th scope="col" rowSpan={2} className="text-right">Units</th>
            <th scope="colgroup" colSpan={3} className="text-center">Lecture</th>
            <th scope="colgroup" colSpan={3} className="text-center">Lab</th>
          </tr>
          <tr>
            <th scope="col">Time</th>
            <th scope="col">Day</th>
            <th scope="col">Room</th>
            <th scope="col">Time</th>
            <th scope="col">Day</th>
            <th scope="col">Room</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className="print:break-inside-avoid">
              {showSection && <td>{r.sectionCode}</td>}
              <td className="whitespace-nowrap font-bold">{r.subjectCode}</td>
              <td>{r.description}</td>
              <td className="text-right">{r.units ?? '–'}</td>
              <MeetingCells meetings={r.lecture} />
              <MeetingCells meetings={r.lab} />
            </tr>
          ))}
        </tbody>
        {!showSection && (
          <tfoot>
            <tr>
              <th scope="row" colSpan={2} className="text-right">Total units</th>
              <td className="text-right font-bold">{totalUnits}</td>
              <td colSpan={6} />
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}
