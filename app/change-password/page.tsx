import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/modules/mod-01-auth/session';
import { ChangePasswordForm } from './ChangePasswordForm';

export const dynamic = 'force-dynamic';

export default async function ChangePasswordPage() {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-paper px-4 py-10">
      <div className="w-full max-w-md overflow-hidden rounded-xl border border-line bg-surface shadow-card">
        <div aria-hidden="true" className="building-band" />
        <div className="p-6 sm:p-8">
          <Link href="/" className="sign-title text-3xl text-building-sign">
            TRAC BSIT
          </Link>
          <h1 className="mt-5 text-2xl font-bold">Change password</h1>
          <p className="mt-1 mb-6 text-sm text-ink-soft">
            {session.mustChangePassword
              ? 'Choose a new password before you continue.'
              : 'Enter your current password, then choose a new one.'}
          </p>
          <ChangePasswordForm mustChange={session.mustChangePassword ?? false} />
          {!session.mustChangePassword && (
            <p className="mt-6 text-sm">
              <Link href={session.role === 'admin' ? '/admin/dashboard' : '/faculty/dashboard'} className="link">
                Back to your dashboard
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
