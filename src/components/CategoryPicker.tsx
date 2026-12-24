'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CATEGORY_NAMES } from '@/lib/feedCategories';

const MIN = 2;
const MAX = 3;

export default function CategoryPicker({ initial, onSave, onClose }: {
  initial: string[];
  onSave: (list: string[]) => void;
  onClose?: () => void;
}) {
  const [picked, setPicked] = useState<string[]>(initial);
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const groups = CATEGORY_NAMES
    .map(([group, names]) => [group, names.filter((n) => !q || n.toLowerCase().includes(q) || group.toLowerCase().includes(q))] as const)
    .filter(([, names]) => names.length > 0);
  const full = picked.length >= MAX;

  function toggle(name: string) {
    setPicked((p) => (p.includes(name) ? p.filter((x) => x !== name) : p.length >= MAX ? p : [...p, name]));
  }

  return (
    <main className="min-h-screen bg-black pb-40">
      <header className="sticky top-0 z-20 border-b border-line bg-black/95 backdrop-blur-xl safe-top">
        <div className="mx-auto max-w-2xl px-5 pb-3 pt-3">
          {onClose ? (
            <button type="button" onClick={onClose} className="mb-2 text-sm text-muted">← Back</button>
          ) : (
            <Link href="/browse" className="mb-2 inline-block text-sm text-muted">← Back</Link>
          )}
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-fg">What do you want to see?</h1>
          <p className="mb-3 mt-1 text-sm text-muted">Pick {MIN} or {MAX} categories for your feed.</p>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search categories" aria-label="Search categories"
            className="w-full rounded-full border border-line bg-mist px-5 py-3 text-[15px] text-fg placeholder:text-muted focus:outline-none focus:ring-1 focus:ring-white/40" />
        </div>
      </header>

      <div className="mx-auto max-w-2xl px-5">
        {groups.length === 0 && <p className="py-12 text-center text-sm text-muted">No category matches that.</p>}
        {groups.map(([group, names]) => (
          <section key={group} className="pt-5">
            <h2 className="mb-2.5 text-xs font-bold uppercase tracking-wide text-muted">{group}</h2>
            <div className="flex flex-wrap gap-2">
              {names.map((n) => {
                const on = picked.includes(n);
                return (
                  <button key={n} type="button" onClick={() => toggle(n)} aria-pressed={on} disabled={!on && full}
                    className={`rounded-full border px-4 py-2 text-sm font-semibold active:scale-95 disabled:opacity-35 ${on ? 'border-white bg-white text-black' : 'border-line text-fg'}`}>
                    {on ? '✓ ' : ''}{n}
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-black px-5 pt-3" style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))' }}>
        <div className="mx-auto max-w-2xl">
          <p className="mb-2 truncate text-center text-xs text-muted">{picked.length ? picked.join(' · ') : 'Nothing picked yet'}</p>
          <button type="button" onClick={() => onSave(picked)} disabled={picked.length < MIN}
            className="w-full rounded-full bg-white py-3.5 text-[15px] font-bold text-black disabled:opacity-35">
            {picked.length < MIN ? `Pick ${MIN - picked.length} more` : 'Show my feed'}
          </button>
        </div>
      </div>
    </main>
  );
}
