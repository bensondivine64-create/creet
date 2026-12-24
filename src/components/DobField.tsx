'use client';

import Icons from '@/components/Icons';
import { useEffect, useRef, useState } from 'react';

const shown = (iso: string) => (/^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split('-').reverse().join('/') : '');

function toIso(text: string) {
  const m = text.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return '';
  const iso = `${m[3]}-${m[2]}-${m[1]}`;
  const d = new Date(iso);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === iso ? iso : '';
}

export default function DobField({ value, onChange, onBlur, error }: { value: string; onChange: (iso: string) => void; onBlur?: () => void; error?: string }) {
  const [text, setText] = useState(shown(value));
  const picker = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (value) setText(shown(value));
  }, [value]);

  function type(raw: string) {
    const n = raw.replace(/\D/g, '').slice(0, 8);
    const next = [n.slice(0, 2), n.slice(2, 4), n.slice(4)].filter(Boolean).join('/');
    setText(next);
    onChange(toIso(next));
  }

  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-fg/70">Date of birth</label>
      <div className={`flex items-center rounded-xl border bg-black ${error ? 'border-red-400' : 'border-line'}`}>
        <input type="text" inputMode="numeric" autoComplete="off" placeholder="DD/MM/YYYY" value={text}
          onChange={(e) => type(e.target.value)} onBlur={onBlur}
          className="min-w-0 flex-1 bg-transparent px-4 py-3.5 text-[16px] text-fg placeholder:text-muted focus:outline-none" />
        <span className="relative flex h-12 w-12 items-center justify-center text-xl">
          <Icons name="calendar" className="text-muted" />
          {/* an invisible date box over the icon opens the phone's picker */}
          <input ref={picker} type="date" aria-label="Pick a date" min="1900-01-01" max={new Date().toISOString().slice(0, 10)} value={value}
            onChange={(e) => { setText(shown(e.target.value)); onChange(e.target.value); }}
            onClick={() => { try { picker.current?.showPicker(); } catch { /* older phones open it themselves */ } }}
            className="absolute inset-0 h-full w-full opacity-0" />
        </span>
      </div>
      {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
    </div>
  );
}
