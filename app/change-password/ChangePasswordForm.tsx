'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface ChangePasswordFormProps {
  mustChange: boolean;
}

export function ChangePasswordForm({ mustChange }: ChangePasswordFormProps) {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Your password was not changed. Check the current password and try again.');
        setLoading(false);
        return;
      }

      setSuccess(true);
      setTimeout(() => {
        router.push('/');
        router.refresh();
      }, 1500);
    } catch {
      setError('Could not reach the server. Check your connection and try again.');
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div role="status" className="notice-success">
        <p className="font-semibold">Password changed.</p>
        <p className="mt-1 text-ink-soft">Taking you to the home page…</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div role="alert" className="notice-error">
          {error}
        </div>
      )}

      {!mustChange && (
        <div>
          <label htmlFor="current-password" className="label-field">
            Current password
          </label>
          <input
            id="current-password"
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="input-field"
            required
            autoComplete="current-password"
          />
        </div>
      )}

      <div>
        <label htmlFor="new-password" className="label-field">
          New password
        </label>
        <input
          id="new-password"
          aria-describedby="new-password-hint"
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          className="input-field"
          required
          minLength={8}
          autoComplete="new-password"
        />
        <p id="new-password-hint" className="hint">At least 8 characters.</p>
      </div>

      <div>
        <label htmlFor="confirm-password" className="label-field">
          Type the new password again
        </label>
        <input
          id="confirm-password"
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          className="input-field"
          required
          minLength={8}
          autoComplete="new-password"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="btn-primary w-full"
      >
        {loading ? 'Changing password…' : 'Change password'}
      </button>
    </form>
  );
}
