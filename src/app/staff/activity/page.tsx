'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRequireAdmin } from '@/contexts/useRequireAdmin';
import { AdminScreen, Chips, Empty } from '@/components/AdminUI';
import { ActivityEvent, getActivity } from '@/lib/console';
import { formatRelativeTime } from '@/lib/time';
import { Skeletons } from '@/components/console/Ui';

const COLORS: Record<string, string> = { users: 'bg-green-500', content: 'bg-white/70', reports: 'bg-yellow-400', team: 'bg-red-400' };

export default function TeamActivityPage() {
  const { user, loading } = useRequireAdmin();
  const [type, setType] = useState('all');
  const [events, setEvents] = useState<ActivityEvent[] | null>(null);

  useEffect(() => {
    if (!user) return;
    let alive = true;
    setEvents(null);
    const load = () => getActivity(type).then((r) => { if (alive) setEvents(r.events); }).catch(() => { if (alive) setEvents((old) => old ?? []); });
    load();
    const t = setInterval(() => { if (document.visibilityState === 'visible') load(); }, 30000);
    return () => { alive = false; clearInterval(t); };
  }, [user, type]);

  if (loading || !user) return <div className="min-h-screen bg-paper" />;

  return (
    <AdminScreen title="Activity" subtitle="Everything happening on CREET" back="/staff/more">
      <Chips value={type} onChange={setType} options={[['all', 'All'], ['users', 'Sign ups'], ['content', 'Content'], ['reports', 'Reports'], ['team', 'Team actions']]} />
      {!events && <Skeletons n={6} />}
      {events && events.length === 0 && <Empty>Nothing yet</Empty>}
      <div className="divide-y divide-white/10">
        {(events || []).map((e, i) => {
          const row = (
            <>
              <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${COLORS[e.type] || 'bg-white/50'}`} />
              <span className="min-w-0 flex-1">
                <span className="block break-words text-sm text-fg">{e.text}</span>
                {e.created_at && <span className="block text-xs text-muted">{formatRelativeTime(e.created_at)}</span>}
              </span>
            </>
          );
          return e.user_id
            ? <Link key={i} href={`/staff/users?id=${e.user_id}`} className="flex gap-3 py-3">{row}</Link>
            : <div key={i} className="flex gap-3 py-3">{row}</div>;
        })}
      </div>
    </AdminScreen>
  );
}
