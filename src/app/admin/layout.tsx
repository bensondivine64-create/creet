'use client';

import Link from 'next/link';
import ConsoleNav from '@/components/console/ConsoleNav';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';

const TABS = [
  { href: '/admin', label: 'Home', d: 'M3 11l9-8 9 8v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z' },
  { href: '/admin/users', label: 'Users', d: 'M12 12a4 4 0 100-8 4 4 0 000 8zM5 21a7 7 0 0114 0' },
  { href: '/admin/listings', label: 'Listings', d: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z' },
  { href: '/admin/reports', label: 'Reports', d: 'M5 21V4h13l-2 4 2 4H5' },
  { href: '/admin/more', label: 'More', d: 'M4 6h16M4 12h16M4 18h16' },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const isAdmin = !!useAuth().user?.is_admin;
  return (
    <>
      {children}
      {!isAdmin && <ConsoleNav />}
      {isAdmin && path !== '/admin/ai' && (
        <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-black/95 backdrop-blur-xl" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
          <div className="mx-auto grid max-w-2xl grid-cols-5">
            {TABS.map((t) => {
              const on = t.href === '/admin' ? path === t.href : path.startsWith(t.href) || (t.href === '/admin/more' && /branding|announce|email|insights/.test(path));
              return (
                <Link key={t.href} href={t.href} className={`flex flex-col items-center gap-1 py-2 text-[11px] font-semibold ${on ? 'text-fg' : 'text-muted'}`}>
                  <span className={`flex h-8 w-14 items-center justify-center rounded-full ${on ? 'bg-white/15' : ''}`}>
                    <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d={t.d} /></svg>
                  </span>
                  {t.label}
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </>
  );
}
