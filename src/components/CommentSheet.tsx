'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { addToThread, compact, getThread, likeComment, ThreadComment } from '@/lib/social';
import { useToast } from '@/contexts/ToastContext';
import { formatRelativeTime } from '@/lib/time';
import Avatar from '@/components/Avatar';
import VerifiedBadge from '@/components/VerifiedBadge';

export default function CommentSheet({ postId, onAdded, onClose }: { postId: number; onAdded: () => void; onClose: () => void }) {
  const { showToast } = useToast();
  const [comments, setComments] = useState<ThreadComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState('');
  const [replyTo, setReplyTo] = useState<ThreadComment | null>(null);
  const [open, setOpen] = useState<number[]>([]);
  const [sending, setSending] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    getThread(postId)
      .then((res) => setComments(res.comments))
      .catch(() => showToast('Could not load comments', 'error'))
      .finally(() => setLoading(false));
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = before; };
  }, [postId]); // eslint-disable-line react-hooks/exhaustive-deps

  const patch = (id: number, p: Partial<ThreadComment>) =>
    setComments((list) => list.map((c) => (c.id === id ? { ...c, ...p } : c)));

  async function like(c: ThreadComment) {
    patch(c.id, { liked: !c.liked, like_count: c.like_count + (c.liked ? -1 : 1) });
    try {
      const res = await likeComment(c.id, !c.liked);
      patch(c.id, res);
    } catch {
      patch(c.id, { liked: c.liked, like_count: c.like_count });
      showToast('Could not update like', 'error');
    }
  }

  function reply(c: ThreadComment) {
    setReplyTo(c);
    input.current?.focus();
  }

  async function send() {
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    try {
      const res = await addToThread(postId, text, replyTo?.id);
      setComments((list) => [...list, res.comment]);
      const root = res.comment.parent_id;
      if (root) setOpen((o) => [...o, root]);
      setDraft('');
      setReplyTo(null);
      onAdded();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not post comment', 'error');
    } finally {
      setSending(false);
    }
  }

  function row(c: ThreadComment, small: boolean) {
    return (
      <div key={c.id} className="flex items-start gap-3 py-2.5">
        <Link href={`/u/${c.author.username}`} className="shrink-0">
          <Avatar avatar={c.author.avatar} name={c.author.full_name} size={small ? 26 : 36} />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1 text-[13px]">
            <span className="truncate font-bold text-fg">{c.author.full_name}</span>
            {c.author.verified && <VerifiedBadge size={12} />}
            <span className="shrink-0 text-muted">· {formatRelativeTime(c.created_at)}</span>
          </div>
          <p className="mt-0.5 whitespace-pre-wrap break-words text-[14px] leading-snug text-fg/90">{c.content}</p>
          <button type="button" onClick={() => reply(c)} className="mt-1 text-xs font-semibold text-muted">Reply</button>
        </div>
        <button type="button" onClick={() => like(c)} aria-label="Like comment" className="flex w-8 shrink-0 flex-col items-center pt-1 active:scale-90">
          <svg width="17" height="17" viewBox="0 0 24 24" fill={c.liked ? '#EF4444' : 'none'} stroke={c.liked ? '#EF4444' : 'currentColor'} strokeWidth={1.8} className="text-muted">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 21s-6.7-4.35-9.3-8.1C.9 9.9 2 6 5.6 5.1c2-.5 3.9.4 5 2 .8-1.1 2.9-2.5 5-2 3.6.9 4.7 4.8 2.9 7.8C18.7 16.65 12 21 12 21z" />
          </svg>
          <span className="mt-0.5 text-[11px] text-muted">{c.like_count > 0 ? compact(c.like_count) : ''}</span>
        </button>
      </div>
    );
  }

  const top = comments.filter((c) => !c.parent_id || !comments.some((x) => x.id === c.parent_id));

  return createPortal(
    <div className="fixed inset-0 z-[110] flex flex-col justify-end bg-black/60">
      <button type="button" aria-label="Close comments" onClick={onClose} className="flex-1" />
      <div className="mx-auto flex h-[72%] w-full max-w-2xl flex-col rounded-t-3xl border-t border-line bg-black">
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-neutral-700" />
        <div className="flex items-center justify-between border-b border-line px-5 py-3">
          <span className="font-semibold text-fg">Comments{comments.length ? ` (${comments.length})` : ''}</span>
          <button type="button" onClick={onClose} className="text-sm text-muted">Close</button>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-1">
          {loading && <p className="py-6 text-center text-sm text-muted">Loading...</p>}
          {!loading && comments.length === 0 && <p className="py-10 text-center text-sm text-muted">No comments yet. Be the first.</p>}
          {top.map((c) => {
            const replies = comments.filter((x) => x.parent_id === c.id);
            const shown = open.includes(c.id);
            return (
              <div key={c.id}>
                {row(c, false)}
                {replies.length > 0 && (
                  <div className="pl-12">
                    {shown && replies.map((r) => row(r, true))}
                    <button type="button" onClick={() => setOpen((o) => (shown ? o.filter((i) => i !== c.id) : [...o, c.id]))} className="pb-2 text-xs font-semibold text-muted">
                      {shown ? 'Hide replies' : `View ${replies.length} ${replies.length === 1 ? 'reply' : 'replies'}`}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {replyTo && (
          <div className="flex items-center justify-between border-t border-line px-5 py-2 text-xs text-muted">
            <span className="truncate">Replying to {replyTo.author.full_name}</span>
            <button type="button" onClick={() => setReplyTo(null)} className="font-semibold text-fg">Cancel</button>
          </div>
        )}
        <div className="flex items-center gap-2 border-t border-line px-4 py-3">
          <input
            ref={input}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') send(); }}
            maxLength={1000}
            placeholder={replyTo ? 'Write a reply...' : 'Write a comment...'}
            className="min-w-0 flex-1 rounded-full border border-line bg-mist px-4 py-2.5 text-sm text-fg focus:outline-none"
          />
          <button type="button" onClick={send} disabled={sending || !draft.trim()} className="rounded-full bg-blue px-4 py-2 text-sm font-semibold text-black disabled:opacity-40">{sending ? '...' : 'Post'}</button>
        </div>
      </div>
    </div>,
    document.body
  );
}
