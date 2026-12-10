'use client'; // Error boundaries must be Client Components

import Link from 'next/link';
import { useEffect } from 'react';

export default function Error({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    // The digest matches the server log entry; never show the raw message.
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <div aria-hidden="true" className="building-band" />
      <main role="alert" className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-6 py-16">
        <Link href="/" className="sign-title text-2xl text-building-sign">
          TRAC BSIT
        </Link>
        <h1 className="sign-title mt-6 text-5xl text-ink sm:text-6xl">This page did not load</h1>
        <p className="mt-4 text-lg text-ink-soft">
          The server could not finish loading this page. Try again. If it keeps failing, tell the BSIT department
          {error.digest ? ' and give them this reference:' : '.'}
        </p>
        {error.digest && <p className="mt-3 font-semibold text-ink">{error.digest}</p>}
        <div className="mt-8 flex flex-wrap gap-3">
          <button type="button" onClick={() => retry()} className="btn-primary">
            Try again
          </button>
          <Link href="/" className="btn-secondary">
            Go to the home page
          </Link>
        </div>
      </main>
    </div>
  );
}
