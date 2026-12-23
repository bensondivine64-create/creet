'use client';
// flow-v1

import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import type { ReactNode, HTMLAttributes, InputHTMLAttributes } from 'react';

function ArrowLeft() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 12H5M11 6l-6 6 6 6" />
    </svg>
  );
}

function Check({ size = 12, stroke = 3 }: { size?: number; stroke?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12.5l4.5 4.5L19 7" />
    </svg>
  );
}

export function FlowShell({
  step,
  total,
  title,
  subtitle,
  backHref,
  onBack,
  footer,
  children,
}: {
  step: number;
  total: number;
  title: string;
  subtitle?: string;
  backHref?: string;
  onBack?: () => void;
  footer: ReactNode;
  children: ReactNode;
}) {
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [step]);

  const pct = Math.round(((step + 1) / total) * 100);
  const backClass =
    'h-10 w-10 -ml-2 rounded-full flex items-center justify-center text-fg active:bg-white/10 transition-colors';

  return (
    <div ref={scroller} className="fixed inset-0 z-40 overflow-y-auto overscroll-contain bg-black">
      <div className="mx-auto flex min-h-full w-full max-w-md flex-col">
        <header className="sticky top-0 z-10 bg-black/85 px-5 pb-3 safe-top backdrop-blur-xl">
          <div className="grid h-12 grid-cols-3 items-center">
            {onBack ? (
              <button type="button" onClick={onBack} aria-label="Go back" className={backClass}>
                <ArrowLeft />
              </button>
            ) : backHref ? (
              <Link href={backHref} aria-label="Go back" className={backClass}>
                <ArrowLeft />
              </Link>
            ) : (
              <span />
            )}
            <span className="text-center font-display text-lg font-extrabold tracking-tight text-fg">CREET</span>
            <span className="text-right text-xs font-medium text-muted">
              Step {step + 1} of {total}
            </span>
          </div>
          <div
            className="h-[3px] overflow-hidden rounded-full bg-white/10"
            role="progressbar"
            aria-label="Progress"
            aria-valuemin={1}
            aria-valuemax={total}
            aria-valuenow={step + 1}
          >
            <div className="h-full rounded-full bg-white transition-[width] duration-300 ease-out" style={{ width: `${pct}%` }} />
          </div>
        </header>

        <main key={step} className="flex-1 animate-fade-in-up px-5 pb-8 pt-5">
          <h1 className="font-display text-[28px] font-extrabold leading-[1.15] tracking-tight text-fg">{title}</h1>
          {subtitle && <p className="mt-2 text-[15px] leading-relaxed text-muted">{subtitle}</p>}
          <div className="mt-6 space-y-4">{children}</div>
        </main>

        <footer
          className="sticky bottom-0 z-10 border-t border-white/5 bg-black/85 px-5 pt-3 backdrop-blur-xl"
          style={{ paddingBottom: 'calc(0.9rem + env(safe-area-inset-bottom))' }}
        >
          {footer}
        </footer>
      </div>
    </div>
  );
}

export function FlowButton({
  children,
  loading = false,
  disabled = false,
  type = 'submit',
  onClick,
  variant = 'primary',
}: {
  children: ReactNode;
  loading?: boolean;
  disabled?: boolean;
  type?: 'submit' | 'button';
  onClick?: () => void;
  variant?: 'primary' | 'secondary';
}) {
  const style =
    variant === 'primary'
      ? 'bg-white text-black'
      : 'border border-white/25 bg-transparent text-fg';
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={`ripple flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-[15px] font-bold transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 ${style}`}
    >
      {loading && <span className="h-4 w-4 animate-spin-fast rounded-full border-2 border-black/30 border-t-black" />}
      {children}
    </button>
  );
}

export function FlowError({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="flex items-start gap-2.5 rounded-2xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-sm text-red-300">
      <svg className="mt-0.5 shrink-0" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8v5M12 16.5h.01" />
      </svg>
      <span>{children}</span>
    </div>
  );
}

