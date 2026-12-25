'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRequireAdmin } from '@/contexts/useRequireAdmin';
import { getOnline, OnlineData, OnlineUser } from '@/lib/adminExtra';
import { formatRelativeTime } from '@/lib/time';
import { AdminScreen, Empty } from '@/components/AdminUI';
import Avatar from '@/components/Avatar';

export default function AdminOnlinePage() {
  const { user, loading } = useRequireAdmin();
  const [data, setData] = useState<OnlineData | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    const load = () => getOnline().then((d) => { setData(d); setError(''); }).catch((e) => setError(e instanceof Error ? e.message : 'Could not load'));
    load();
    const t = setInterval(() => { if (document.visibilityState === 'visible') load(); }, 20000);
    return () => clearInterval(t);
  }, [user]);

  if (loading || !user) return <div className="min-h-screen bg-paper" />;

  const row = (u: OnlineUser, online: boolean) => (
    <Link key={u.id} href={`/u/${u.username}`} className="flex items-center gap-3 py-3">
      <span className="relative shrink-0">
        <Avatar avatar={u.avatar} name={u.full_name} size={44} />
        {online && <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-black bg-green-500" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-fg">{u.full_name}</span>
        <span className="block truncate text-xs text-muted">@{u.username} · {u.role}{u.hidden ? ' · hidden from users' : ''}</span>
      </span>
      <span className={`shrink-0 text-xs ${online ? 'text-green-400' : 'text-muted'}`}>{online ? 'online' : u.last_active ? formatRelativeTime(u.last_active) : ''}</span>
    </Link>
  );

  return (
    <AdminScreen title="Online now" subtitle="Updates every 20 seconds" back="/admin">
      {error && <p className="py-4 text-center text-sm text-red-400">{error}</p>}
      {!data && !error && <Empty>Loading...</Empty>}
      {data && (
        <>
          <div className="mb-5 grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-line bg-mist p-4"><div className="font-display text-3xl font-extrabold text-green-400">{data.online_count}</div><div className="mt-1 text-xs text-muted">Online now</div></div>
            <div className="rounded-2xl border border-line bg-mist p-4"><div className="font-display text-3xl font-extrabold text-fg">{data.today_count}</div><div className="mt-1 text-xs text-muted">Active today</div></div>
          </div>
          {data.online.length === 0 && <Empty>No one is online right now.</Empty>}
          <div className="divide-y divide-white/10">{data.online.map((u) => row(u, true))}</div>
          {data.recent.length > 0 && <h2 className="mb-1 mt-6 font-display text-base font-bold text-fg">Earlier today</h2>}
          <div className="divide-y divide-white/10">{data.recent.map((u) => row(u, false))}</div>
        </>
      )}
    </AdminScreen>
  );
}
