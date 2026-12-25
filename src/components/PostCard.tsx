'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { NetworkPost, likePost, unlikePost } from '@/lib/network';
import { compact, recordView } from '@/lib/social';
import { useConfirm } from '@/contexts/ConfirmContext';
import { useToast } from '@/contexts/ToastContext';
import { formatRelativeTime } from '@/lib/time';
import Avatar from '@/components/Avatar';
import VerifiedBadge from '@/components/VerifiedBadge';
import ViewableImage from '@/components/ViewableImage';
import FileAttachment from '@/components/FileAttachment';
import CommentSheet from '@/components/CommentSheet';
import ShareSheet from '@/components/ShareSheet';
import { FeedVideo } from '@/components/Reels';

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

export default function PostCard({ post, isMine, onDelete, onPlay, onChange }: { post: NetworkPost; isMine: boolean; onDelete: (id: number) => void; onPlay: (id: number) => void; onChange: (id: number, patch: Partial<NetworkPost>) => void }) {
  const { showToast } = useToast();
  const confirmDialog = useConfirm();
  const [expanded, setExpanded] = useState(false);
  const liked = post.liked_by_me;
  const setLiked = (v: boolean) => onChange(post.id, { liked_by_me: v });
  const likeCount = post.like_count;
  const setLikeCount = (v: number) => onChange(post.id, { like_count: v });
  const [likeLoading, setLikeLoading] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [sharing, setSharing] = useState(false);
  const commentCount = post.comment_count;
  const box = useRef<HTMLElement>(null);

  // counts a view once at least half of the post has been on screen for a second
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let wait: ReturnType<typeof setTimeout> | undefined;
    const watch = new IntersectionObserver(([e]) => {
      clearTimeout(wait);
      if (e.isIntersecting && (e.intersectionRatio >= 0.5 || e.intersectionRect.height > window.innerHeight / 2)) {
        wait = setTimeout(() => recordView(post.id), 1000);
      }
    }, { threshold: [0, 0.25, 0.5] });
    watch.observe(el);
    return () => { clearTimeout(wait); watch.disconnect(); };
  }, [post.id]);

  useEffect(() => {
    const update = (e: Event) => {
      const n = (e as CustomEvent<Record<number, number>>).detail[post.id];
      if (n !== undefined && n !== post.view_count) onChange(post.id, { view_count: n });
    };
    window.addEventListener('creet:views', update);
    return () => window.removeEventListener('creet:views', update);
  }, [post.id, post.view_count, onChange]);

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

  const long = post.content.length > 280;

  return (
    <article ref={box} className="flex gap-3 border-b border-line px-4 py-3">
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
          <button type="button" onClick={() => setShowComments(true)} aria-label="Comments" className="flex h-8 items-center gap-1.5">
            <CommentIcon />
            <span className="text-[13px]">{commentCount > 0 ? commentCount : ''}</span>
          </button>
          <button type="button" onClick={toggleLike} disabled={likeLoading} aria-label="Like" className="flex h-8 items-center gap-1.5 active:scale-90 transition-transform">
            <HeartIcon filled={liked} />
            <span className={`text-[13px] ${liked ? 'text-red-400' : ''}`}>{likeCount > 0 ? likeCount : ''}</span>
          </button>
          <span aria-label="Views" className="flex h-8 items-center gap-1.5">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round"><path d="M5 20v-6M10 20V4M15 20v-9M20 20V8" /></svg>
            <span className="text-[13px]">{compact(post.view_count || 0)}</span>
          </span>
          <button type="button" onClick={() => setSharing(true)} aria-label="Share" className="flex h-8 items-center">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M18 8a3 3 0 100-6 3 3 0 000 6zM6 15a3 3 0 100-6 3 3 0 000 6zM18 22a3 3 0 100-6 3 3 0 000 6zM8.600 13.500l6.800 4M15.400 6.500l-6.800 4" /></svg>
          </button>
        </div>

      {showComments && <CommentSheet postId={post.id} onAdded={() => onChange(post.id, { comment_count: post.comment_count + 1 })} onClose={() => setShowComments(false)} />}
      {sharing && <ShareSheet postId={post.id} text={post.content} onClose={() => setSharing(false)} />}
      </div>
    </article>
  );
}
