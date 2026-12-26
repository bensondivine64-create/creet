'use client';

import { optimizeImg } from '@/lib/img';
import { Fragment, useEffect, useState } from 'react';
import { apiCall } from '@/lib/api';
import CategoryPicker from '@/components/CategoryPicker';
import { isCategory } from '@/lib/feedCategories';
import { hasCache, useCachedState } from '@/lib/pageCache';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  deletePost, NetworkPost, NetworkFeedResponse,
  getWhoToFollow, SuggestedUser,
} from '@/lib/network';
import { useRequireAnyAuth } from '@/contexts/useRequireAnyAuth';
import { useToast } from '@/contexts/ToastContext';
import Avatar from '@/components/Avatar';
import ReelViewer from '@/components/Reels';
import PostCard from '@/components/PostCard';
import CommunityCards from '@/components/CommunityCards';
import VerifiedBadge from '@/components/VerifiedBadge';
import BottomNav from '@/components/BottomNav';
import NotificationBell from '@/components/NotificationBell';
import EmptyState from '@/components/EmptyState';
import FollowButton from '@/components/FollowButton';
import { formatRelativeTime } from '@/lib/time';

function FeedSkeleton() {
  return (
    <div>
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex gap-3 border-b border-line px-4 py-4 animate-pulse">
          <div className="h-11 w-11 shrink-0 rounded-full bg-white/10" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-32 rounded bg-white/10" />
            <div className="h-3 w-full rounded bg-white/10" />
            <div className="h-3 w-2/3 rounded bg-white/10" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function NetworkFeedPage() {
  const { user, loading: authLoading } = useRequireAnyAuth();
  const { showToast } = useToast();

  const [suggested, setSuggested] = useCachedState<SuggestedUser[]>('feed.suggested', []);
  const [tab, setTab] = useCachedState('feed.tab', 'all');
  const [chosen, setChosen] = useState<string[] | null>(null);
  const [picking, setPicking] = useState(false);
  const active = chosen?.includes(tab) ? tab : 'all';
  const key = `feed.posts.${active}`;
  const [posts, setPosts] = useCachedState<NetworkPost[]>(key, []);
  const [hasMore, setHasMore] = useCachedState(`feed.more.${active}`, false);
  const [fetched, setFetched] = useState('');
  const loading = !hasCache(key) && fetched !== key;
  const [loadingMore, setLoadingMore] = useState(false);
  const [showSuggested, setShowSuggested] = useState(true);
  const router = useRouter();
  const [reelId, setReelId] = useState<number | null>(null);

  // the + button sends this event
  useEffect(() => {
    const openComposer = () => router.push('/feed/new');
    window.addEventListener('creet:compose', openComposer);
    return () => window.removeEventListener('creet:compose', openComposer);
  }, [router]);

  useEffect(() => {
    if (!user || chosen === null) return;
    fetchPosts(0)
      .then((res) => {
        const ids = new Set(res.posts.map((p) => p.id));
        setPosts((prev) => [...res.posts, ...prev.slice(30).filter((p) => !ids.has(p.id))]);
        setHasMore(res.posts.length >= 30);
      })
      .catch(() => {})
      .finally(() => setFetched(key));
  }, [user, chosen, active]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!user) return;
    getWhoToFollow(10)
      .then((res) => setSuggested(res.users))
      .catch(() => {});
    const timer = setTimeout(() => setShowSuggested(false), 60000);
    return () => clearTimeout(timer);
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  function fetchPosts(offset: number) {
    const extra = active === 'all' ? '' : `&category=${encodeURIComponent(active)}`;
    return apiCall<NetworkFeedResponse>(`/posts/feed?limit=30&offset=${offset}${extra}`);
  }

  // the categories this person chose, kept on the phone
  useEffect(() => {
    if (!user) return;
    let saved: string[] = [];
    try {
      saved = JSON.parse(localStorage.getItem(`creet_feed_cats_${user.username}`) || '[]').filter(isCategory);
    } catch {
      // start again if the saved list is broken
    }
    setChosen(saved);
  }, [user]);

  function saveChosen(list: string[]) {
    if (user) localStorage.setItem(`creet_feed_cats_${user.username}`, JSON.stringify(list));
    setChosen(list);
    setTab('all');
    setPicking(false);
    window.scrollTo({ top: 0 });
  }

  const shown = posts;

  function updatePost(id: number, patch: Partial<NetworkPost>) {
    setPosts((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }

  async function loadMore() {
    setLoadingMore(true);
    try {
      const res = await fetchPosts(posts.length);
      setPosts((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        return [...prev, ...res.posts.filter((p) => !seen.has(p.id))];
      });
      setHasMore(res.posts.length >= 30);
    } catch {
      showToast('Could not load more posts', 'error');
    } finally {
      setLoadingMore(false);
    }
  }

  async function handleDelete(postId: number) {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    try {
      await deletePost(postId);
    } catch {
      showToast('Could not delete post', 'error');
    }
  }

  if (authLoading || !user || chosen === null) {
    return (
      <main className="min-h-screen bg-black pb-40">
        <div className="h-24 safe-top" />
        <FeedSkeleton />
      </main>
    );
  }

  if (picking || chosen.length === 0) {
    return <CategoryPicker initial={chosen} onSave={saveChosen} onClose={chosen.length ? () => setPicking(false) : undefined} />;
  }

  const whoToFollow = showSuggested && suggested.length > 0 && active === 'all' && (
    <div className="border-b border-line py-3">
      <h2 className="mb-3 px-4 font-display text-base font-bold text-fg">Who to follow</h2>
      <div className="flex gap-3 overflow-x-auto px-4 scrollbar-hide">
        {suggested.map((s) => (
          <div key={s.id} className="flex w-40 shrink-0 flex-col items-center rounded-2xl border border-line p-3.5 text-center">
            <Link href={`/u/${s.username}`} className="flex max-w-full flex-col items-center">
              <Avatar avatar={s.avatar} name={s.full_name} size={52} />
              <span className="mt-2 flex max-w-full items-center gap-1">
                <span className="truncate text-sm font-bold text-fg">{s.full_name}</span>
                {s.verified && <VerifiedBadge size={11} />}
              </span>
              <span className="text-xs capitalize text-muted">{s.role}</span>
            </Link>
            <div className="mt-2.5"><FollowButton userId={s.id} /></div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <main className="min-h-screen bg-black pb-40">
      <header className="sticky top-0 z-20 border-b border-line bg-black/90 backdrop-blur-xl safe-top">
        <div className="mx-auto max-w-2xl">
          <div className="grid grid-cols-[80px_1fr_80px] items-center px-4 py-2.5">
            <Link href="/profile" aria-label="Your profile" className="justify-self-start"><Avatar avatar={user.avatar} name={user.full_name} size={34} /></Link>
            <span className="text-center font-display text-lg font-extrabold tracking-tight text-fg">CREET</span>
            <div className="flex items-center justify-end gap-2">
              <Link href="/feed/search" aria-label="Search posts and people" className="h-8 w-8 rounded-full bg-mist border border-line flex items-center justify-center text-fg active:scale-95">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" /></svg>
              </Link>
              <NotificationBell />
            </div>
          </div>
          <div className="flex overflow-x-auto scrollbar-hide">
            {['all', ...chosen].map((v) => (
              <button key={v} type="button" onClick={() => { setTab(v); window.scrollTo({ top: 0 }); }} className={`flex flex-1 shrink-0 justify-center px-3 pt-2 text-[15px] font-semibold ${active === v ? 'text-fg' : 'text-muted'}`}>
                <span className={`whitespace-nowrap border-b-[3px] pb-2.5 ${active === v ? 'border-fg' : 'border-transparent'}`}>{v === 'all' ? 'For you' : v}</span>
              </button>
            ))}
            <button type="button" onClick={() => setPicking(true)} aria-label="Change categories" className="shrink-0 px-4 pb-2 pt-1 text-2xl text-muted">+</button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-2xl">
        <Link href="/feed/new" className="flex items-center gap-3 border-b border-line px-4 py-3">
          <Avatar avatar={user.avatar} name={user.full_name} size={44} />
          <span className="flex-1 text-[15px] text-muted">What&apos;s new?</span>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="text-muted"><path strokeLinecap="round" strokeLinejoin="round" d="M3 5h18v14H3zM8.500 12a1.500 1.500 0 100-3 1.500 1.500 0 000 3zM21 15l-5-5L5 19" /></svg>
        </Link>

        {active === 'all' && <CommunityCards />}

        {loading && <FeedSkeleton />}
        {!loading && shown.length === 0 && (
          <>
            {whoToFollow}
            <EmptyState icon="inbox" title={active === 'all' ? 'Your feed is empty' : `No ${active} posts yet`} subtitle="Follow people on CREET to see their updates, or share your own." />
          </>
        )}
        {shown.map((post, i) => (
          <Fragment key={post.id}>
            <PostCard post={post} isMine={post.author.username === user.username} onDelete={handleDelete} onPlay={setReelId} onChange={updatePost} />
            {i === Math.min(2, shown.length - 1) && whoToFollow}
          </Fragment>
        ))}

        {!loading && hasMore && (
          <div className="px-5 py-6 text-center">
            <button type="button" onClick={loadMore} disabled={loadingMore} className="rounded-full border border-line px-6 py-2.5 text-sm font-semibold text-fg disabled:opacity-60">
              {loadingMore ? 'Loading...' : 'Load more posts'}
            </button>
          </div>
        )}
      </div>

      {reelId !== null && (
        <ReelViewer posts={posts.filter((p) => p.video_url)} startId={reelId} me={user.username} onChange={updatePost} onClose={() => setReelId(null)} />
      )}

      <BottomNav />
    </main>
  );
}
