'use client';

import { useEffect, useState } from 'react';
import { parseTime } from '@/lib/time';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { ApiError } from '@/lib/api';
import Recaptcha from '@/components/Recaptcha';
import GoogleButton from '@/components/GoogleButton';
import LoadingOverlay from '@/components/LoadingOverlay';
import PasswordInput from '@/components/PasswordInput';

export default function LoginPage() {
  const { login, loginWithGoogle, resendOtp } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ email: '', password: '' });
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaKey, setCaptchaKey] = useState(0);
  const [error, setError] = useState('');
  const [suspended, setSuspended] = useState<{ until?: string | null; reason?: string | null } | null>(null);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('creet_suspended');
      if (!raw) return;
      sessionStorage.removeItem('creet_suspended');
      setSuspended(JSON.parse(raw));
    } catch {
      // storage unavailable
    }
  }, []);
  const [loading, setLoading] = useState(false);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function routeAfterAuth(user: { profile_completed: boolean; role: string }) {
    if (!user.profile_completed) {
      router.push('/create-profile');
    } else {
      router.push('/browse');
    }
  }

  function handleAuthError(err: unknown) {
    if (err instanceof ApiError && err.errorCode === 'account_suspended') {
      setSuspended(err.data || {});
      setLoading(false);
      return;
    }
    setError(err instanceof Error ? err.message : 'Something went wrong');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await login({ ...form, email: form.email.trim(), recaptcha_token: captchaToken });
      routeAfterAuth(res.user);
    } catch (err) {
      if (err instanceof Error && err.message.toLowerCase().includes('not verified')) {
        const email = form.email.trim();
        resendOtp(email).catch(() => {});
        router.push(`/verify?email=${encodeURIComponent(email)}`);
        return;
      }
      handleAuthError(err);
      // the security check works only once, so give a new one
      setCaptchaToken('');
      setCaptchaKey((k) => k + 1);
      setLoading(false);
    }
  }

  async function handleGoogle(credential: string) {
    setError('');
    setLoading(true);
    try {
      const res = await loginWithGoogle(credential);
      routeAfterAuth(res.user);
    } catch (err) {
      if (err instanceof ApiError && err.errorCode === 'account_suspended') {
        setSuspended(err.data || {});
        setLoading(false);
        return;
      }
      const message = err instanceof Error ? err.message : 'Something went wrong';
      if (message.toLowerCase().includes('choose an account type')) {
        router.push('/');
      } else {
        setError(message);
      }
      setLoading(false);
    }
  }

  if (suspended) {
    return (
      <div className="fixed inset-0 z-50 bg-black flex flex-col items-center justify-center px-8 text-center">
        <div className="h-16 w-16 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center mb-5">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#f87171" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m0 4.5h.008M4.93 4.93l14.14 14.14M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <h1 className="font-display text-xl font-bold text-fg mb-2">This account has been suspended</h1>
        <p className="text-sm text-muted max-w-xs leading-relaxed">
          {suspended.until
            ? `You can log in again after ${parseTime(suspended.until).toLocaleString()}.`
            : 'This suspension has no end date.'}
        </p>
        {suspended.reason && <p className="mt-3 max-w-xs text-sm text-fg">Reason: {suspended.reason}</p>}
        <p className="mt-3 max-w-xs text-xs text-muted">
          If you think this is a mistake, email hello@creet.name.ng.
        </p>
        <button
          onClick={() => setSuspended(null)}
          className="mt-8 text-sm text-fg underline underline-offset-2"
        >
          Back to login
        </button>
      </div>
    );
  }

  return (
    <div>
      {loading && <LoadingOverlay label="Logging in..." />}

      <h1 className="font-display text-2xl font-bold text-fg mb-1.5">Log in to CREET</h1>
      <p className="text-sm text-muted mb-7">Welcome back.</p>

      {error && (
        <div className="mb-5 text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3.5 py-2.5">
          {error}
        </div>
      )}

      <GoogleButton onCredential={handleGoogle} />

      <div className="flex items-center gap-3 my-6">
        <div className="h-px bg-line flex-1" />
        <span className="text-xs text-muted">or</span>
        <div className="h-px bg-line flex-1" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-sm font-medium text-fg/70 mb-1.5">Email</label>
          <input
            type="email"
            name="email"
            value={form.email}
            onChange={handleChange}
            required
            autoComplete="email"
            placeholder="you@example.com"
            className="w-full rounded-lg border border-line bg-black px-3.5 py-3 text-sm text-fg placeholder:text-muted/50 focus:outline-none focus:ring-2 focus:ring-blue/40 focus:border-blue/50 transition-colors"
          />
        </div>
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-sm font-medium text-fg/70">Password</label>
            <Link href="/forgot-password" className="text-xs text-fg/70 hover:text-fg underline underline-offset-2 transition-colors">
              Forgot password?
            </Link>
          </div>
          <PasswordInput
            name="password"
            value={form.password}
            onChange={handleChange}
            required
            autoComplete="current-password"
            placeholder="••••••••"
            className="w-full rounded-lg border border-line bg-black px-3.5 py-3 text-sm text-fg placeholder:text-muted/50 focus:outline-none focus:ring-2 focus:ring-blue/40 focus:border-blue/50 transition-colors"
          />
        </div>

        <Recaptcha key={captchaKey} onVerify={setCaptchaToken} onExpire={() => setCaptchaToken('')} />

        <button
          type="submit"
          disabled={loading || !captchaToken}
          className="ripple btn-elevated w-full bg-blue disabled:opacity-40 active:scale-[0.98] transition-transform text-black text-sm font-semibold rounded-xl py-3.5"
        >
          Log in
        </button>
        {!captchaToken && <p className="text-center text-xs text-muted">Tick the security box above to continue.</p>}
      </form>

      <p className="text-sm text-muted text-center mt-7">
        New here?{' '}
        <Link href="/" className="text-fg font-medium underline underline-offset-2">
          Choose an account type
        </Link>
      </p>
    </div>
  );
}
