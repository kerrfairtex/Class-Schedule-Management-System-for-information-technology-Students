import { getDb } from '@/lib/persistence/db';
import { PageHero } from '@/components/public/PageHero';
import { PublicHeader } from '@/components/public/PublicHeader';
import { PublicFooter } from '@/components/public/PublicFooter';
import { PrintButton } from '@/components/public/PrintButton';
import { PrintHeader } from '@/components/PrintHeader';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Academic calendar — TRAC BSIT CSMS',
};

export default async function AcademicCalendarPage() {
  const db = await getDb();
  const years = await db
    .prepare(
      `SELECT id, label, start_date, end_date, is_active
       FROM academic_years
       ORDER BY id DESC`
    )
    .all() as Array<{
      id: number;
      label: string;
      start_date: string | null;
      end_date: string | null;
      is_active: number;
    }>;

  return (
    <div className="min-h-screen">
      <PublicHeader active="/academic-calendar" />
      <main>
        <div className="print:hidden">
          <PageHero
            width="max-w-4xl"
            title="Academic calendar"
            lead="Academic years and semesters. Only one semester is current at a time."
          />
        </div>
        <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
          {years.length > 0 && (
            <>
              <div className="mb-4 flex justify-end">
                <PrintButton label="Print calendar" />
              </div>
              {/* On paper: the same facts as the list, as a ruled table. */}
              <div className="hidden print:block">
                <PrintHeader title="Academic calendar" subtitle="Academic years" />
                <table className="data-table class-list">
                  <caption className="sr-only">Academic years</caption>
                  <thead>
                    <tr>
                      <th scope="col">Academic year</th>
                      <th scope="col">Start</th>
                      <th scope="col">End</th>
                      <th scope="col">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {years.map((y) => (
                      <tr key={y.id}>
                        <td className="font-bold">{y.label}</td>
                        <td>{y.start_date ?? '–'}</td>
                        <td>{y.end_date ?? '–'}</td>
                        <td>{y.is_active === 1 ? 'Current' : 'Inactive'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
          <div className="space-y-3 print:hidden">
            {years.map((y) => (
              <article
                key={y.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface p-4 shadow-card"
              >
                <div>
                  <h2 className="text-lg font-semibold">
                    Academic Year {y.label}
                  </h2>
                  {y.start_date && y.end_date && (
                    <p className="text-sm text-muted">
                      {y.start_date} to {y.end_date}
                    </p>
                  )}
                </div>
                {y.is_active === 1 ? (
                  <span className="rounded-full border border-seagrass/40 bg-seagrass-50 px-3 py-1 text-xs text-seagrass">
                    Current
                  </span>
                ) : (
                  <span className="rounded-full border border-line px-3 py-1 text-xs text-muted">
                    Inactive
                  </span>
                )}
              </article>
            ))}
            {years.length === 0 && <p className="text-muted">No academic years defined.</p>}
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}