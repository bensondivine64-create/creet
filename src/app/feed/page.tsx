'use client';

import { optimizeImg } from '@/lib/img';
import { Fragment, useEffect, useState } from 'react';
import { apiCall } from '@/lib/api';
import CategoryPicker from '@/components/CategoryPicker';
import { isCategory } from '@/lib/feedCategories';
import { hasCache, useCachedState } from '@/lib/pageCache';
import { useConfirm } from '@/contexts/ConfirmContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  deletePost, NetworkPost, NetworkFeedResponse,
  getWhoToFollow, SuggestedUser,
  likePost, unlikePost, getPostComments, addPostComment, PostComment,
} from '@/lib/network';
import { useRequireAnyAuth } from '@/contexts/useRequireAnyAuth';
import { useToast } from '@/contexts/ToastContext';
import Avatar from '@/components/Avatar';
import ReelViewer, { FeedVideo } from '@/components/Reels';
import VerifiedBadge from '@/components/VerifiedBadge';
import BottomNav from '@/components/BottomNav';
import NotificationBell from '@/components/NotificationBell';
import EmptyState from '@/components/EmptyState';
import FollowButton from '@/components/FollowButton';
import ViewableImage from '@/components/ViewableImage';
import FileAttachment from '@/components/FileAttachment';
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

function HeartIcon({ filled }: { filled: boolean }) {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill={filled ? '#EF4444' : 'none'} stroke={filled ? '#EF4444' : 'currentColor'} strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 21s-6.7-4.35-9.3-8.1C.9 9.9 2 6 5.6 5.1c2-.5 3.9.4 5 2 .8-1.1 2.9-2.5 5-2 3.6.9 4.7 4.8 2.9 7.8C18.7 16.65 12 21 12 21z" />
    </svg>
  );
}

function CommentIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z" />
    </svg>
  );
}

