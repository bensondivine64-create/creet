'use client';
// flow-v1

import DobField from '@/components/DobField';
import { useEffect, useState } from 'react';
import { apiCall, ApiError } from '@/lib/api';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { Role } from '@/types/auth';
import Recaptcha from '@/components/Recaptcha';
import GoogleButton from '@/components/GoogleButton';
import LoadingOverlay from '@/components/LoadingOverlay';
import { FlowShell, FloatField, FlowButton, FlowError, Chip, StrengthMeter } from '@/components/FlowUI';

type Field = 'full_name' | 'username' | 'date_of_birth' | 'phone_number' | 'email' | 'password';

type FormState = {
  full_name: string;
  username: string;
  date_of_birth: string;
  phone_number: string;
  email: string;
  password: string;
  referral_source: string;
};

const EMPTY: FormState = {
  full_name: '',
  username: '',
  date_of_birth: '',
  phone_number: '',
  email: '',
  password: '',
  referral_source: '',
};

const REFERRAL_SOURCES = ['Friend or family', 'Social media', 'Search engine', 'Advertisement', 'Other'];
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const TOTAL = 4;

const TAGLINES: Record<Role, string> = {
  buyer: 'Find talent and products you can trust.',
  freelancer: 'Offer your skills and get hired.',
  vendor: 'Reach buyers and grow your store.',
};

const STEP_FIELDS: Field[][] = [
  ['full_name', 'username'],
  ['date_of_birth', 'phone_number'],
  ['email', 'password'],
  [],
];

const TITLES = ['Create your account', 'A bit about you', 'Secure your account', 'Almost done'];

const SUBTITLES = [
  '',
  "We use this to keep CREET safe. It won't be shown on your profile.",
  "Use an email you can open. We'll send you a code to verify it.",
  'One last thing before we verify your email.',
];

