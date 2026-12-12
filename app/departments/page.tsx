import DetailPage, { Item } from '@/components/glance/DetailPage';
import { PrintHeader } from '@/components/PrintHeader';
import { getDb } from '@/lib/persistence/db';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Academic departments — TRAC BSIT CSMS' };

export default async function Page() {
  const db = await getDb();
  const rows = (await db
    .prepare(
      `SELECT d.id, d.code, d.name,
              (SELECT COUNT(*) FROM faculty f WHERE f.department_id = d.id) AS faculty_count
       FROM departments d
       ORDER BY d.code`
    )
    .all()) as Array<{ id: number; code: string; name: string; faculty_count: number | string }>;

  const items: Item[] = rows.map(r => ({
    id: r.id,
    title: `${r.code} ${r.name}`,
    meta: `${Number(r.faculty_count)} faculty`,
  }));
  // On paper: the same facts as the list (no faculty names), as a ruled table.
  const totalFaculty = rows.reduce((sum, r) => sum + Number(r.faculty_count), 0);
  const printContent = (
    <div>
      <PrintHeader title="Academic departments" subtitle="Departments under TRAC BSIT" />
      <table className="data-table class-list">
        <caption className="sr-only">Academic departments</caption>
        <thead>
          <tr>
            <th scope="col">Code</th>
            <th scope="col">Department</th>
            <th scope="col" className="text-right">Faculty</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="whitespace-nowrap font-bold">{r.code}</td>
              <td>{r.name}</td>
              <td className="text-right">{Number(r.faculty_count)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" colSpan={2} className="text-right">Total faculty</th>
            <td className="text-right font-bold">{totalFaculty}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );

  return (
    <DetailPage
      title="Academic departments"
      subtitle="Departments under TRAC BSIT"
      items={items}
      print={{ label: 'Print departments', content: printContent }}
    />
  );
}
