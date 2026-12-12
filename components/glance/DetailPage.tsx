'use client';
import { useMemo, useState, type ReactNode } from 'react';
import { PageHero } from '@/components/public/PageHero';
import { PublicHeader } from '@/components/public/PublicHeader';
import { PublicFooter } from '@/components/public/PublicFooter';
import { PrintButton } from '@/components/public/PrintButton';

export type Item = { id: string | number; title: string; meta: string; tag?: string };

export default function DetailPage({ title, subtitle, items, emptyText = 'Nothing here yet.', active, print }: {
  title: string; subtitle: string; items: Item[]; emptyText?: string;
  /** Public nav entry to highlight, e.g. '/courses'. */
  active?: string;
  /** What goes on paper instead of the searchable list, with the label of its print button. */
  print?: { label: string; content: ReactNode };
}) {
  const [q, setQ] = useState('');

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? items.filter(i => `${i.title} ${i.meta} ${i.tag ?? ''}`.toLowerCase().includes(s)) : items;
  }, [q, items]);

  return (
    <div className="min-h-screen">
      <PublicHeader active={active} />
      <main>
        <div className={print ? 'print:hidden' : undefined}>
          <PageHero width="max-w-4xl" eyebrow={`${items.length} listed`} title={title} lead={subtitle} />
        </div>
        {print && <div className="hidden print:block">{print.content}</div>}
        <div className={`mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10 ${print ? 'print:hidden' : ''}`}>
          {print && items.length > 0 && (
            <div className="mb-4 flex justify-end">
              <PrintButton label={print.label} />
            </div>
          )}
          <input
            value={q}
            onChange={e => setQ(e.target.value)}
            placeholder={`Search ${title.toLowerCase()}`}
            aria-label={`Search ${title}`}
            className="mb-4 w-full rounded-lg border border-line bg-surface px-4 py-3 text-base text-ink placeholder:text-muted focus:outline focus:outline-2 focus:outline-lagoon"
          />
          {shown.length === 0 ? (
            <div className="rounded-xl border border-line bg-surface p-8 text-center text-muted shadow-card">
              {items.length === 0 ? emptyText : `No match for “${q}”. Try a shorter search.`}
            </div>
          ) : (
            <ul className="space-y-3">
              {shown.map(i => (
                <li key={i.id} className="flex items-center justify-between gap-4 rounded-xl border border-line bg-surface p-4 shadow-card">
                  <div className="min-w-0">
                    <p className="font-semibold">{i.title}</p>
                    <p className="text-sm text-muted">{i.meta}</p>
                  </div>
                  {i.tag && (
                    <span className="shrink-0 rounded-full border border-lagoon/40 px-3 py-0.5 text-xs text-lagoon">
                      {i.tag}
                    </span>
                  )}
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
