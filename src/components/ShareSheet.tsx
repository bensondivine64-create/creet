'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { apiCall } from '@/lib/api';
import { postForm } from '@/lib/chat';
import { getConversations } from '@/lib/messages';
import { searchPeople, getWhoToFollow } from '@/lib/network';
import { useToast } from '@/contexts/ToastContext';
import Avatar from '@/components/Avatar';
import VerifiedBadge from '@/components/VerifiedBadge';

interface Person { username: string; full_name: string; avatar?: string | null; verified?: boolean }

const LINK = 'M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.700-5.700l-1 1M14 10a4 4 0 00-5.700 0l-3 3a4 4 0 005.700 5.700l1-1';
const SHARE = 'M18 8a3 3 0 100-6 3 3 0 000 6zM6 15a3 3 0 100-6 3 3 0 000 6zM18 22a3 3 0 100-6 3 3 0 000 6zM8.600 13.500l6.800 4M15.400 6.500l-6.800 4';
const CHAT = 'M21 11.500a8.500 8.500 0 01-12.300 7.600L3 21l1.900-5.700A8.500 8.500 0 1121 11.500z';
const PLANE = 'M21 3L3 10.500l6 2.500 2.500 6L21 3zM9 13l5-4';

function unique(list: Person[]) {
  return list.filter((p, i) => list.findIndex((x) => x.username === p.username) === i);
}

export default function ShareSheet({ postId, text, onClose }: { postId: number; text: string; onClose: () => void }) {
  const { showToast } = useToast();
  const [q, setQ] = useState('');
  const [recent, setRecent] = useState<Person[]>([]);
  const [found, setFound] = useState<Person[] | null>(null);
  const [picked, setPicked] = useState<Person[]>([]);
  const [sending, setSending] = useState(false);
  const url = `${window.location.origin}/post/${postId}`;

  useEffect(() => {
    const add = (list: Person[], first: boolean) =>
      setRecent((old) => unique(first ? [...list, ...old] : [...old, ...list]));
    getConversations({ limit: 20 }).then((r) => add(r.conversations.map((c) => c.participant as Person), true)).catch(() => {});
    getWhoToFollow(12).then((r) => add(r.users, false)).catch(() => {});
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = before; };
  }, []);

  useEffect(() => {
    const term = q.trim();
    if (!term) { setFound(null); return; }
    const wait = setTimeout(() => {
      searchPeople({ q: term, limit: 20 }).then((r) => setFound(r.users)).catch(() => setFound([]));
    }, 300);
    return () => clearTimeout(wait);
  }, [q]);

  const toggle = (p: Person) =>
    setPicked((list) => (list.some((x) => x.username === p.username) ? list.filter((x) => x.username !== p.username) : [...list, p].slice(0, 10)));

  async function send() {
    setSending(true);
    let failed = 0;
    for (const p of picked) {
      try {
        const res = await apiCall<{ conversation_id: number }>('/chat/start', { method: 'POST', body: { username: p.username } });
        await postForm(`/chat/${res.conversation_id}`, { text: url });
      } catch {
        failed += 1;
      }
    }
    setSending(false);
    if (failed) showToast(`Could not send to ${failed} ${failed === 1 ? 'person' : 'people'}`, 'error');
    else showToast('Sent', 'success');
    onClose();
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      showToast('Link copied', 'success');
      onClose();
    } catch {
      showToast('Could not copy link', 'error');
    }
  }

  async function more() {
    try {
      if (navigator.share) await navigator.share({ title: 'CREET', text: text.slice(0, 120), url });
      else await copy();
    } catch {
      // share menu closed
    }
  }

  const go = (to: string) => { window.open(to, '_blank'); onClose(); };
  const enc = encodeURIComponent(url);
  const targets = [
    { label: 'Share via...', icon: SHARE, color: 'bg-white text-black', run: more },
    { label: 'Copy link', icon: LINK, color: 'bg-white text-black', run: copy },
    { label: 'WhatsApp', icon: CHAT, color: 'bg-[#25D366] text-white', run: () => go(`https://wa.me/?text=${enc}`) },
    { label: 'Telegram', icon: PLANE, color: 'bg-[#2AABEE] text-white', run: () => go(`https://t.me/share/url?url=${enc}`) },
    { label: 'Messages', icon: CHAT, color: 'bg-[#0B57D0] text-white', run: () => { window.location.href = `sms:?body=${enc}`; onClose(); } },
  ];
  const people = found ?? recent;

  return createPortal(
    <div className="fixed inset-0 z-[120] flex flex-col justify-end bg-black/60">
      <button type="button" aria-label="Close" onClick={onClose} className="flex-1" />
      <div className="mx-auto flex h-[75%] w-full max-w-2xl flex-col rounded-t-3xl border-t border-line bg-black">
        <div className="mx-auto mt-2.5 h-1 w-12 rounded-full bg-neutral-700" />
        <div className="px-4 py-3">
          <label className="flex items-center gap-3 rounded-full bg-mist px-4 py-3 text-muted">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" /></svg>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="min-w-0 flex-1 bg-transparent text-[15px] text-fg focus:outline-none" />
          </label>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain border-t border-line">
          {people.length === 0 && <p className="py-8 text-center text-sm text-muted">{found ? 'No one found' : 'Search for someone to send to'}</p>}
          {people.map((p) => {
            const on = picked.some((x) => x.username === p.username);
            return (
              <button key={p.username} type="button" onClick={() => toggle(p)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left active:bg-mist">
                <Avatar avatar={p.avatar} name={p.full_name} size={46} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1">
                    <span className="truncate text-[15px] font-bold text-fg">{p.full_name}</span>
                    {p.verified && <VerifiedBadge size={14} />}
                  </span>
                  <span className="block truncate text-sm text-muted">@{p.username}</span>
                </span>
                <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${on ? 'border-[#1D9BF0] bg-[#1D9BF0]' : 'border-neutral-600'}`}>
                  {on && <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5 9-10" /></svg>}
                </span>
              </button>
            );
          })}
        </div>
        {picked.length > 0 ? (
          <div className="border-t border-line p-4">
            <button type="button" onClick={send} disabled={sending} className="w-full rounded-full bg-blue py-3 font-semibold text-black disabled:opacity-60">
              {sending ? 'Sending...' : `Send to ${picked.length}`}
            </button>
          </div>
        ) : (
          <div className="flex gap-3 overflow-x-auto border-t border-line px-3 py-4 scrollbar-hide">
            {targets.map((t) => (
              <button key={t.label} type="button" onClick={t.run} className="flex w-[72px] shrink-0 flex-col items-center gap-2 active:scale-95">
                <span className={`flex h-12 w-12 items-center justify-center rounded-full ${t.color}`}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d={t.icon} /></svg>
                </span>
                <span className="whitespace-nowrap text-xs text-muted">{t.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
