'use client';

import { useEffect, useState } from 'react';
import { getHistory, addHistory, removeHistory, clearHistory } from '@/lib/searchHistory';

const SHORT = 3;

/** Past searches as a list under the search box: the last few, with the rest behind "See more". */
export default function FeedHistory({ current, onPick }: { current: string; onPick: (term: string) => void }) {
  const [items, setItems] = useState<string[]>([]);
  const [all, setAll] = useState(false);
  const typed = current.trim();

  useEffect(() => {
    setItems(getHistory('feed'));
  }, [typed === '']); // eslint-disable-line react-hooks/exhaustive-deps

  // Remember a search once typing pauses on it
  useEffect(() => {
    if (typed.length < 2) return;
    const t = setTimeout(() => addHistory('feed', typed), 1500);
    return () => clearTimeout(t);
  }, [typed]);

  if (typed !== '' || items.length === 0) return null;

  function pick(term: string) {
    addHistory('feed', term); // move it back to the top
    onPick(term);
  }

  return (
    <section className="border-b border-line">
      <div className="flex items-center justify-between px-4 pt-4 pb-1">
        <h2 className="font-display text-base font-bold text-fg">Recent</h2>
        <button type="button" onClick={() => { clearHistory('feed'); setItems([]); }} className="text-xs text-muted">
          Clear all
        </button>
      </div>
      {(all ? items : items.slice(0, SHORT)).map((term) => (
        <div key={term} className="flex items-center">
          <button type="button" onClick={() => pick(term)} className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3 text-left active:opacity-60">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" className="shrink-0 text-muted">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" />
            </svg>
            <span className="truncate text-[15px] text-fg">{term}</span>
          </button>
          <button type="button" aria-label={`Remove ${term}`} onClick={() => { removeHistory('feed', term); setItems(getHistory('feed')); }} className="px-4 py-3 text-sm text-muted active:opacity-60">
            ✕
          </button>
        </div>
      ))}
      {items.length > SHORT && (
        <button type="button" onClick={() => setAll(!all)} className="w-full py-3 text-sm font-semibold text-muted">
          {all ? 'See less' : 'See more'}
        </button>
      )}
    </section>
  );
}
