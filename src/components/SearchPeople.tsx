'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { searchPeople, PersonResult, NetworkPost } from '@/lib/network';
import { apiCall } from '@/lib/api';
import Avatar from '@/components/Avatar';
import VerifiedBadge from '@/components/VerifiedBadge';

/** People (by name or username) and posts that match what is being typed. */
export default function SearchPeople({ query, posts: withPosts }: { query: string; posts?: boolean }) {
  const { user } = useAuth();
  const q = query.trim().replace(/^@/, '');
  const [found, setFound] = useState<{ q: string; people: PersonResult[]; posts: NetworkPost[] }>({ q: '', people: [], posts: [] });

  useEffect(() => {
    if (!user || q.length < 2) return;
    let ignore = false;
    const timer = setTimeout(() => {
      Promise.all([
        searchPeople({ q, limit: 10 }).then((r) => r.users).catch(() => [] as PersonResult[]),
        withPosts
          ? apiCall<{ posts: NetworkPost[] }>(`/posts/search?q=${encodeURIComponent(q)}`).then((r) => r.posts).catch(() => [] as NetworkPost[])
          : Promise.resolve([] as NetworkPost[]),
      ]).then(([people, posts]) => { if (!ignore) setFound({ q, people, posts }); });
    }, 350);
    return () => { ignore = true; clearTimeout(timer); };
  }, [q, user, withPosts]);

  if (q.length < 2) return null;
  if (!user) return <p className="px-5 pt-5 text-sm text-muted"><Link href="/login" className="text-fg underline">Log in</Link> to search people.</p>;
  if (found.q !== q) return <div className="px-5 pt-5"><div className="animate-pulse bg-neutral-800 h-14 rounded-2xl" /></div>;

  return (
    <>
      {found.people.length > 0 && (
        <div className="px-5 pt-5">
          <h2 className="font-display text-base font-bold text-fg mb-2">People</h2>
          {found.people.map((p) => (
            <Link key={p.id} href={`/u/${p.username}`} className="flex items-center gap-3 py-2.5 active:opacity-70">
              <Avatar avatar={p.avatar} name={p.full_name} size={46} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1 text-[15px] font-semibold text-fg">
                  <span className="truncate">{p.full_name}</span>
                  {p.verified && <VerifiedBadge size={13} />}
                </span>
                <span className="block truncate text-xs text-muted">@{p.username} · {p.role}</span>
              </span>
              <span className="text-xl text-muted">›</span>
            </Link>
          ))}
        </div>
      )}
      {found.posts.length > 0 && (
        <div className="px-5 pt-5">
          <h2 className="font-display text-base font-bold text-fg mb-2">Posts</h2>
          <div className="space-y-2">
            {found.posts.map((p) => (
              <Link key={p.id} href={`/u/${p.author.username}`} className="block rounded-2xl border border-line bg-mist p-3 active:opacity-70">
                <span className="block text-xs font-semibold text-muted">{p.author.full_name}</span>
                <span className="mt-1 text-sm text-fg line-clamp-3">{p.content}</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
