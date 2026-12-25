'use client';

import { useEffect } from 'react';
import { useCachedState } from '@/lib/pageCache';
import { getFollowStatus } from '@/lib/network';
import { compact } from '@/lib/format';

export default function FollowCounts({ userId, verified }: { userId: number; verified: boolean }) {
  const [counts, setCounts] = useCachedState<{ followers: number; following: number } | null>(`follows.${userId}`, null);

  useEffect(() => {
    if (!userId) return;
    const load = () =>
      getFollowStatus(userId)
        .then((r) => setCounts({ followers: r.follower_count, following: r.following_count }))
        .catch(() => {});
    load();
    window.addEventListener('creet:follow', load);
    return () => window.removeEventListener('creet:follow', load);
  }, [userId]); // eslint-disable-line react-hooks/exhaustive-deps

  const item = (n: number | undefined, label: string) => (
    <span className="text-sm text-muted">
      <span className="font-bold text-fg">{n === undefined ? '-' : compact(n)}</span> {label}
    </span>
  );

  return (
    <div className="mt-2.5 flex gap-4">
      {item(counts?.following, 'Following')}
      {verified && item(counts?.followers, counts?.followers === 1 ? 'Follower' : 'Followers')}
    </div>
  );
}
