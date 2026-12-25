'use client';

import VerifiedBadge from '@/components/VerifiedBadge';
import { useOutbox } from '@/lib/useOutbox';
import { useActivity } from '@/lib/useActivity';
import { hasCache, useCachedState } from '@/lib/pageCache';
import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useRequireAnyAuth } from '@/contexts/useRequireAnyAuth';
import Avatar from '@/components/Avatar';
import { Composer, MessageList } from '@/components/chat/ChatUI';
import { ChatMsg, Outgoing, getChat, postForm } from '@/lib/chat';

interface Participant { verified?: boolean;
  username: string;
  full_name: string;
  avatar?: string | null;
  is_online?: boolean;
}

export default function ConversationPage() {
  const { user, loading: authLoading } = useRequireAnyAuth();
  const id = useParams().id as string;
  const [messages, setMessages] = useCachedState<ChatMsg[]>(`chat.${id}`, []);
  const [other, setOther] = useCachedState<Participant | null>(`chatwith.${id}`, null);
  const [reply, setReply] = useState<{ id: number; name: string; text: string } | null>(null);
  const [state, setState] = useState<'loading' | 'ok' | 'error'>(() => (hasCache(`chat.${id}`) ? 'ok' : 'loading'));

  const load = useCallback(async () => {
    const res = await getChat<{ messages: ChatMsg[]; participant: Participant | null }>(`/chat/${id}`);
    setMessages(res.messages);
    setOther(res.participant);
    setState('ok');
  }, [id]);

  useEffect(() => {
    if (!user) return;
    load().catch(() => setState('error'));
    const t = setInterval(() => {
      if (document.visibilityState === 'visible') load().catch(() => {});
    }, 5000);
    return () => clearInterval(t);
  }, [user, load]);

  const activity = useActivity(id, !!user);

  const { pending, send, retry } = useOutbox(async (out) => {
    await postForm(`/chat/${id}`, out);
    await load().catch(() => {});
  }, { sender_username: user?.username });

  if (authLoading || !user) return <div className="min-h-screen bg-black" />;

  const me = user as { full_name?: string; avatar?: string | null };
  const isMine = (m: ChatMsg) => m.sender_username === user.username;
  const who = (m: ChatMsg) =>
    isMine(m) ? { name: me.full_name || user.username, avatar: me.avatar } : { name: other?.full_name || '', avatar: other?.avatar };

  return (
    <main className="flex h-[var(--vvh,100dvh)] flex-col bg-black">
      <div className="shrink-0 bg-black border-b border-line safe-top">
        <div className="flex items-center gap-3 px-3 py-2.5">
          <Link href="/inbox" aria-label="Back" className="h-9 w-9 flex items-center justify-center text-xl text-white">←</Link>
          {other && (
            <Link href={`/inbox/${id}/info`} className="flex min-w-0 flex-1 items-center gap-2.5">
              <Avatar avatar={other.avatar} name={other.full_name} size={38} />
              <span className="min-w-0">
                <span className="flex items-center gap-1 text-[15px] font-semibold text-white"><span className="truncate">{other.full_name}</span>{other.verified && <VerifiedBadge size={15} />}</span>
                {activity.other ? (
                  <span className="block animate-pulse text-xs text-green-400">{activity.other === 'recording' ? 'recording voice note...' : 'typing...'}</span>
                ) : other.is_online && <span className="block text-xs text-green-400">Active now</span>}
              </span>
            </Link>
          )}
        </div>
      </div>
      <MessageList messages={[...messages, ...pending]} onRetry={retry} isMine={isMine} who={who}
        onReply={(m) => setReply({ id: m.id, name: isMine(m) ? 'You' : who(m).name, text: m.audio_url ? '🎤 Voice message' : m.content || '📷 Photo' })}
        empty={<p className="py-10 text-center text-sm text-white/40">
          {state === 'loading' ? 'Loading...' : state === 'error' ? "Couldn't load this chat" : 'Say hello 👋'}
        </p>} />
      <Composer onActivity={activity.report} onSend={send} reply={reply} onCancelReply={() => setReply(null)} />
    </main>
  );
}