export function GroupLabel({ children, hint }: { children: ReactNode; hint?: string }) {
  return (
    <div className="pt-1">
      <p className="text-[15px] font-semibold text-fg">{children}</p>
      {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function GroupError({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return <p className="px-1 text-xs text-red-400">{children}</p>;
}

type InputModeT = HTMLAttributes<HTMLInputElement>['inputMode'];
type EnterKeyT = InputHTMLAttributes<HTMLInputElement>['enterKeyHint'];

export function FloatField({
  label,
  value,
  onChange,
  type = 'text',
  name,
  error,
  valid,
  hint,
  maxLength,
  showCounter,
  multiline,
  rows = 3,
  floated,
  secret,
  autoComplete,
  inputMode,
  autoFocus,
  autoCapitalize,
  spellCheck,
  enterKeyHint,
  onBlur,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  name?: string;
  error?: string;
  valid?: boolean;
  hint?: string;
  maxLength?: number;
  showCounter?: boolean;
  multiline?: boolean;
  rows?: number;
  floated?: boolean;
  secret?: boolean;
  autoComplete?: string;
  inputMode?: InputModeT;
  autoFocus?: boolean;
  autoCapitalize?: string;
  spellCheck?: boolean;
  enterKeyHint?: EnterKeyT;
  onBlur?: () => void;
}) {
  const id = useId();
  const [focused, setFocused] = useState(false);
  const [reveal, setReveal] = useState(false);

  const message = error || hint;
  const inputType = secret ? (reveal ? 'text' : 'password') : type;
  const border = error
    ? 'border-red-400/70'
    : focused
      ? 'border-white/70 ring-1 ring-white/30'
      : 'border-white/15';

  const labelClass = floated
    ? 'top-2.5 text-[11px]'
    : multiline
      ? 'top-2.5 text-[11px] peer-placeholder-shown:top-4 peer-placeholder-shown:text-base peer-focus:top-2.5 peer-focus:text-[11px]'
      : 'top-2.5 text-[11px] peer-placeholder-shown:top-[1.15rem] peer-placeholder-shown:text-base peer-focus:top-2.5 peer-focus:text-[11px]';

  const hasRight = !!(secret || (valid && !error));
  const fieldClass = `peer block w-full bg-transparent px-4 pb-2 pt-6 text-base text-fg outline-none ${hasRight ? 'pr-16' : ''}`;

  const common = {
    id,
    value,
    name,
    placeholder: ' ',
    maxLength,
    autoFocus,
    autoComplete,
    spellCheck,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': message ? `${id}-msg` : undefined,
    onFocus: () => setFocused(true),
    onBlur: () => {
      setFocused(false);
      onBlur?.();
    },
  };

  return (
    <div>
      <div className={`relative rounded-xl border bg-black transition-colors ${border}`}>
        {multiline ? (
          <textarea {...common} rows={rows} onChange={(e) => onChange(e.target.value)} className={`${fieldClass} resize-none`} />
        ) : (
          <input
            {...common}
            type={inputType}
            inputMode={inputMode}
            enterKeyHint={enterKeyHint}
            autoCapitalize={autoCapitalize}
            onChange={(e) => onChange(e.target.value)}
            className={fieldClass}
          />
        )}
        <label
          htmlFor={id}
          className={`pointer-events-none absolute left-4 origin-left text-muted transition-all duration-150 peer-focus:text-fg ${labelClass}`}
        >
          {label}
        </label>

        {secret && (
          <button
            type="button"
            onClick={() => setReveal((r) => !r)}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full px-2 py-1 text-xs font-semibold text-fg/70 active:bg-white/10"
          >
            {reveal ? 'Hide' : 'Show'}
          </button>
        )}
        {!secret && valid && !error && (
          <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-green-400" aria-hidden="true">
            <Check size={16} stroke={2.6} />
          </span>
        )}
      </div>

      {(message || (showCounter && maxLength)) && (
        <div className="mt-1.5 flex items-start justify-between gap-3 px-1">
          <p id={`${id}-msg`} className={`text-xs ${error ? 'text-red-400' : 'text-muted'}`}>
            {message}
          </p>
          {showCounter && maxLength ? (
            <span className="shrink-0 text-xs text-muted">
              {value.length}/{maxLength}
            </span>
          ) : null}
        </div>
      )}
    </div>
  );
}

export function OptionCard({
  selected,
  onClick,
  title,
  desc,
  multi,
}: {
  selected: boolean;
  onClick: () => void;
  title: string;
  desc?: string;
  multi?: boolean;
}) {
  return (
    <button
      type="button"
      role={multi ? 'checkbox' : 'radio'}
      aria-checked={selected}
      onClick={onClick}
      className={`ripple flex w-full items-center gap-3 rounded-2xl border px-4 py-3.5 text-left transition-all duration-150 active:scale-[0.98] ${
        selected ? 'border-white bg-white/[0.08] ring-1 ring-white/50' : 'border-white/15 bg-mist hover:border-white/30'
      }`}
    >
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold text-fg">{title}</span>
        {desc && <span className="mt-0.5 block text-xs leading-snug text-muted">{desc}</span>}
      </span>
      <span
        className={`flex h-5 w-5 shrink-0 items-center justify-center border transition-colors ${
          multi ? 'rounded-md' : 'rounded-full'
        } ${selected ? 'border-white bg-white text-black' : 'border-white/30'}`}
      >
        {selected && <Check size={12} stroke={3.2} />}
      </span>
    </button>
  );
}

export function Chip({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={selected}
      onClick={onClick}
      className={`ripple inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-semibold transition-all active:scale-95 ${
        selected ? 'border-white bg-white text-black' : 'border-white/15 bg-mist text-fg/80 hover:border-white/30'
      }`}
    >
      {selected && <Check size={13} stroke={3} />}
      {children}
    </button>
  );
}

const LEVELS = [
  { label: 'Too short', bar: 'bg-red-400', text: 'text-red-400' },
  { label: 'Weak', bar: 'bg-amber-400', text: 'text-amber-400' },
  { label: 'Good', bar: 'bg-lime-400', text: 'text-lime-400' },
  { label: 'Strong', bar: 'bg-green-500', text: 'text-green-500' },
];

export function StrengthMeter({ value }: { value: string }) {
  if (!value) return null;
  let score = 0;
  if (value.length >= 8) score++;
  if (value.length >= 12) score++;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score++;
  if (/\d/.test(value)) score++;
  if (/[^A-Za-z0-9]/.test(value)) score++;
  const idx = value.length < 8 ? 0 : score <= 2 ? 1 : score === 3 ? 2 : 3;
  const level = LEVELS[idx];
  const missing = 8 - value.length;
  return (
    <div className="px-1" aria-live="polite">
      <div className="flex gap-1">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={`h-1 flex-1 rounded-full transition-colors ${i <= idx ? level.bar : 'bg-white/10'}`} />
        ))}
      </div>
      <p className={`mt-1.5 text-xs ${level.text}`}>
        {level.label}
        {missing > 0 ? ` · ${missing} more character${missing === 1 ? '' : 's'}` : ''}
      </p>
    </div>
  );
}
