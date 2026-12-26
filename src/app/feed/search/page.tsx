'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiCall } from '@/lib/api';
import { useCachedState } from '@/lib/pageCache';
import {
  deletePost, searchPeople, getWhoToFollow,
  NetworkPost, PersonResult, SuggestedUser,
} from '@/lib/network';
import { useRequireAnyAuth } from '@/contexts/useRequireAnyAuth';
import { useToast } from '@/contexts/ToastContext';
import Avatar from '@/components/Avatar';
import VerifiedBadge from '@/components/VerifiedBadge';
import PostCard from '@/components/PostCard';
import ReelViewer from '@/components/Reels';
import FollowButton from '@/components/FollowButton';
import FeedHistory from '@/components/FeedHistory';
import { addHistory } from '@/lib/searchHistory';
import EmptyState from '@/components/EmptyState';
import BottomNav from '@/components/BottomNav';

const TABS = [
  { id: 'top', label: 'Top' },
  { id: 'latest', label: 'Latest' },
  { id: 'people', label: 'People' },
  { id: 'media', label: 'Media' },
] as const;

type Tab = (typeof TABS)[number]['id'];

interface Found {
  q: string;
  posts: NetworkPost[];
  people: PersonResult[];
  failed: boolean;
}

function PersonRow({ person, detail }: { person: PersonResult | SuggestedUser; detail: string }) {
  return (
    <div className="flex items-center gap-3 border-b border-line px-4 py-3">
      <Link href={`/u/${person.username}`} className="flex min-w-0 flex-1 items-center gap-3 active:opacity-70">
        <Avatar avatar={person.avatar} name={person.full_name} size={46} />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1 text-[15px] font-bold text-fg">
            <span className="truncate">{person.full_name}</span>
            {person.verified && <VerifiedBadge size={13} />}
          </span>
          <span className="block truncate text-xs text-muted">{detail}</span>
        </span>
      </Link>
      <FollowButton userId={person.id} />
    </div>
  );
}

export default function FeedSearchPage() {
  const { user, loading: authLoading } = useRequireAnyAuth();
  const { showToast } = useToast();
  const [query, setQuery] = useCachedState('feed.search.q', '');
  const [tab, setTab] = useCachedState<Tab>('feed.search.tab', 'top');
  const [found, setFound] = useState<Found>({ q: '', posts: [], people: [], failed: false });
  const [suggested, setSuggested] = useState<SuggestedUser[]>([]);
  const [reelId, setReelId] = useState<number | null>(null);
  const q = query.trim().replace(/^[@#]/, '');

  useEffect(() => {
    if (!user) return;
    getWhoToFollow(10).then((r) => setSuggested(r.users)).catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!user || q.length < 2) return;
    let ignore = false;
    const timer = setTimeout(() => {
      Promise.all([
        apiCall<{ posts: NetworkPost[] }>(`/posts/search?q=${encodeURIComponent(q)}`),
        searchPeople({ q, limit: 20 }),
      ])
        .then(([p, u]) => { if (!ignore) setFound({ q, posts: p.posts, people: u.users, failed: false }); })
        .catch(() => { if (!ignore) setFound({ q, posts: [], people: [], failed: true }); });
    }, 300);
    return () => { ignore = true; clearTimeout(timer); };
  }, [q, user]);

  function updatePost(id: number, patch: Partial<NetworkPost>) {
    setFound((prev) => ({ ...prev, posts: prev.posts.map((p) => (p.id === id ? { ...p, ...patch } : p)) }));
  }

  async function handleDelete(id: number) {
    setFound((prev) => ({ ...prev, posts: prev.posts.filter((p) => p.id !== id) }));
    try {
      await deletePost(id);
    } catch {
      showToast('Could not delete post', 'error');
    }
  }

  if (authLoading || !user) return <main className="min-h-screen bg-black" />;

  const searching = q.length >= 2;
  const waiting = searching && found.q !== q;

  // the server sends the closest matches first
  let posts = found.posts;
  if (tab === 'top') posts = [...posts].sort((a, b) => (b.like_count + b.comment_count) - (a.like_count + a.comment_count));
  if (tab === 'latest') posts = [...posts].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
  if (tab === 'media') posts = posts.filter((p) => p.image_url || p.video_url);

  const count = tab === 'people' ? found.people.length : posts.length;

  return (
    <main className="min-h-screen bg-black pb-40">
      <header className="sticky top-0 z-20 border-b border-line bg-black/90 backdrop-blur-xl safe-top">
        <div className="mx-auto max-w-2xl">
          <div className="flex items-center gap-2 px-3 py-2.5">
            <Link href="/feed" onClick={() => setQuery('')} aria-label="Back to feed" className="h-9 w-9 shrink-0 flex items-center justify-center text-fg active:scale-95">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M15 5l-7 7 7 7" /></svg>
            </Link>
            <form
              className="relative min-w-0 flex-1"
              onSubmit={(e) => {
                e.preventDefault();
                addHistory('feed', query);
                (document.activeElement as HTMLElement | null)?.blur();
              }}
            >
              <input
                autoFocus
                type="text"
                enterKeyHint="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search posts and people"
                className="w-full rounded-full border border-line bg-mist pl-4 pr-10 py-2.5 text-sm text-fg placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-fg/30"
              />
              {query && (
                <button type="button" aria-label="Clear search" onClick={() => setQuery('')} className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 text-muted">
                  ✕
                </button>
              )}
            </form>
          </div>
          {searching && (
            <div className="flex">
              {TABS.map((t) => (
                <button key={t.id} type="button" onClick={() => setTab(t.id)} className={`flex flex-1 justify-center pt-1 text-[15px] font-semibold ${tab === t.id ? 'text-fg' : 'text-muted'}`}>
                  <span className={`border-b-[3px] pb-2.5 ${tab === t.id ? 'border-fg' : 'border-transparent'}`}>{t.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </header>

      <div className="mx-auto max-w-2xl">
        <FeedHistory current={query} onPick={setQuery} />

        {!searching && suggested.length > 0 && (
          <section className="pt-5">
            <h2 className="px-4 pb-1 font-display text-base font-bold text-fg">People to follow</h2>
            {suggested.map((s) => <PersonRow key={s.id} person={s} detail={s.role} />)}
          </section>
        )}

        {waiting && [0, 1, 2].map((i) => <div key={i} className="mx-4 mt-3 h-20 animate-pulse rounded-2xl bg-neutral-800" />)}

        {searching && !waiting && (
          <>
            {found.failed && <EmptyState icon="search" title="Couldn't search right now" subtitle="Check your connection and try again." />}
            {!found.failed && count === 0 && (
              <EmptyState icon="search" title={tab === 'people' ? 'No people found' : 'No posts found'} subtitle={`Nothing matched "${query.trim()}".`} />
            )}
            {tab === 'people'
              ? found.people.map((p) => <PersonRow key={p.id} person={p} detail={`@${p.username} · ${p.role}`} />)
              : posts.map((post) => (
                  <PostCard key={post.id} post={post} isMine={post.author.username === user.username} onDelete={handleDelete} onPlay={setReelId} onChange={updatePost} />
                ))}
          </>
        )}
      </div>

      {reelId !== null && (
        <ReelViewer posts={posts.filter((p) => p.video_url)} startId={reelId} me={user.username} onChange={updatePost} onClose={() => setReelId(null)} />
      )}

      <BottomNav />
    </main>
  );
}
