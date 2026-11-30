import Link from 'next/link';
import type { ReactNode } from 'react';

/**
 * Teal title band at the top of every public page except the homepage, which
 * has its own photo hero. `width` matches the page's content column so the
 * title lines up with what follows. Prints as plain dark text on white.
 */
export function PageHero({
  title,
  lead,
  back,
  eyebrow,
  width = 'max-w-6xl',
  titleId,
}: {
  title: ReactNode;
  lead?: ReactNode;
  back?: { href: string; label: string };
  eyebrow?: ReactNode;
  width?: string;
  titleId?: string;
}) {
  return (
    <div className="bg-gradient-to-br from-lagoon-dark to-lagoon text-white print:bg-none print:text-ink">
      <div className={`mx-auto ${width} px-4 py-8 sm:px-6 sm:py-12`}>
        {back && (
          <Link
            href={back.href}
            className="text-sm font-semibold text-white/90 underline decoration-white/40 underline-offset-2 hover:decoration-white focus-visible:outline-white print:hidden"
          >
            {back.label}
          </Link>
        )}
        {eyebrow && <p className="text-sm text-white/90 print:text-ink-soft">{eyebrow}</p>}
        <h1
          id={titleId}
          className={`font-display text-3xl font-extrabold tracking-tight text-white sm:text-5xl print:text-ink ${
            back || eyebrow ? 'mt-2' : ''
          }`}
        >
          {title}
        </h1>
        {lead && (
          <div className="mt-3 max-w-prose text-lg text-white/90 print:text-ink-soft [&_a]:font-semibold [&_a]:text-white [&_a]:underline [&_a]:decoration-white/50 [&_a]:underline-offset-2">
            {lead}
          </div>
        )}
      </div>
    </div>
  );
}
