'use client';

import Link from 'next/link';
import { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  icon?: ReactNode;
  backHref?: string;
  right?: ReactNode;
}

export default function PageHeader({ title, icon, backHref = '/browse', right }: PageHeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-black/90 backdrop-blur-xl border-b border-line safe-top">
      <div className="grid h-14 grid-cols-[2.5rem_1fr_2.5rem] items-center px-3">
        <Link href={backHref} aria-label="Go back" className="h-10 w-10 rounded-full flex items-center justify-center text-fg active:bg-white/10">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 12H5M11 6l-6 6 6 6" />
          </svg>
        </Link>
        <div className="flex items-center justify-center gap-2 min-w-0">
          {icon && <span className="text-fg/70">{icon}</span>}
          <span className="font-display text-lg font-bold text-fg truncate">{title}</span>
        </div>
        <div className="h-10 w-10 flex items-center justify-center">{right}</div>
      </div>
    </header>
  );
}
