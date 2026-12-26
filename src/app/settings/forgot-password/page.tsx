'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useRequireAnyAuth } from '@/contexts/useRequireAnyAuth';
import { useToast } from '@/contexts/ToastContext';
import PageHeader from '@/components/PageHeader';
import PasswordInput from '@/components/PasswordInput';

const field = 'w-full rounded-lg border border-line bg-mist px-3.5 py-3 text-sm text-fg placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-blue/40';
const button = 'w-full rounded-lg bg-blue py-3.5 text-sm font-semibold text-black disabled:opacity-50';

export default function SettingsForgotPasswordPage() {
  const { user, loading } = useRequireAnyAuth();
  const { forgotPassword, resetPassword } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  if (loading || !user) return <div className="min-h-screen bg-black" />;
  const email = user.email;

  async function send() {
    setError('');
    setBusy(true);
    try {
      await forgotPassword({ email });
      setSent(true);
      setWait(60);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not send the code');
    } finally {
      setBusy(false);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await resetPassword({ email, code, new_password: password });
      showToast('Password updated', 'success');
      router.push('/settings');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid or expired code');
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-black pb-24">
      <PageHeader title="Forgot password" backHref="/settings" />
      <div className="mx-auto max-w-2xl space-y-4 px-5 py-8">
        {error && <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-400">{error}</div>}
        <p className="break-words text-sm text-muted">
          {sent ? 'We sent a code to ' : 'We will send a code to '}<span className="text-fg">{email}</span>
        </p>
        {!sent ? (
          <button type="button" onClick={send} disabled={busy} className={button}>{busy ? 'Sending...' : 'Send code'}</button>
        ) : (
          <form onSubmit={save} className="space-y-4">
            <input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} inputMode="numeric" autoComplete="one-time-code" maxLength={6} required placeholder="6-digit code" className={field} />
            <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} placeholder="New password (min 8 characters)" className={field} />
            <button type="submit" disabled={busy || code.length < 6} className={button}>{busy ? 'Saving...' : 'Set new password'}</button>
            <button type="button" onClick={send} disabled={busy || wait > 0} className="w-full text-xs text-muted underline underline-offset-2 disabled:no-underline">
              {wait > 0 ? `Send again in ${wait}s` : 'Send a new code'}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