function PostCard({ post, isMine, onDelete, onPlay, onChange }: { post: NetworkPost; isMine: boolean; onDelete: (id: number) => void; onPlay: (id: number) => void; onChange: (id: number, patch: Partial<NetworkPost>) => void }) {
  const { showToast } = useToast();
  const confirmDialog = useConfirm();
  const [expanded, setExpanded] = useState(false);
  const liked = post.liked_by_me;
  const setLiked = (v: boolean) => onChange(post.id, { liked_by_me: v });
  const likeCount = post.like_count;
  const setLikeCount = (v: number) => onChange(post.id, { like_count: v });
  const [likeLoading, setLikeLoading] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<PostComment[]>([]);
  const [commentsLoaded, setCommentsLoaded] = useState(false);
  const [commentDraft, setCommentDraft] = useState('');
  const commentCount = post.comment_count;
  const setCommentCount = (next: (c: number) => number) => onChange(post.id, { comment_count: next(post.comment_count) });
  const [postingComment, setPostingComment] = useState(false);

  async function sharePost() {
    const url = post.video_url || post.image_url || post.file_url || `${window.location.origin}/u/${post.author.username}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${post.author.full_name} on CREET`, text: post.content, url });
      } else {
        await navigator.clipboard.writeText(url);
        showToast('Link copied', 'success');
      }
    } catch {
      // share menu was closed
    }
  }

  async function toggleLike() {
    setLikeLoading(true);
    const prevLiked = liked;
    const prevCount = likeCount;
    setLiked(!prevLiked);
    setLikeCount(prevLiked ? prevCount - 1 : prevCount + 1);
    try {
      const res = prevLiked ? await unlikePost(post.id) : await likePost(post.id);
      setLikeCount(res.like_count);
    } catch {
      setLiked(prevLiked);
      setLikeCount(prevCount);
      showToast('Could not update like', 'error');
    } finally {
      setLikeLoading(false);
    }
  }

  async function toggleComments() {
    setShowComments((v) => !v);
    if (!commentsLoaded) {
      try {
        const res = await getPostComments(post.id);
        setComments(res.comments);
      } catch {
        // silent — comments just won't load
      } finally {
        setCommentsLoaded(true);
      }
    }
  }

  async function submitComment() {
    if (!commentDraft.trim()) return;
    setPostingComment(true);
    try {
      const res = await addPostComment(post.id, commentDraft.trim());
      setComments((prev) => [...prev, res.comment]);
      setCommentCount((c) => c + 1);
      setCommentDraft('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not post comment', 'error');
    } finally {
      setPostingComment(false);
    }
  }

  const long = post.content.length > 280;

  return (
    <article className="flex gap-3 border-b border-line px-4 py-3">
      <Link href={`/u/${post.author.username}`} className="shrink-0 self-start">
        <Avatar avatar={post.author.avatar} name={post.author.full_name} size={44} />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1 text-[15px] leading-5">
          <Link href={`/u/${post.author.username}`} className="truncate font-bold text-fg">{post.author.full_name}</Link>
          {post.author.verified && <VerifiedBadge size={14} />}
          <span className="min-w-0 truncate text-muted">@{post.author.username}</span>
          <span className="shrink-0 text-muted">· {formatRelativeTime(post.created_at)}</span>
          {isMine && (
            <button type="button" onClick={async () => { if (await confirmDialog({ title: 'Delete this post?', description: 'This cannot be undone.', confirmLabel: 'Delete', danger: true })) onDelete(post.id); }} aria-label="Delete post" className="ml-auto shrink-0 pl-2 text-muted">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>
            </button>
          )}
        </div>

        {post.content && <p className={`mt-0.5 whitespace-pre-wrap break-words text-[15px] leading-[1.4] text-fg/90 ${long && !expanded ? 'line-clamp-6' : ''}`}>{post.content}</p>}
        {long && !expanded && <button type="button" onClick={() => setExpanded(true)} className="text-[15px] font-semibold text-fg underline">Show more</button>}

        {post.image_url && (
          <div className="mt-2.5 overflow-hidden rounded-2xl border border-line">
            <ViewableImage src={post.image_url} alt="" imgClassName="w-full max-h-96 object-cover" />
          </div>
        )}
        {post.video_url && (
          <div className="mt-2.5 overflow-hidden rounded-2xl border border-line bg-black">
            <FeedVideo src={post.video_url} onOpen={() => onPlay(post.id)} />
          </div>
        )}
        {post.file_url && <FileAttachment url={post.file_url} name={post.file_name} />}

        <div className="mt-2 flex items-center justify-between pr-6 text-muted">
          <button type="button" onClick={toggleComments} aria-label="Comments" className="flex h-8 items-center gap-1.5">
            <CommentIcon />
            <span className="text-[13px]">{commentCount > 0 ? commentCount : ''}</span>
          </button>
          <button type="button" onClick={toggleLike} disabled={likeLoading} aria-label="Like" className="flex h-8 items-center gap-1.5 active:scale-90 transition-transform">
            <HeartIcon filled={liked} />
            <span className={`text-[13px] ${liked ? 'text-red-400' : ''}`}>{likeCount > 0 ? likeCount : ''}</span>
          </button>
          <button type="button" onClick={sharePost} aria-label="Share" className="flex h-8 items-center">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M18 8a3 3 0 100-6 3 3 0 000 6zM6 15a3 3 0 100-6 3 3 0 000 6zM18 22a3 3 0 100-6 3 3 0 000 6zM8.600 13.500l6.800 4M15.400 6.500l-6.800 4" /></svg>
          </button>
        </div>

      {showComments && (
        <div className="mt-3 pt-3 border-t border-line space-y-3">
          {comments.map((c) => (
            <div key={c.id} className="flex items-start gap-2">
              <Avatar avatar={c.author.avatar} name={c.author.full_name} size={24} />
              <div className="min-w-0 flex-1 bg-black/40 rounded-xl px-3 py-2">
                <div className="flex items-center gap-1">
                  <span className="text-xs font-semibold text-fg">{c.author.full_name}</span>
                  {c.author.verified && <VerifiedBadge size={9} />}
                </div>
                <p className="text-xs text-fg/70 mt-0.5">{c.content}</p>
              </div>
            </div>
          ))}
          <div className="flex items-center gap-2">
            <input
              value={commentDraft}
              onChange={(e) => setCommentDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') submitComment(); }}
              placeholder="Write a comment..."
              className="flex-1 bg-black/40 border border-line rounded-full px-3.5 py-2 text-xs text-fg placeholder:text-fg/40 focus:outline-none focus:ring-1 focus:ring-white/30"
            />
            <button
              onClick={submitComment}
              disabled={postingComment || !commentDraft.trim()}
              className="text-xs font-semibold text-blue disabled:opacity-40 shrink-0"
            >
              {postingComment ? '...' : 'Post'}
            </button>
          </div>
        </div>
      )}
      </div>
    </article>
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
              <Link href="/search" aria-label="Search" className="h-8 w-8 rounded-full bg-mist border border-line flex items-center justify-center text-fg active:scale-95">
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
