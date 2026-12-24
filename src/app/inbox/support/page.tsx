'use client';

import { hasCache, useCachedState } from '@/lib/pageCache';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRequireAnyAuth } from '@/contexts/useRequireAnyAuth';
import { useToast } from '@/contexts/ToastContext';
import VerifiedBadge from '@/components/VerifiedBadge';
import { Composer, MessageList } from '@/components/chat/ChatUI';
import { ChatMsg, Outgoing, getChat, postForm, postJson } from '@/lib/chat';

const QUICK = ['How does CREET work?', 'Account problem', 'Report a user', 'Problem with a listing', "Something isn't working", 'Talk to human support'];

interface Data {
  status: string;
  messages: ChatMsg[];
  ticket_id: number | null;
}

export default function SupportPage() {
  const { user, loading: authLoading } = useRequireAnyAuth();
  const { showToast } = useToast();
  const [data, setData] = useCachedState<Data | null>('support', null);
  const [pending, setPending] = useState<ChatMsg | null>(null);
  const [reply, setReply] = useState<{ id: number; name: string; text: string } | null>(null);
  const [ending, setEnding] = useState(false);

  const load = useCallback(async () => {
    setData(await getChat<Data>('/chat/support'));
  }, []);

  useEffect(() => {
    if (!user) return;
    load().catch(() => showToast('Could not load support chat', 'error'));
    const t = setInterval(() => {
      if (document.visibilityState === 'visible') load().catch(() => {});
    }, 6000);
    return () => clearInterval(t);
  }, [user, load]); // eslint-disable-line react-hooks/exhaustive-deps

  async function send(out: Outgoing) {
    if (out.image || out.audio) {
      await postForm('/chat/support', out);
    } else {
      setPending({ id: -1, sender_type: 'user', content: out.text || '', created_at: new Date().toISOString() });
      try {
        const res = (await postJson('/support/message', { message: out.text, reply_to: out.replyTo })) as { status: string; reply: string | null };
        const now = new Date().toISOString();
        // show the answer straight away, then tidy up in the background
        setData((d) => d && {
          status: res.status,
          ticket_id: d.ticket_id,
          messages: [
            ...d.messages,
            { id: -Date.now(), sender_type: 'user', content: out.text || '', created_at: now },
            ...(res.reply ? [{ id: -Date.now() - 1, sender_type: res.status === 'human' ? 'system' as const : 'ai' as const, content: res.reply, created_at: now }] : []),
          ],
        });
        setPending(null);
        load().catch(() => {});
        return;
      } catch (err) {
        setPending(null);
        throw err;
      }
    }
    await load().catch(() => {});
    setPending(null);
  }

  async function quick(text: string) {
    try {
      await send({ text });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not send', 'error');
    }
  }

  async function endChat() {
    if (!window.confirm('Leave human support and go back to CREET AI?')) return;
    setEnding(true);
    try {
      await postJson('/chat/support/end');
      await load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not end the chat', 'error');
    } finally {
      setEnding(false);
    }
  }

  if (authLoading || !user) return <div className="min-h-screen bg-black" />;

  const me = user as { username?: string; full_name?: string; avatar?: string | null };
  const human = data?.status === 'human';
  const saved = data?.messages || [];
  const messages = pending && !saved.some((m) => m.sender_type === 'user' && m.content === pending.content && +new Date(pending.created_at) - +new Date(m.created_at) < 15000)
    ? [...saved, pending] : saved;
  const who = (m: ChatMsg) =>
    m.sender_type === 'user'
      ? { name: me.full_name || me.username || 'You', avatar: me.avatar }
      : { name: 'CREET Support', label: m.sender_type === 'agent' ? 'CREET Support (Human)' : 'CREET AI' };

  return (
    <main className="flex h-[100dvh] flex-col bg-black">
      <div className="shrink-0 bg-black border-b border-line safe-top">
        <div className="flex items-center gap-3 px-3 py-2.5">
          <Link href="/inbox" aria-label="Back" className="h-9 w-9 flex items-center justify-center text-xl text-white">←</Link>
          <span className={`h-10 w-10 shrink-0 rounded-full flex items-center justify-center font-display font-bold text-black ${human ? 'bg-green-500' : 'bg-blue'}`}>C</span>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-[15px] font-semibold text-white">CREET Support <VerifiedBadge size={13} /></p>
            <p className={`text-xs ${human ? 'text-green-400' : 'text-white/50'}`}>{human ? 'Human support' : 'AI assistant'}</p>
          </div>
          {data && data.status !== 'ai' && (
            <button type="button" onClick={endChat} disabled={ending} className="shrink-0 rounded-full border border-red-400/40 px-3.5 py-2 text-[13px] font-semibold text-red-400 disabled:opacity-50">
              {ending ? 'Ending...' : 'End chat'}
            </button>
          )}
        </div>
      </div>
      <MessageList messages={messages} isMine={(m) => m.sender_type === 'user'} who={who}
        onReply={(m) => { if (m.id > 0) setReply({ id: m.id, name: m.sender_type === 'user' ? 'You' : who(m).name, text: m.audio_url ? '🎤 Voice message' : m.content }); }}
        empty={data ? <p className="py-10 text-center text-sm text-white/50">Hi, I&apos;m CREET Support. Ask me anything.</p> : <p className="py-10 text-center text-sm text-white/40">Loading...</p>}
        footer={
          pending ? (
            <div className="typing-dots mt-2 flex w-fit items-center gap-1.5 rounded-2xl bg-mist px-4 py-3.5" aria-label="Typing">
              {[0, 150, 300].map((d) => <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-fg/60" style={{ animationDelay: `${d}ms` }} />)}
            </div>
          )
          : human && saved.length > 0 && saved[saved.length - 1].sender_type !== 'agent'
            ? <p className="mt-3 text-center text-[11px] text-white/45">Waiting for a human agent to respond...</p> : null
        } />
      {data && saved.length === 0 && !pending && (
        <div className="flex gap-2 overflow-x-auto bg-black px-3 pb-2 scrollbar-hide">
          {QUICK.map((q) => <button key={q} type="button" onClick={() => quick(q)} className="shrink-0 rounded-full border border-line px-3.5 py-2 text-xs text-white/80">{q}</button>)}
        </div>
      )}
      <Composer onSend={send} reply={reply} onCancelReply={() => setReply(null)} placeholder="Message" />
    </main>
  );
}
