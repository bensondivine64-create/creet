'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { NetworkPost, PostComment, likePost, unlikePost, getPostComments, addPostComment } from '@/lib/network';
import { useToast } from '@/contexts/ToastContext';
import Avatar from '@/components/Avatar';
import VerifiedBadge from '@/components/VerifiedBadge';
import FollowButton from '@/components/FollowButton';

type Change = (id: number, patch: Partial<NetworkPost>) => void;

// Video inside a feed card: keeps its own shape, opens full screen on tap.
export function FeedVideo({ src, onOpen }: { src: string; onOpen: () => void }) {
  const [ratio, setRatio] = useState(4 / 5);
  return (
    <button type="button" onClick={onOpen} aria-label="Play video" className="relative block w-full bg-black" style={{ aspectRatio: ratio }}>
      <video
        src={`${src}#t=0.1`}
        muted
        playsInline
        preload="metadata"
        onLoadedMetadata={(e) => {
          const v = e.currentTarget;
          if (v.videoWidth && v.videoHeight) setRatio(Math.max(v.videoWidth / v.videoHeight, 0.66));
        }}
        className="h-full w-full object-cover pointer-events-none"
      />
      <span className="absolute inset-0 flex items-center justify-center">
        <span className="h-14 w-14 rounded-full bg-black/60 text-white flex items-center justify-center text-xl">▶</span>
      </span>
    </button>
  );
}

