import Link from 'next/link';
import { yearLabel } from '@/lib/modules/mod-03-schedule-engine/public-timetable';

interface Section {
  id: number;
  code: string;
  year_level: number;
}

/**
 * Section buttons grouped by year level; each opens that section's timetable.
 * A section with no published classes is shown, marked "No classes yet", but
 * is not a link, so its students can see it exists without opening an empty page.
 */
export function SectionPicker({
  sections,
  counts,
  selectedId,
  heading,
}: {
  sections: Section[];
  counts: Map<number, number>;
  selectedId?: number;
  heading: string;
}) {
  const byYear = new Map<number, Section[]>();
  for (const s of sections) byYear.set(s.year_level, [...(byYear.get(s.year_level) ?? []), s]);
  const years = Array.from(byYear).sort(([a], [b]) => a - b);

  return (
    <nav aria-label={heading}>
      <h2 className="text-base font-bold">{heading}</h2>
      {years.length === 0 ? (
        <p className="mt-2 text-sm text-muted">No sections have been set up for this semester.</p>
      ) : (
        <dl className="mt-3 space-y-3">
          {years.map(([year, list]) => (
            <div key={year} className="flex flex-wrap items-center gap-2">
              <dt className="w-20 shrink-0 text-sm text-muted">{yearLabel(year)}</dt>
              {list.map((s) => {
                const active = s.id === selectedId;
                const n = counts.get(s.id) ?? 0;
                if (n === 0) {
                  return (
                    <dd key={s.id}>
                      <span className="flex min-h-[48px] min-w-[5.5rem] flex-col justify-center rounded-lg border border-dashed border-line-strong bg-paper px-3 py-1.5 leading-tight text-ink-soft">
                        <span className="text-sm font-bold">{s.code}</span>
                        <span className="text-xs text-muted">No classes yet</span>
                      </span>
                    </dd>
                  );
                }
                return (
                  <dd key={s.id}>
                    <Link
                      href={`/schedules?section=${encodeURIComponent(s.code)}`}
                      aria-current={active ? 'page' : undefined}
                      aria-label={`${s.code}, ${n} ${n === 1 ? 'class' : 'classes'} a week`}
                      className={`flex min-h-[48px] min-w-[5.5rem] flex-col justify-center rounded-lg border px-3 py-1.5 leading-tight ${
                        active
                          ? 'border-lagoon bg-lagoon text-white'
                          : 'border-line-strong bg-surface text-ink hover:border-lagoon hover:bg-lagoon-50 hover:text-lagoon'
                      }`}
                    >
                      <span className="text-sm font-bold">{s.code}</span>
                      <span className={`text-xs ${active ? 'text-white/90' : 'text-muted'}`}>
                        {n} {n === 1 ? 'class' : 'classes'}
                      </span>
                    </Link>
                  </dd>
                );
              })}
            </div>
          ))}
        </dl>
      )}
    </nav>
  );
}