export default function SignupFlow({ role }: { role: Role }) {
  const { signup, loginWithGoogle } = useAuth();
  const router = useRouter();
  const draftKey = `creet_signup_draft_${role}`;

  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [agreed, setAgreed] = useState(false);
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaKey, setCaptchaKey] = useState(0);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(draftKey);
      if (raw) {
        const d = JSON.parse(raw);
        if (d && typeof d === 'object') {
          setForm((f) => ({ ...f, ...(d.form || {}), password: '' }));
          if (typeof d.step === 'number') setStep(Math.min(Math.max(d.step, 0), TOTAL - 1));
        }
      }
    } catch {
      // ignore a broken draft
    }
    setHydrated(true);
  }, [draftKey]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      sessionStorage.setItem(draftKey, JSON.stringify({ form: { ...form, password: '' }, step }));
    } catch {
      // storage unavailable
    }
  }, [form, step, hydrated, draftKey]);

  function set<K extends keyof FormState>(key: K) {
    return (v: string) => setForm((f) => ({ ...f, [key]: v }));
  }

  const dob = form.date_of_birth;
  const dobBad =
    !!dob && (Number.isNaN(Date.parse(dob)) || new Date(dob) > new Date() || new Date(dob).getFullYear() < 1900);

  const errors: Record<Field, string> = {
    full_name: form.full_name.trim().length < 2 ? 'Enter your full name' : '',
    username: /^[a-z0-9_]{3,20}$/.test(form.username)
      ? ''
      : form.username.length < 3
        ? 'Use at least 3 characters'
        : 'Letters, numbers and underscores only',
    date_of_birth: !dob ? 'Enter your date of birth' : dobBad ? 'Enter a valid date of birth' : '',
    phone_number: form.phone_number.replace(/\D/g, '').length < 7 ? 'Enter a valid phone number' : '',
    email: EMAIL_RE.test(form.email.trim()) ? '' : 'Enter a valid email address',
    password: form.password.length < 8 ? 'Use at least 8 characters' : '',
  };

  const showErr = (f: Field) => (touched[f] ? errors[f] : '');
  const isOk = (f: Field) => !!form[f] && !errors[f];
  const touch = (f: Field) => setTouched((t) => ({ ...t, [f]: true }));

  function next() {
    const fields = STEP_FIELDS[step];
    if (fields.some((f) => errors[f])) {
      const all: Partial<Record<Field, boolean>> = {};
      fields.forEach((f) => {
        all[f] = true;
      });
      setTouched((t) => ({ ...t, ...all }));
      return;
    }
    setError('');
    setStep((s) => s + 1);
  }

  // on a weak network, say that we are still working
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!loading) {
      setSlow(false);
      return;
    }
    const t = setTimeout(() => setSlow(true), 12_000);
    return () => clearTimeout(t);
  }, [loading]);

  async function wasCreated() {
    for (let i = 0; i < 4; i++) {
      await new Promise((r) => setTimeout(r, 4000));
      try {
        const res = await apiCall<{ created: boolean }>('/auth/signup-check', {
          method: 'POST',
          body: { email: form.email.trim(), password: form.password },
          auth: false,
          timeoutMs: 15_000,
        });
        if (res.created) return true;
      } catch {
        // still no connection
      }
    }
    return false;
  }

  async function submit() {
    if (!agreed || !captchaToken) return;
    setError('');
    setLoading(true);
    try {
      const res = await signup({
        ...form,
        email: form.email.trim(),
        full_name: form.full_name.trim(),
        phone_number: form.phone_number.trim(),
        role,
        recaptcha_token: captchaToken,
      });
      try {
        sessionStorage.removeItem(draftKey);
      } catch {
        // storage unavailable
      }
      router.push(`/verify?email=${encodeURIComponent(res.email)}`);
    } catch (err) {
      // the account may have been made even though the reply never reached this phone
      if (err instanceof ApiError && (err.status === 0 || err.status >= 500) && (await wasCreated())) {
        router.push(`/verify?email=${encodeURIComponent(form.email.trim().toLowerCase())}`);
        return;
      }
      const msg = err instanceof Error ? err.message : 'Something went wrong. Please try again.';
      setError(msg);
      const m = msg.toLowerCase();
      if (m.includes('username')) setStep(0);
      else if (m.includes('phone') || m.includes('birth')) setStep(1);
      else if (m.includes('email') || m.includes('password')) setStep(2);
      setCaptchaToken('');
      setCaptchaKey((k) => k + 1);
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle(credential: string) {
    setError('');
    setLoading(true);
    try {
      const res = await loginWithGoogle(credential, role);
      router.push(res.user.profile_completed ? '/browse' : '/create-profile');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
      setLoading(false);
    }
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (step < TOTAL - 1) next();
    else submit();
  }

  const last = step === TOTAL - 1;
  const canSubmit = agreed && captchaToken.length > 0;
  const subtitle = step === 0 ? TAGLINES[role] : SUBTITLES[step];

  return (
    <form onSubmit={onSubmit} noValidate>
      {loading && <LoadingOverlay label={slow ? 'Your network is slow. Still trying...' : last ? 'Creating your account...' : 'Please wait...'} />}

      <FlowShell
        step={step}
        total={TOTAL}
        title={TITLES[step]}
        subtitle={subtitle}
        backHref={step === 0 ? '/' : undefined}
        onBack={
          step > 0
            ? () => {
                setError('');
                setStep((s) => s - 1);
              }
            : undefined
        }
        footer={
          <>
            <FlowButton loading={loading} disabled={last && !canSubmit}>
              {last ? 'Create account' : 'Next'}
            </FlowButton>
            {step === 0 && (
              <p className="mt-3 text-center text-[13px] text-muted">
                Already have an account?{' '}
                <Link href="/login" className="font-semibold text-fg">
                  Log in
                </Link>
              </p>
            )}
            {last && !canSubmit && (
              <p className="mt-2.5 text-center text-xs text-muted">
                {!agreed ? 'Agree to the Terms to continue' : 'Complete the verification above'}
              </p>
            )}
          </>
        }
      >
        {error && <FlowError>{error}</FlowError>}

        {step === 0 && (
          <>
            <GoogleButton onCredential={handleGoogle} />
            <div className="flex items-center gap-3 py-1">
              <div className="h-px flex-1 bg-white/10" />
              <span className="text-xs text-muted">or sign up with email</span>
              <div className="h-px flex-1 bg-white/10" />
            </div>
            <FloatField
              label="Full name"
              name="name"
              value={form.full_name}
              onChange={set('full_name')}
              onBlur={() => touch('full_name')}
              error={showErr('full_name')}
              valid={isOk('full_name')}
              autoComplete="name"
              enterKeyHint="next"
            />
            <FloatField
              label="Username"
              name="username"
              value={form.username}
              onChange={(v) => set('username')(v.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20))}
              onBlur={() => touch('username')}
              error={showErr('username')}
              valid={isOk('username')}
              hint={`creet.name.ng/u/${form.username || 'username'}`}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="next"
            />
          </>
        )}

        {step === 1 && (
          <>
            <DobField value={form.date_of_birth} onChange={set('date_of_birth')} onBlur={() => touch('date_of_birth')} error={showErr('date_of_birth')} />
            <FloatField
              label="Phone number"
              name="tel"
              type="tel"
              value={form.phone_number}
              onChange={(v) => set('phone_number')(v.replace(/[^\d+\s-]/g, '').slice(0, 20))}
              onBlur={() => touch('phone_number')}
              error={showErr('phone_number')}
              valid={isOk('phone_number')}
              hint="e.g. 08012345678"
              autoComplete="tel"
              inputMode="tel"
              enterKeyHint="next"
            />
          </>
        )}

        {step === 2 && (
          <>
            <FloatField
              label="Email"
              name="email"
              type="email"
              value={form.email}
              onChange={set('email')}
              onBlur={() => touch('email')}
              error={showErr('email')}
              valid={isOk('email')}
              autoComplete="email"
              inputMode="email"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="next"
              autoFocus
            />
            <FloatField
              label="Password"
              name="new-password"
              secret
              value={form.password}
              onChange={set('password')}
              onBlur={() => touch('password')}
              error={showErr('password')}
              autoComplete="new-password"
              enterKeyHint="next"
            />
            <StrengthMeter value={form.password} />
          </>
        )}

        {step === 3 && (
          <>
            <div>
              <p className="text-[15px] font-semibold text-fg">
                How did you hear about CREET? <span className="font-normal text-muted">(optional)</span>
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {REFERRAL_SOURCES.map((src) => (
                  <Chip
                    key={src}
                    selected={form.referral_source === src}
                    onClick={() => set('referral_source')(form.referral_source === src ? '' : src)}
                  >
                    {src}
                  </Chip>
                ))}
              </div>
            </div>

            <Recaptcha key={captchaKey} onVerify={setCaptchaToken} onExpire={() => setCaptchaToken('')} />

            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-white/15 bg-mist p-3.5">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 accent-white"
              />
              <span className="text-sm leading-relaxed text-fg/70">
                I agree to the{' '}
                <Link href="/terms" target="_blank" className="font-semibold text-fg underline underline-offset-2">
                  Terms of Service
                </Link>{' '}
                and{' '}
                <Link href="/privacy" target="_blank" className="font-semibold text-fg underline underline-offset-2">
                  Privacy Policy
                </Link>
                .
              </span>
            </label>
          </>
        )}
      </FlowShell>
    </form>
  );
}