function Icon({ d, filled }: { d: string; filled?: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

const BACK = 'M19 12H5M11 6l-6 6 6 6';
const COMMENT = 'M21 11.5a8.5 8.5 0 01-12.3 7.6L3 21l1.9-5.7A8.5 8.5 0 1121 11.5z';
const HEART = 'M12 21s-9-5.4-9-12a5 5 0 019-3 5 5 0 019 3c0 6.6-9 12-9 12z';
const SHARE = 'M18 8a3 3 0 100-6 3 3 0 000 6zM6 15a3 3 0 100-6 3 3 0 000 6zM18 22a3 3 0 100-6 3 3 0 000 6zM8.6 13.5l6.8 4M15.4 6.5l-6.8 4';
const PIP = 'M3 5h18v14H3zM12 12h7v5h-7z';

const pill = 'h-11 rounded-full bg-white/10 px-4 flex items-center justify-center gap-2 text-sm text-white active:scale-95';
const circle = 'h-11 w-11 rounded-full bg-black/50 text-white flex items-center justify-center';

interface ReelProps {
  post: NetworkPost;
  me: string;
  muted: boolean;
  speed: number;
  setMuted: (m: boolean) => void;
  nextSpeed: () => void;
  onChange: Change;
  onComments: () => void;
  onShare: () => void;
  clean: boolean;
  toggleClean: () => void;
}

function Reel({ post, me, muted, speed, setMuted, nextSpeed, onChange, onComments, onShare, clean, toggleClean }: ReelProps) {
  const { showToast } = useToast();
  const ref = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [liking, setLiking] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [burst, setBurst] = useState(false);
  const [more, setMore] = useState(false);
  const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const authorId = (post.author as { id?: number }).id;
  const left = Math.max(0, Math.ceil(duration - time));

  // play only the video that is on screen
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        v.play().catch(() => {
          v.muted = true; // the browser blocked sound
          setMuted(true);
          v.play().catch(() => {});
        });
      } else {
        v.pause();
        v.currentTime = 0;
      }
    }, { threshold: 0.6 });
    observer.observe(v);
    return () => observer.disconnect();
  }, [setMuted]);

  useEffect(() => {
    if (ref.current) ref.current.playbackRate = speed;
  }, [speed]);

  function toggle() {
    const v = ref.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  }

  async function toggleLike() {
    const liked = post.liked_by_me;
    const count = post.like_count;
    setLiking(true);
    onChange(post.id, { liked_by_me: !liked, like_count: count + (liked ? -1 : 1) });
    try {
      const res = liked ? await unlikePost(post.id) : await likePost(post.id);
      onChange(post.id, { like_count: res.like_count });
    } catch {
      onChange(post.id, { liked_by_me: liked, like_count: count });
      showToast('Could not update like', 'error');
    } finally {
      setLiking(false);
    }
  }

  // one tap shows or hides everything, two taps like
  function tap() {
    if (tapTimer.current) {
      clearTimeout(tapTimer.current);
      tapTimer.current = null;
      if (!post.liked_by_me && !liking) toggleLike();
      setBurst(true);
      setTimeout(() => setBurst(false), 600);
      return;
    }
    tapTimer.current = setTimeout(() => { tapTimer.current = null; toggleClean(); }, 250);
  }

  useEffect(() => () => { if (tapTimer.current) clearTimeout(tapTimer.current); }, []);

  async function pictureInPicture() {
    try {
      await ref.current?.requestPictureInPicture();
    } catch {
      showToast('Mini player is not supported here', 'error');
    }
  }

  return (
    <section id={`reel-${post.id}`} className="relative h-full w-full overflow-hidden snap-start snap-always">
      <video
        ref={ref}
        src={post.video_url || ''}
        loop
        playsInline
        muted={muted}
        onClick={tap}
        onPlay={(e) => { e.currentTarget.playbackRate = speed; setPaused(false); }}
        onPause={() => setPaused(true)}
        onWaiting={() => setBuffering(true)}
        onPlaying={() => setBuffering(false)}
        onCanPlay={() => setBuffering(false)}
        onLoadedMetadata={(e) => { const d = e.currentTarget.duration; if (Number.isFinite(d)) setDuration(d); }}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        className="absolute inset-0 h-full w-full object-contain"
      />

      {buffering && !paused && <span className="pointer-events-none absolute left-1/2 top-1/2 -ml-6 -mt-6 h-12 w-12 animate-spin rounded-full border-4 border-white/20 border-t-white" />}
      {burst && <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-8xl animate-ping">❤️</span>}
      {paused && !clean && (
        <button type="button" onClick={toggle} aria-label="Play" className="absolute left-1/2 top-1/2 -ml-8 -mt-8 h-16 w-16 rounded-full bg-black/50 text-2xl text-white">▶</button>
      )}

      <div className={`absolute inset-x-0 bottom-0 bg-black/50 transition-opacity duration-200 ${clean ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
        <div className="px-4 pt-3">
          <div className="flex items-center gap-3">
            <Link href={`/u/${post.author.username}`} className="flex min-w-0 flex-1 items-center gap-3">
              <Avatar avatar={post.author.avatar} name={post.author.full_name} size={40} />
              <span className="min-w-0">
                <span className="flex items-center gap-1 text-sm font-bold text-white">
                  <span className="truncate">{post.author.full_name}</span>
                  {post.author.verified && <VerifiedBadge size={13} />}
                </span>
                <span className="block truncate text-xs text-white/60">@{post.author.username}</span>
              </span>
            </Link>
            {authorId && post.author.username !== me && <FollowButton userId={authorId} />}
          </div>
          <p onClick={() => setMore((m) => !m)} className={`mt-2 text-sm leading-snug text-white ${more ? 'max-h-40 overflow-y-auto' : 'line-clamp-2'}`}>{post.content}</p>
        </div>

        <div className="flex items-center gap-2 px-4 py-3">
          <button type="button" onClick={onComments} aria-label="Comments" className={`${pill} flex-1`}>
            <Icon d={COMMENT} /> {post.comment_count}
          </button>
          <button type="button" onClick={toggleLike} disabled={liking} aria-label="Like" className={`${pill} flex-1 ${post.liked_by_me ? '!text-red-500' : ''}`}>
            <Icon d={HEART} filled={post.liked_by_me} /> {post.like_count}
          </button>
          <button type="button" onClick={onShare} aria-label="Share" className={`${pill} flex-1`}>
            <Icon d={SHARE} /> Share
          </button>
        </div>

        <input
          type="range" min={0} max={duration || 1} step={0.1} value={time} aria-label="Seek"
          onChange={(e) => { if (ref.current) ref.current.currentTime = Number(e.target.value); }}
          className="block h-2 w-full accent-white"
        />

        <div className="flex items-center justify-between px-5 pt-1 pb-5 text-white">
          <div className="flex items-center gap-3">
            <button type="button" onClick={toggle} aria-label={paused ? 'Play' : 'Pause'} className="h-11 w-11 text-lg">{paused ? '▶' : '❚❚'}</button>
            <span className="text-sm text-white/60">-{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span>
          </div>
          <div className="flex items-center gap-4">
            <button type="button" onClick={nextSpeed} aria-label="Speed" className="h-11 w-11 text-sm font-bold">{speed}x</button>
            <button type="button" onClick={() => setMuted(!muted)} aria-label="Sound" className="h-11 w-11 text-lg">{muted ? '🔇' : '🔊'}</button>
            <button type="button" onClick={pictureInPicture} aria-label="Mini player" className="h-11 w-11 flex items-center justify-center"><Icon d={PIP} /></button>
          </div>
        </div>
      </div>
    </section>
  );
}

function Comments({ post, onChange, onClose }: { post: NetworkPost; onChange: Change; onClose: () => void }) {
  const { showToast } = useToast();
  const [comments, setComments] = useState<PostComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    getPostComments(post.id)
      .then((res) => setComments(res.comments))
      .catch(() => showToast('Could not load comments', 'error'))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [post.id]);

  async function send() {
    if (!draft.trim() || sending) return;
    setSending(true);
    try {
      const res = await addPostComment(post.id, draft.trim());
      setComments((prev) => [...prev, res.comment]);
      onChange(post.id, { comment_count: post.comment_count + 1 });
      setDraft('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not post comment', 'error');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="absolute inset-0 z-20 flex flex-col justify-end">
      <button type="button" aria-label="Close comments" onClick={onClose} className="flex-1" />
      <div className="flex max-h-[65%] flex-col rounded-t-2xl border-t border-line bg-mist">
        <div className="flex items-center justify-between px-5 py-3 border-b border-line">
          <span className="font-semibold text-fg">Comments</span>
          <button type="button" onClick={onClose} aria-label="Close" className="text-muted">✕</button>
        </div>
        <div className="min-h-[8rem] flex-1 overflow-y-auto overscroll-contain px-5 py-3 space-y-3">
          {loading && <p className="text-sm text-muted">Loading...</p>}
          {!loading && comments.length === 0 && <p className="text-sm text-muted">No comments yet.</p>}
          {comments.map((c) => (
            <div key={c.id} className="flex items-start gap-2">
              <Avatar avatar={c.author.avatar} name={c.author.full_name} size={28} />
              <div className="min-w-0">
                <span className="text-xs font-semibold text-fg">{c.author.full_name}</span>
                <p className="text-sm text-fg/80">{c.content}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-2 px-4 py-3 border-t border-line">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') send(); }}
            placeholder="Write a comment..."
            className="flex-1 rounded-full border border-line bg-black px-4 py-2.5 text-sm text-fg focus:outline-none"
          />
          <button type="button" onClick={send} disabled={sending || !draft.trim()} className="text-sm font-semibold text-blue disabled:opacity-40">Post</button>
        </div>
      </div>
    </div>
  );
}

interface ViewerProps {
  posts: NetworkPost[];
  startId: number;
  me: string;
  onChange: Change;
  onClose: () => void;
}

export default function ReelViewer({ posts, startId, me, onChange, onClose }: ViewerProps) {
  const { showToast } = useToast();
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [commentsId, setCommentsId] = useState<number | null>(null);
  const [activeId, setActiveId] = useState(startId);
  const [menu, setMenu] = useState(false);
  const [clean, setClean] = useState(false);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const active = posts.find((p) => p.id === activeId) || posts[0];
  const commentsPost = posts.find((p) => p.id === commentsId);

  useEffect(() => {
    document.getElementById(`reel-${startId}`)?.scrollIntoView();
    document.body.style.overflow = 'hidden';
    window.history.pushState(null, ''); // so the phone's back button closes the video
    const close = () => closeRef.current();
    window.addEventListener('popstate', close);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('popstate', close);
    };
  }, [startId]);

  async function share(post: NetworkPost) {
    const url = post.video_url || window.location.href;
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

  async function copyLink() {
    setMenu(false);
    try {
      await navigator.clipboard.writeText(active?.video_url || '');
      showToast('Link copied', 'success');
    } catch {
      showToast('Could not copy link', 'error');
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-[100] bg-black">
      <div
        className="h-full overflow-y-auto snap-y snap-mandatory"
        onScroll={(e) => {
          const el = e.currentTarget;
          const post = posts[Math.round(el.scrollTop / el.clientHeight)];
          if (post) setActiveId(post.id);
        }}
      >
        {posts.map((p) => (
          <Reel
            key={p.id}
            post={p}
            me={me}
            muted={muted}
            speed={speed}
            setMuted={setMuted}
            nextSpeed={() => setSpeed((s) => (s === 1 ? 1.5 : s === 1.5 ? 2 : 1))}
            onChange={onChange}
            onComments={() => setCommentsId(p.id)}
            onShare={() => share(p)}
            clean={clean}
            toggleClean={() => { setClean((c) => !c); setMenu(false); }}
          />
        ))}
      </div>

      <button type="button" onClick={() => window.history.back()} aria-label="Back" className={`${circle} absolute top-4 left-5 ${clean ? 'invisible' : ''}`}>
        <Icon d={BACK} />
      </button>
      <button type="button" onClick={() => setMenu((m) => !m)} aria-label="More" className={`${circle} absolute top-4 right-5 text-xl ${clean ? 'invisible' : ''}`}>⋮</button>
      {menu && active && (
        <div className="absolute top-16 right-5 w-44 rounded-2xl border border-line bg-mist py-1">
          <button type="button" onClick={copyLink} className="block w-full px-4 py-3 text-left text-sm text-fg">Copy link</button>
          <Link href={`/u/${active.author.username}`} className="block px-4 py-3 text-sm text-fg">View profile</Link>
        </div>
      )}

      {commentsPost && <Comments post={commentsPost} onChange={onChange} onClose={() => setCommentsId(null)} />}
    </div>,
    document.body
  );
}
