import Link from 'next/link';

export const metadata = { title: 'Page not found — TRAC BSIT CSMS' };

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <div aria-hidden="true" className="building-band" />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-6 py-16">
        <Link href="/" className="sign-title text-2xl text-building-sign">
          TRAC BSIT
        </Link>
        <h1 className="sign-title mt-6 text-5xl text-ink sm:text-6xl">This page does not exist</h1>
        <p className="mt-4 text-lg text-ink-soft">
          The address may be mistyped, or the page has moved. Class timetables for every section are on the schedules
          page.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/schedules" className="btn-primary">
            Find your class schedule
          </Link>
          <Link href="/" className="btn-secondary">
            Go to the home page
          </Link>
        </div>
      </main>
    </div>
  );
}
