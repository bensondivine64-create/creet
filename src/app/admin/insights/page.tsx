'use client';

import { useEffect, useState } from 'react';
import { useRequireAdmin } from '@/contexts/useRequireAdmin';
import { getInsights, Insights } from '@/lib/adminExtra';
import { AdminScreen, Empty } from '@/components/AdminUI';

export default function AdminInsightsPage() {
  const { user, loading } = useRequireAdmin();
  const [data, setData] = useState<Insights | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    getInsights().then(setData).catch((e) => setError(e instanceof Error ? e.message : 'Could not load'));
  }, [user]);

  if (loading || !user) return <div className="min-h-screen bg-paper" />;

  const card = (label: string, value: number) => (
    <div key={label} className="rounded-2xl border border-line bg-mist p-4">
      <div className="font-display text-2xl font-extrabold text-fg">{value}</div>
      <div className="mt-1 text-xs text-muted">{label}</div>
    </div>
  );
  const top = Math.max(1, ...(data?.signups.map((s) => s.count) || []));

  return (
    <AdminScreen title="Insights" subtitle="How CREET is growing" back="/admin/more">
      {error && <p className="py-4 text-center text-sm text-red-400">{error}</p>}
      {!data && !error && <Empty>Loading...</Empty>}
      {data && (
        <>
          <div className="grid grid-cols-2 gap-3">
            {card('New users today', data.new_users_today)}
            {card('New users in 7 days', data.new_users_week)}
            {card('Posts today', data.posts_today)}
            {card('Messages today', data.messages_today)}
          </div>
          <h2 className="mb-3 mt-6 font-display text-base font-bold text-fg">Sign ups, last 7 days</h2>
          <div className="flex h-36 items-end gap-2 rounded-2xl border border-line bg-mist p-4">
            {data.signups.map((s, i) => (
              <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <span className="text-[11px] text-fg">{s.count}</span>
                <span className="w-full rounded-t bg-white/80" style={{ height: `${(s.count / top) * 65}%`, minHeight: 2 }} />
                <span className="text-[10px] text-muted">{s.day}</span>
              </div>
            ))}
          </div>
          <h2 className="mb-3 mt-6 font-display text-base font-bold text-fg">Totals</h2>
          <div className="grid grid-cols-2 gap-3">
            {card('Users', data.users)}
            {card('Listings', data.listings)}
            {card('Posts', data.posts)}
            {card('Messages', data.messages)}
            {Object.entries(data.roles).map(([role, n]) => card(`${role}s`, n))}
          </div>
        </>
      )}
    </AdminScreen>
  );
}
