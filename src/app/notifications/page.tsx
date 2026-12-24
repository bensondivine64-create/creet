'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useNotifications } from '@/contexts/NotificationsContext';
import { useRequireAnyAuth } from '@/contexts/useRequireAnyAuth';
import EmptyState from '@/components/EmptyState';
import Avatar from '@/components/Avatar';
import VerifiedBadge from '@/components/VerifiedBadge';
import FollowButton from '@/components/FollowButton';
import PageLoader from '@/components/PageLoader';
import BottomNav from '@/components/BottomNav';
import { formatRelativeTime } from '@/lib/time';
import { Notification } from '@/types/notification';

type Actor = { id?: number; username: string; full_name: string; avatar?: string | null; verified?: boolean };
type Kind = 'follow' | 'like' | 'comment' | 'news';
type Tab = 'all' | 'activity' | 'follows';

function kindOf(title: string): Kind {
  const t = title.toLowerCase();
  if (t.includes('follow') || t.includes('connect')) return 'follow';
  if (/\blikes?\b|liked/.test(t)) return 'like';
  if (t.includes('comment') || t.includes('repl')) return 'comment';
  return 'news';
}

const ICONS: Record<Kind, { color: string; d: string }> = {
  follow: { color: '#1D9BF0', d: 'M12 12a5 5 0 100-10 5 5 0 000 10zm0 2c-5 0-9 2.7-9 6v2h18v-2c0-3.3-4-6-9-6z' },
  like: { color: '#F91880', d: 'M12 21s-9-5.4-9-12a5 5 0 019-3 5 5 0 019 3c0 6.6-9 12-9 12z' },
  comment: { color: '#22C55E', d: 'M21 11.5a8.5 8.5 0 01-12.3 7.6L3 21l1.9-5.7A8.5 8.5 0 1121 11.5z' },
  news: { color: '#8B5CF6', d: 'M12 2c1 6 4 9 10 10-6 1-9 4-10 10-1-6-4-9-10-10 6-1 9-4 10-10z' },
};

function textFor(n: Notification, actor: Actor | null, kind: Kind) {
  let rest = n.body || '';
  if (actor) {
    for (const p of [`${actor.full_name}: `, `${actor.full_name} `]) {
      if (rest.startsWith(p)) { rest = rest.slice(p.length); break; }
    }
  }
  const i = rest.indexOf(': ');
  if ((kind === 'like' || kind === 'comment') && i !== -1) {
    return { action: rest.slice(0, i), snippet: rest.slice(i + 2).replace(/^"|"$/g, '') };
  }
  return { action: rest, snippet: '' };
}

export default function NotificationsPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useRequireAnyAuth();
  const { notifications, loading, loaded, error, refresh, markRead, markAllRead } = useNotifications();
  const [tab, setTab] = useState<Tab>('all');

  useEffect(() => {
    if (user) refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  if (authLoading || !user) return <PageLoader />;

  const visible = notifications.filter((n) => n.title !== 'New message');
  const unread = visible.some((n) => !n.read);
  const shown = visible.filter((n) => {
    const k = kindOf(n.title);
    if (tab === 'follows') return k === 'follow';
    if (tab === 'activity') return k === 'like' || k === 'comment';
    return true;
  });

  function open(n: Notification, actor: Actor | null) {
    if (!n.read) markRead(n.id);
    const to = n.link || (actor ? `/u/${actor.username}` : '');
    if (to) router.push(to);
  }

  return (
    <main className="min-h-screen bg-black pb-32">
      <header className="sticky top-0 z-20 border-b border-line bg-black/90 backdrop-blur-xl safe-top">
        <div className="mx-auto max-w-2xl">
          <div className="grid grid-cols-[40px_1fr_40px] items-center px-4 py-2.5">
            <Link href="/profile" aria-label="Your profile"><Avatar avatar={user.avatar} name={user.full_name} size={34} /></Link>
            <h1 className="text-center font-display text-[17px] font-bold text-fg">Notifications</h1>
            <Link href="/settings/notifications" aria-label="Notification settings" className="flex justify-end text-fg">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round">
                <path d="M12 15.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM10.3 2h3.400l.5 2.7 2 1.200 2.600-.9 1.700 3-2.100 1.800v2.4l2.100 1.800-1.700 3-2.600-.9-2 1.200-.5 2.700h-3.400l-.5-2.700-2-1.2-2.600.9-1.700-3 2.100-1.800v-2.4L3.500 8l1.700-3 2.600.9 2-1.2z" />
              </svg>
            </Link>
          </div>
          <div className="grid grid-cols-3">
            {([['all', 'All'], ['activity', 'Activity'], ['follows', 'Follows']] as [Tab, string][]).map(([v, label]) => (
              <button key={v} type="button" onClick={() => setTab(v)} className={`flex justify-center pt-2 text-[15px] font-semibold ${tab === v ? 'text-fg' : 'text-muted'}`}>
                <span className={`border-b-[3px] px-1 pb-2.5 ${tab === v ? 'border-fg' : 'border-transparent'}`}>{label}</span>
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-2xl">
        {unread && (
          <button type="button" onClick={markAllRead} className="block w-full border-b border-line px-4 py-2.5 text-right text-xs font-semibold text-muted">Mark all as read</button>
        )}
        {loading && !loaded && <p className="py-12 text-center text-sm text-muted">Loading...</p>}
        {error && visible.length === 0 && (
          <EmptyState icon="bell" title="Couldn't load notifications" subtitle="Check your connection and try again." onRetry={refresh} />
        )}
        {loaded && shown.length === 0 && (
          <EmptyState icon="bell" title="Nothing here yet" subtitle="Follows, likes and comments will show up here." />
        )}
        {shown.map((n) => {
          const actor = (n.actor ?? null) as Actor | null;
          const kind = kindOf(n.title);
          const { action, snippet } = textFor(n, actor, kind);
          const icon = ICONS[kind];
          return (
            <div key={n.id} role="button" tabIndex={0} onClick={() => open(n, actor)}
              className={`flex cursor-pointer gap-3 border-b border-line px-4 py-3 active:bg-white/5 ${n.read ? '' : 'bg-[#1D9BF0]/10'}`}>
              <div className="flex w-9 shrink-0 justify-end pt-1">
                <svg width="26" height="26" viewBox="0 0 24 24" fill={icon.color}><path d={icon.d} /></svg>
              </div>
              <div className="min-w-0 flex-1">
                {actor && <Avatar avatar={actor.avatar} name={actor.full_name} size={34} />}
                <p className="mt-1.5 text-[15px] leading-snug text-fg/85">
                  <span className="font-bold text-fg">{actor ? actor.full_name : n.title}</span>
                  {actor?.verified && <span className="ml-1 inline-block align-middle"><VerifiedBadge size={13} /></span>}{' '}
                  {action}
                  <span className="text-muted"> · {formatRelativeTime(n.created_at)}</span>
                </p>
                {snippet && <p className="mt-0.5 line-clamp-2 text-[14px] text-muted">{snippet}</p>}
              </div>
              {kind === 'follow' && actor?.id ? (
                <div className="shrink-0 self-center" onClick={(e) => e.stopPropagation()}><FollowButton userId={actor.id} /></div>
              ) : null}
            </div>
          );
        })}
      </div>
      <BottomNav />
    </main>
  );
}
