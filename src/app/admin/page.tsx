'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRequireAdmin } from '@/contexts/useRequireAdmin';
import { getAdminStats, AdminStats } from '@/lib/admin';
import { AdminScreen, AdminLogo, Empty } from '@/components/AdminUI';

export default function AdminHomePage() {
  const { user, loading } = useRequireAdmin();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    getAdminStats().then(setStats).catch((e) => setError(e instanceof Error ? e.message : 'Could not load'));
  }, [user]);

  if (loading || !user) return <div className="min-h-screen bg-paper" />;

  const cards: [string, number, string][] = stats ? [
    ['Users', stats.total_users, '/admin/users'],
    ['Active', stats.active_users, '/admin/users'],
    ['Suspended', stats.suspended_users, '/admin/users'],
    ['Listings', stats.total_listings, '/admin/listings'],
  ] : [];

  return (
    <AdminScreen title="Admin" subtitle={`Welcome, ${user.full_name}`} right={<AdminLogo />}>
      {error && <p className="text-sm text-red-400 text-center py-6">{error}</p>}
      {!stats && !error && <Empty>Loading...</Empty>}
      {stats && (
        <>
          <Link href="/admin/online" className="mb-4 flex items-center justify-between rounded-2xl border border-line bg-mist px-4 py-3.5 text-sm font-semibold text-fg">
            <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-green-500" />See who is online</span><span>→</span>
          </Link>
          {stats.pending_reports > 0 && (
            <Link href="/admin/reports" className="mb-4 flex items-center justify-between rounded-2xl border border-yellow-500/30 bg-yellow-500/10 px-4 py-3.5 text-sm font-semibold text-yellow-300">
              <span>{stats.pending_reports} report{stats.pending_reports === 1 ? '' : 's'} waiting</span><span>Review →</span>
            </Link>
          )}
          <div className="grid grid-cols-2 gap-3 mb-6">
            {cards.map(([label, value, href]) => (
              <Link key={label} href={href} className="rounded-2xl border border-line bg-mist p-4 active:scale-[0.97]">
                <div className="font-display text-3xl font-extrabold text-fg">{value}</div>
                <div className="mt-1 text-xs font-medium text-muted">{label}</div>
              </Link>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-3 mb-7">
            {[['✉️', 'Email all', '/admin/email'], ['📊', 'Insights', '/admin/insights'], ['📣', 'Announce', '/admin/announce'], ['🖼️', 'App logo', '/admin/branding'], ['✨', 'Assistant', '/admin/ai'], ['', 'Feedback', '/admin/feedback']].map(([icon, label, href]) => (
              <Link key={href} href={href} className="rounded-2xl border border-line bg-mist py-4 text-center active:scale-[0.97]">
                <div className="text-xs font-semibold text-fg">{label}</div>
              </Link>
            ))}
          </div>
          <h2 className="font-display text-base font-bold text-fg mb-2">Recent activity</h2>
          {stats.recent_activity.length === 0 && <Empty>No recent activity.</Empty>}
          <div className="divide-y divide-white/10">
            {stats.recent_activity.map((a, i) => (
              <div key={i} className="flex items-center gap-3 py-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-mist"><span className="h-2 w-2 rounded-full bg-white/60" /></span>
                <div className="min-w-0">
                  <p className="text-sm text-fg truncate">{a.text}</p>
                  {a.created_at && <p className="text-xs text-muted">{new Date(a.created_at).toLocaleString()}</p>}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </AdminScreen>
  );
}
