'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useStaffRole } from '@/lib/console';

const HOME = { href: '/staff', label: 'Home', d: 'M3 11l9-8 9 8v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z' };
const REPORTS = { href: '/admin/reports', label: 'Reports', d: 'M5 21V4h13l-2 4 2 4H5' };
const APP = [
  HOME,
  { href: '/staff/users', label: 'Users', d: 'M12 12a4 4 0 100-8 4 4 0 000 8zM5 21a7 7 0 0114 0' },
  { href: '/staff/content', label: 'Content', d: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z' },
  REPORTS,
  { href: '/staff/more', label: 'More', d: 'M4 6h16M4 12h16M4 18h16' },
];
const SUPPORT = [HOME, { href: '/admin/support', label: 'Chats', d: 'M4 5h16v11H9l-5 4z' }, REPORTS];

const COMMUNITY = [HOME, { href: '/staff/content', label: 'Content', d: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z' }, REPORTS];

export default function ConsoleNav() {
  const path = usePathname();
  const { user } = useAuth();
  const role = useStaffRole();
  const tabs = user?.is_admin || role === 'app' ? APP : role === 'support' ? SUPPORT : role === 'community' ? COMMUNITY : null;
  if (!tabs) return null;
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-black/95 backdrop-blur-xl" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
      <div className="mx-auto flex max-w-2xl">
        {tabs.map((t) => {
          const on = path === t.href;
          return (
            <Link key={t.href} href={t.href} aria-current={on ? 'page' : undefined} className={`flex flex-1 flex-col items-center gap-1 py-2 text-[11px] font-semibold ${on ? 'text-fg' : 'text-muted'}`}>
              <span className={`flex h-8 w-14 items-center justify-center rounded-full ${on ? 'bg-white/15' : ''}`}>
                <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d={t.d} /></svg>
              </span>
              {t.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
