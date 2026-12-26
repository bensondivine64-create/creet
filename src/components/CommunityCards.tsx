'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import Avatar from '@/components/Avatar';
import VerifiedBadge from '@/components/VerifiedBadge';
import { useCachedState } from '@/lib/pageCache';
import { CommunityLive, getCommunity, Poll, votePoll } from '@/lib/community';

function PollCard({ poll, onVoted }: { poll: Poll; onVoted: (p: Poll) => void }) {
  const voted = poll.mine !== null;
  const total = poll.votes.reduce((a, b) => a + b, 0);

  function choose(i: number) {
    votePoll(poll.id, i).then((r) => onVoted(r.poll)).catch(() => {});
  }

  return (
    <div className="border-b border-line px-4 py-4">
      <p className="text-[11px] font-bold uppercase tracking-wide text-muted">Poll</p>
      <p className="mt-1 font-display text-base font-bold text-fg">{poll.question}</p>
      <div className="mt-3 space-y-2">
        {poll.options.map((option, i) => {
          const pct = total ? Math.round((poll.votes[i] / total) * 100) : 0;
          return (
            <button key={i} type="button" disabled={voted} onClick={() => choose(i)} className={`relative w-full overflow-hidden rounded-full border px-4 py-2.5 text-left text-sm font-semibold text-fg ${poll.mine === i ? 'border-white' : 'border-line'}`}>
              {voted && <span className="absolute inset-y-0 left-0 bg-white/15" style={{ width: `${pct}%` }} />}
              <span className="relative flex justify-between gap-3">
                <span className="truncate">{option}</span>
                {voted && <span>{pct}%</span>}
              </span>
            </button>
          );
        })}
      </div>
      {voted && <p className="mt-2 text-xs text-muted">{total} vote{total === 1 ? '' : 's'}</p>}
    </div>
  );
}

/** This week's topic, the pinned post and the member in the spotlight, at the top of the feed. */
export default function CommunityCards() {
  const [live, setLive] = useCachedState<CommunityLive | null>('community.live', null);

  useEffect(() => {
    getCommunity().then(setLive).catch(() => {});
  }, [setLive]);

  if (!live) return null;
  const { prompt, pinned, spotlight, poll } = live;

  return (
    <>
      {prompt && (
        <div className="border-b border-line px-4 py-4">
          <p className="text-[11px] font-bold uppercase tracking-wide text-muted">Topic of the week</p>
          <p className="mt-1 font-display text-base font-bold text-fg">{prompt.title}</p>
          {prompt.body && <p className="mt-1 text-sm text-muted">{prompt.body}</p>}
          <Link href="/feed/new" className="mt-3 inline-block rounded-full bg-white px-4 py-2 text-[13px] font-bold text-black">Join in</Link>
        </div>
      )}
      {poll && <PollCard poll={poll} onVoted={(next) => setLive({ ...live, poll: next })} />}
      {pinned && (
        <Link href={`/post/${pinned.post_id}`} className="block border-b border-line px-4 py-4 active:opacity-70">
          <p className="text-[11px] font-bold uppercase tracking-wide text-muted">Pinned · {pinned.author.full_name}</p>
          <p className="mt-1 line-clamp-3 break-words text-sm text-fg">{pinned.content || 'Photo or video'}</p>
        </Link>
      )}
      {spotlight && (
        <Link href={`/u/${spotlight.user.username}`} className="flex items-center gap-3 border-b border-line px-4 py-4 active:opacity-70">
          <Avatar avatar={spotlight.user.avatar} name={spotlight.user.full_name} size={46} />
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] font-bold uppercase tracking-wide text-muted">Member spotlight</span>
            <span className="flex items-center gap-1 text-[15px] font-bold text-fg">
              <span className="truncate">{spotlight.user.full_name}</span>
              {spotlight.user.verified && <VerifiedBadge size={12} />}
            </span>
            {spotlight.note && <span className="block text-xs text-muted line-clamp-2">{spotlight.note}</span>}
          </span>
        </Link>
      )}
    </>
  );
}
