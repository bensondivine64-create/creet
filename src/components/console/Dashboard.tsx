'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AdminScreen, AdminLogo, Chips } from '@/components/AdminUI';
import { getOverview, Overview } from '@/lib/console';
import { useCachedState } from '@/lib/pageCache';
import { parseTime } from '@/lib/time';
import { Share, Skeletons, Stat, Title } from '@/components/console/Ui';

type Metric = 'signups' | 'posts' | 'listings' | 'messages';

export default function Dashboard() {
  const [data, setData] = useCachedState<Overview | null>('console.overview', null);
  const [error, setError] = useState('');
  const [metric, setMetric] = useState<string>('signups');
  const [picked, setPicked] = useState(13);

  const load = useCallback(() => {
    getOverview()
      .then((d) => { setData(d); setError(''); })
      .catch((e) => setError(e instanceof Error ? e.message : 'Could not load'));
  }, [setData]);

  useEffect(() => {
    load();
    const t = setInterval(() => { if (document.visibilityState === 'visible') load(); }, 30000);
    return () => clearInterval(t);
  }, [load]);

  const series = data ? data.series[metric as Metric] : [];
  const top = Math.max(1, ...series);
  const change = data ? data.new_week - data.previous_week : 0;

  return (
    <AdminScreen title="App management" subtitle={data ? `Updated ${parseTime(data.updated_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'CREET team'} back="/settings" right={<AdminLogo />}>
      {error && <p className="mb-3 text-center text-sm text-red-400">{error}</p>}
      {!data && !error && <Skeletons n={6} />}
      {data && (
        <>
          {(data.pending_reports > 0 || data.support_open > 0) && (
            <Link href="/admin/reports" className="mb-4 block rounded-2xl border border-yellow-500/30 bg-yellow-500/10 px-4 py-3.5 text-sm font-semibold text-yellow-300">
              Needs attention: {data.pending_reports} report{data.pending_reports === 1 ? '' : 's'} waiting, {data.support_open} support chat{data.support_open === 1 ? '' : 's'} open
            </Link>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Stat label="Online now" value={data.online} tone="text-green-400" note={`${data.active_today} active today`} />
            <Stat label="All users" value={data.users} note={`${data.new_today} new today`} />
            <Stat label="New in 7 days" value={data.new_week} note={`${change >= 0 ? '+' : ''}${change} against the week before`} />
            <Stat label="Active in 7 days" value={data.active_week} note={data.users ? `${Math.round((data.active_week / data.users) * 100)}% of users` : undefined} />
          </div>

          <Title>Last 14 days</Title>
          <Chips value={metric} onChange={setMetric} options={[['signups', 'Sign ups'], ['posts', 'Posts'], ['listings', 'Listings'], ['messages', 'Messages']]} />
          <div className="rounded-2xl border border-line bg-mist p-4">
            <p className="text-sm text-fg"><span className="font-bold">{series[picked]}</span> <span className="text-muted">on {data.series.labels[picked]}</span></p>
            <div className="mt-3 flex h-28 items-end gap-1">
              {series.map((n, i) => (
                <button key={i} type="button" onClick={() => setPicked(i)} aria-label={`${data.series.labels[i]}: ${n}`} className="flex h-full flex-1 items-end">
                  <span className={`w-full rounded-t ${i === picked ? 'bg-white' : 'bg-white/35'}`} style={{ height: `${(n / top) * 100}%`, minHeight: 3 }} />
                </button>
              ))}
            </div>
            <div className="mt-2 flex justify-between text-[10px] text-muted"><span>{data.series.labels[0]}</span><span>{data.series.labels[13]}</span></div>
          </div>

          <Title>Accounts</Title>
          <div className="grid grid-cols-2 gap-3">
            <Stat label="Verified" value={data.verified} />
            <Stat label="Premium" value={data.premium} />
            <Stat label="Suspended" value={data.suspended} tone={data.suspended ? 'text-red-400' : 'text-fg'} />
            <Stat label="Email not confirmed" value={data.unconfirmed} />
          </div>

          <Title>Who is on CREET</Title>
          <div className="space-y-3 rounded-2xl border border-line bg-mist p-4">
            {Object.entries(data.roles).map(([role, n]) => <Share key={role} label={`${role}s`} value={n} total={data.users} />)}
          </div>

          {data.countries.length > 0 && (
            <>
              <Title>Top countries</Title>
              <div className="space-y-3 rounded-2xl border border-line bg-mist p-4">
                {data.countries.map((c) => <Share key={c.name} label={c.name} value={c.count} total={data.users} />)}
              </div>
            </>
          )}

          <Title>Content</Title>
          <div className="grid grid-cols-3 gap-3">
            <Stat label="Posts" value={data.posts} />
            <Stat label="Listings" value={data.listings} />
            <Stat label="Messages" value={data.messages} />
          </div>
        </>
      )}
    </AdminScreen>
  );
}
