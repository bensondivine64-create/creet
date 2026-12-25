'use client';

import { ReactNode } from 'react';

export function Stat({ label, value, note, tone = 'text-fg' }: { label: string; value: number | string; note?: string; tone?: string }) {
  return (
    <div className="h-full rounded-2xl border border-line bg-mist p-4">
      <div className={`font-display text-2xl font-extrabold ${tone}`}>{typeof value === 'number' ? value.toLocaleString() : value}</div>
      <div className="mt-1 text-xs font-medium text-muted">{label}</div>
      {note && <div className="mt-1 text-[11px] text-white/45">{note}</div>}
    </div>
  );
}

export function Title({ children }: { children: ReactNode }) {
  return <h2 className="mb-3 mt-7 font-display text-base font-bold text-fg">{children}</h2>;
}

export function Share({ label, value, total }: { label: string; value: number; total: number }) {
  const pct = total ? Math.round((value / total) * 100) : 0;
  return (
    <div>
      <div className="flex justify-between text-[13px]">
        <span className="capitalize text-fg">{label}</span>
        <span className="text-muted">{value.toLocaleString()} · {pct}%</span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full bg-white/80" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function Skeletons({ n = 4 }: { n?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: n }, (_, i) => <div key={i} className="h-16 animate-pulse rounded-2xl bg-mist" />)}
    </div>
  );
}
