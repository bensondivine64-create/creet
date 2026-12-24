'use client';

import { ReactNode, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { getBranding } from '@/lib/branding';

export function AdminLogo({ url, size = 36 }: { url?: string | null; size?: number }) {
  const [logo, setLogo] = useState<string | null>(url ?? null);
  useEffect(() => {
    if (url !== undefined) { setLogo(url); return; }
    getBranding().then((r) => setLogo(r.logo_url)).catch(() => {});
  }, [url]);
  return (
    <span className="shrink-0 overflow-hidden rounded-xl bg-blue text-black flex items-center justify-center font-display font-extrabold" style={{ width: size, height: size, fontSize: size / 2 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {logo ? <img src={logo} alt="Logo" className="h-full w-full object-cover" /> : 'C'}
    </span>
  );
}

export function AdminScreen({ title, subtitle, back, right, children }: { title: string; subtitle?: string; back?: string; right?: ReactNode; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-paper pb-28">
      <header className="sticky top-0 z-30 bg-black/90 backdrop-blur-xl safe-top border-b border-line">
        <div className="mx-auto flex max-w-2xl items-center gap-3 px-5 py-3">
          {back && <Link href={back} aria-label="Back" className="-ml-2 h-10 w-10 rounded-full flex items-center justify-center text-xl text-fg">←</Link>}
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-[22px] font-extrabold tracking-tight text-fg truncate">{title}</h1>
            {subtitle && <p className="text-xs text-muted truncate">{subtitle}</p>}
          </div>
          {right}
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-5 py-5">{children}</main>
    </div>
  );
}

export function Chips({ value, options, onChange }: { value: string; options: [string, string][]; onChange: (v: string) => void }) {
  return (
    <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1 mb-4">
      {options.map(([v, label]) => (
        <button key={v} type="button" onClick={() => onChange(v)} className={`shrink-0 rounded-full px-4 py-2 text-[13px] font-semibold ${value === v ? 'bg-blue text-black' : 'bg-mist border border-line text-muted'}`}>
          {label}
        </button>
      ))}
    </div>
  );
}

export function Search({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
      className="mb-3 w-full rounded-full border border-line bg-mist px-5 py-3 text-[15px] text-fg placeholder:text-muted focus:outline-none focus:ring-1 focus:ring-white/40" />
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-14 text-center text-sm text-muted">{children}</p>;
}

export function Sheet({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  return createPortal(
    <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/70">
      <button type="button" aria-label="Close" onClick={onClose} className="flex-1" />
      <div className="mx-auto w-full max-w-2xl max-h-[80%] overflow-y-auto rounded-t-3xl border-t border-line bg-mist px-5 pt-3 pb-8">
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/20" />
        {children}
      </div>
    </div>,
    document.body
  );
}

export const action = 'w-full rounded-2xl border border-line bg-black px-4 py-3.5 text-left text-[15px] font-semibold active:scale-[0.98]';
