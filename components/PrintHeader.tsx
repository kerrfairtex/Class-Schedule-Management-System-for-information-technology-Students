import { ORGANIZATION } from '@/lib/domain/constants';

/** Letterhead shown only on paper: college, program, then what is printed. */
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
    <div className="mb-4 hidden border-b-2 border-line pb-4 text-center print:block">
      <p className="text-base font-bold text-ink">{ORGANIZATION.college}</p>
      <p className="text-sm text-ink-soft">{ORGANIZATION.department}</p>
      <p className="mt-2 text-lg font-bold uppercase tracking-wide text-ink">{title}</p>
      {subtitle && <p className="text-sm text-ink-soft">{subtitle}</p>}
      {name && <p className="text-sm text-ink-soft">{name}</p>}
    </div>
  );
}
