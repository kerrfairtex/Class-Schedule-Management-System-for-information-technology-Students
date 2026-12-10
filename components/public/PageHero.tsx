import Link from 'next/link';
import type { ReactNode } from 'react';

/**
 * Title block at the top of every public page except the homepage, which has
 * its own photo hero. Condensed title on paper, closed by the IT Building's
 * floor band. `width` matches the page's content column so the title lines up
 * with what follows.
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
    <div className="bg-paper-2">
      <div className={`mx-auto ${width} px-4 pb-8 pt-8 sm:px-6 sm:pb-10 sm:pt-12`}>
        {back && (
          <Link href={back.href} className="link text-sm print:hidden">
            {back.label}
          </Link>
        )}
        {eyebrow && <p className="text-sm text-ink-soft">{eyebrow}</p>}
        <h1
          id={titleId}
          className={`sign-title text-4xl text-building-sign sm:text-6xl print:text-ink ${back || eyebrow ? 'mt-2' : ''}`}
        >
          {title}
        </h1>
        {lead && (
          <div className="mt-4 max-w-prose text-lg text-ink-soft [&_a]:font-semibold [&_a]:text-lagoon [&_a]:underline [&_a]:decoration-lagoon/30 [&_a]:underline-offset-2 hover:[&_a]:decoration-lagoon">
            {lead}
          </div>
        )}
      </div>
      <div aria-hidden="true" className="building-band" />
    </div>
  );
}
