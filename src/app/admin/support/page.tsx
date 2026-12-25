'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRequireAnyAuth } from '@/contexts/useRequireAnyAuth';
import { useToast } from '@/contexts/ToastContext';
import { AdminScreen, Chips, Empty } from '@/components/AdminUI';
import { Composer, MessageList } from '@/components/chat/ChatUI';
import { ChatMsg, Outgoing, getChat, postForm, postJson } from '@/lib/chat';

interface Ticket {
  id: number;
  status: string;
  priority: string;
  ai_summary: string | null;
  user: { full_name: string; username: string } | null;
  mine?: boolean;
  assigned_agent: { id: number; full_name: string } | null;
}
interface Open {
  status: string;
  name: string;
  username: string;
  messages: ChatMsg[];
  handled_by?: string | null;
  mine?: boolean;
}

function Thread({ id, onBack }: { id: number; onBack: () => void }) {
  const { showToast } = useToast();
  const [data, setData] = useState<Open | null>(null);
  const [reply, setReply] = useState<{ id: number; name: string; text: string } | null>(null);
  const load = useCallback(async () => setData(await getChat<Open>(`/chat/admin/${id}`)), [id]);

  useEffect(() => {
    load().catch(() => showToast('Could not load this chat', 'error'));
    const t = setInterval(() => {
      if (document.visibilityState === 'visible') load().catch(() => {});
    }, 6000);
    return () => clearInterval(t);
  }, [load]); // eslint-disable-line react-hooks/exhaustive-deps

  async function send(out: Outgoing) {
    try {
      await postForm(`/chat/admin/${id}`, out);
    } finally {
      await load().catch(() => {});
    }
  }

  async function passOn() {
    try {
      await postJson(`/chat/admin/${id}/release`);
      onBack();
    } catch {
      showToast('Could not pass on the chat', 'error');
    }
  }

  async function end() {
    if (!window.confirm('Close this support chat?')) return;
    try {
      await postJson(`/chat/admin/${id}/end`);
      onBack();
    } catch {
      showToast('Could not close the chat', 'error');
    }
  }

  const who = (m: ChatMsg) =>
    m.sender_type === 'user' ? { name: data?.name || 'User' } : { name: 'CREET Support', label: m.sender_type === 'ai' ? 'CREET AI' : undefined };

  return (
    <div className="fixed inset-x-0 top-0 z-50 flex h-[var(--vvh,100dvh)] flex-col bg-black">
      <div className="shrink-0 bg-black border-b border-line safe-top">
        <div className="flex items-center gap-3 px-3 py-2.5">
          <button type="button" onClick={onBack} aria-label="Back" className="h-9 w-9 text-xl text-white">←</button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-semibold text-white">{data?.name || 'Loading...'}</p>
            <p className="text-xs text-white/50">{data ? `@${data.username} · Ticket #${id}` : ''}</p>
          </div>
          {data?.mine && data.status !== 'resolved' && (
            <button type="button" onClick={passOn} className="shrink-0 rounded-full border border-line px-3.5 py-2 text-[13px] font-semibold text-white">Pass on</button>
          )}
          {data && !data.handled_by && data.status !== 'resolved' && (
            <button type="button" onClick={end} className="shrink-0 rounded-full border border-red-400/40 px-3.5 py-2 text-[13px] font-semibold text-red-400">End chat</button>
          )}
        </div>
      </div>
      <MessageList messages={data?.messages || []} isMine={(m) => m.sender_type === 'agent' || m.sender_type === 'ai'} who={who}
        onReply={(m) => setReply({ id: m.id, name: who(m).name, text: m.audio_url ? '🎤 Voice message' : m.content })} />
      {data?.handled_by ? (
        <p className="border-t border-line px-4 py-4 text-center text-sm text-white/60">{data.handled_by} is handling this chat</p>
      ) : (
        <Composer onSend={send} reply={reply} onCancelReply={() => setReply(null)} placeholder="Reply as support" />
      )}
    </div>
  );
}

export default function AdminSupportPage() {
  const { user, loading } = useRequireAnyAuth();
  const [tickets, setTickets] = useState<Ticket[] | null>(null);
  const [filter, setFilter] = useState('mine');
  const mineCount = useRef<number | null>(null);
  const { showToast } = useToast();
  const [open, setOpen] = useState<number | null>(null);

  // Asking for the list is what marks this agent as available.
  useEffect(() => {
    if (!user) return;
    const load = () =>
      getChat<{ tickets: Ticket[] }>('/support/admin/tickets')
        .then((r) => {
          setTickets(r.tickets);
          const n = r.tickets.filter((t) => t.mine && t.status !== 'resolved').length;
          if (mineCount.current !== null && n > mineCount.current) {
            showToast('A new chat was given to you', 'success');
            navigator.vibrate?.(200);
          }
          mineCount.current = n;
        })
        .catch(() => setTickets((old) => old ?? []));
    load();
    const t = setInterval(() => {
      if (document.visibilityState === 'visible') load();
    }, 8000);
    return () => clearInterval(t);
  }, [user, open]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading || !user) return <div className="min-h-screen bg-paper" />;

  const shown = (tickets || []).filter((t) => {
    if (filter === 'closed') return t.status === 'resolved';
    if (t.status === 'resolved') return false;
    if (filter === 'mine') return !!t.mine;
    if (filter === 'waiting') return !t.assigned_agent;
    return true;
  });

  return (
    <AdminScreen title="Support" back="/admin/more">
      <Chips value={filter} onChange={setFilter} options={[['mine', 'My chats'], ['waiting', 'Waiting'], ['all', 'All open'], ['closed', 'Closed']]} />
      <p className="mb-3 text-center text-xs text-muted">Keep this screen open to receive chats</p>
      {!tickets && <Empty>Loading...</Empty>}
      {tickets && shown.length === 0 && <Empty>No chats here</Empty>}
      <div className="space-y-2">
        {shown.map((t) => (
          <button key={t.id} type="button" onClick={() => setOpen(t.id)} className="block w-full rounded-2xl border border-line bg-mist p-4 text-left">
            <span className="flex justify-between gap-2">
              <span className="truncate text-[15px] font-semibold text-fg">{t.user?.full_name || 'User'}</span>
              <span className={`text-xs ${t.priority === 'high' ? 'text-red-400' : 'text-muted'}`}>#{t.id}</span>
            </span>
            <span className="mt-1 line-clamp-2 text-[13px] text-muted">{t.ai_summary}</span>
            <span className="mt-1.5 block text-xs text-muted">{t.mine ? 'With you' : t.assigned_agent ? `With ${t.assigned_agent.full_name}` : 'Waiting'}</span>
          </button>
        ))}
      </div>
      {open !== null && <Thread id={open} onBack={() => setOpen(null)} />}
    </AdminScreen>
  );
}
