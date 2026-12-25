'use client';

import Icons from '@/components/Icons';
import { ReactNode, useEffect, useRef, useState } from 'react';
import ImagePreviewSheet from '@/components/ImagePreviewSheet';
import Avatar from '@/components/Avatar';
import { useToast } from '@/contexts/ToastContext';
import { optimizeImg } from '@/lib/img';
import { ChatMsg, Outgoing } from '@/lib/chat';

const VOICE = '\u{1F3A4} Voice message';
const PHOTO = '\u{1F4F7} Photo';
const EMOJIS = '😀 😂 🤣 😊 😍 😘 😎 🤔 😅 😢 😭 😡 🙏 👍 👎 👏 🙌 💪 🔥 ❤️ 💔 🎉 ✅ ❌ 👀 🤝 💯 😴 🤗 😉 🙄 😳 🥺 😁 🤦 🤷 💰 📦 🚚 👋'.split(' ');

function clock(total: number) {
  const s = Math.max(0, Math.floor(total));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
const bubbleTime = (iso: string) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
function dayLabel(iso: string) {
  const d = new Date(iso);
  const y = new Date();
  y.setDate(y.getDate() - 1);
  if (d.toDateString() === new Date().toDateString()) return 'Today';
  if (d.toDateString() === y.toDateString()) return 'Yesterday';
  return d.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'short' });
}

function Icon({ d, size = 22 }: { d: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}
const MIC = 'M12 15a3 3 0 003-3V6a3 3 0 00-6 0v6a3 3 0 003 3zM5 11a7 7 0 0014 0M12 18v3';
const SEND = 'M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z';

function VoiceNote({ m, avatar, name, mine }: { m: ChatMsg; avatar?: string | null; name: string; mine: boolean }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [at, setAt] = useState(0);
  const [speed, setSpeed] = useState(1);
  const total = m.audio_seconds || 1;
  const stored = (m.audio_peaks || '').split(',').map(Number).filter(Boolean);
  const bars = stored.length ? stored : Array.from({ length: 36 }, (_, i) => 20 + ((i * 37) % 60));
  const done = Math.min(1, at / total);

  useEffect(() => {
    const stopOthers = (e: Event) => {
      if ((e as CustomEvent).detail !== m.id) audio.current?.pause();
    };
    window.addEventListener('creet:voice', stopOthers);
    return () => window.removeEventListener('creet:voice', stopOthers);
  }, [m.id]);

  function toggle() {
    const a = audio.current;
    if (!a) return;
    if (playing) { a.pause(); return; }
    window.dispatchEvent(new CustomEvent('creet:voice', { detail: m.id }));
    a.playbackRate = speed;
    a.play().catch(() => setPlaying(false));
  }

  function nextSpeed() {
    const s = speed === 1 ? 1.5 : speed === 1.5 ? 2 : 1;
    setSpeed(s);
    if (audio.current) audio.current.playbackRate = s;
  }

  return (
    <div className="flex items-center gap-2.5 py-1" style={{ width: 'min(68vw, 270px)' }}>
      <audio ref={audio} src={m.audio_url as string} preload="none"
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onEnded={() => { setPlaying(false); setAt(0); }}
        onTimeUpdate={(e) => setAt(e.currentTarget.currentTime)} />
      <button type="button" onClick={toggle} aria-label={playing ? 'Pause' : 'Play'} className="h-9 w-9 shrink-0 flex items-center justify-center">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
          <path d={playing ? 'M6 5h4v14H6zM14 5h4v14h-4z' : 'M7 4l13 8-13 8z'} />
        </svg>
      </button>
      <div className="min-w-0 flex-1">
        <div className="flex h-7 items-center gap-[2px]"
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            const t = ((e.clientX - r.left) / r.width) * total;
            if (audio.current) audio.current.currentTime = t;
            setAt(t);
          }}>
          {bars.map((h, i) => (
            <span key={i} className="flex-1 rounded-full" style={{ height: `${Math.max(12, h)}%`, background: 'currentColor', opacity: i / bars.length < done ? 1 : 0.3 }} />
          ))}
        </div>
        <span className="text-[11px] opacity-60">{clock(playing || at ? at : total)}</span>
      </div>
      {playing || at ? (
        <button type="button" onClick={nextSpeed} className="h-10 w-10 shrink-0 rounded-full bg-black text-[12px] font-bold text-white">{speed}×</button>
      ) : (
        <span className="relative shrink-0">
          <Avatar avatar={avatar} name={name} size={40} />
          <span className={`absolute -bottom-1 -left-1 `}><Icon d={MIC} size={16} /></span>
        </span>
      )}
    </div>
  );
}

function Ticks({ m }: { m: ChatMsg }) {
  if (m.state === 'sending') return <span aria-label="Sending" className="opacity-60"><Icons name="clock" size={11} /></span>;
  if (m.state === 'failed') return null;
  return (
    <span className="flex items-center rounded-full bg-neutral-800 px-1 py-0.5" aria-label={m.read ? 'Seen' : 'Sent'}>
      <svg width="16" height="10" viewBox="0 0 18 12" fill="none" stroke="currentColor" strokeWidth={m.read ? 2.2 : 1.6} strokeLinecap="round" strokeLinejoin="round"
        className={m.read ? 'text-white' : 'text-neutral-500'}>
        <path d="M1 6.5l3.5 3.5L12 2M8 10l8-8" />
      </svg>
    </span>
  );
}

function Bubble({ m, mine, avatar, name, label, onReply, onImage, onJump, onRetry }: {
  m: ChatMsg; mine: boolean; avatar?: string | null; name: string; label?: string;
  onReply: () => void; onImage: (url: string) => void; onJump: (id: number) => void; onRetry?: (id: number) => void;
}) {
  const [dx, setDx] = useState(0);
  const start = useRef<{ x: number; y: number } | null>(null);
  const hideText = (m.audio_url && m.content === VOICE) || (m.image_url && m.content === PHOTO);

  return (
    <div id={`msg-${m.id}`} className={`flex items-center ${mine ? 'justify-end' : 'justify-start'}`}
      style={{ touchAction: 'pan-y' }}
      onTouchStart={(e) => { start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
      onTouchMove={(e) => {
        if (!start.current) return;
        const x = e.touches[0].clientX - start.current.x;
        const y = Math.abs(e.touches[0].clientY - start.current.y);
        setDx(x > 10 && x > y ? Math.min(70, x) : 0);
      }}
      onTouchEnd={() => { if (dx > 50) onReply(); setDx(0); start.current = null; }}
      onContextMenu={(e) => { e.preventDefault(); onReply(); }}>
      <div className={`max-w-[84%] rounded-2xl px-2.5 py-1.5 text-[15px] leading-snug ${mine ? 'bg-blue text-black rounded-tr-md' : 'bg-mist text-fg rounded-tl-md'}`}
        style={{ transform: `translateX(${dx}px)`, transition: dx ? 'none' : 'transform .2s' }}>
        {label && <p className="px-0.5 pb-0.5 text-[12px] font-semibold opacity-60">{label}</p>}
        {m.reply && (
          <button type="button" onClick={() => onJump(m.reply!.id)} className="mb-1 block w-full rounded-lg border-l-4 border-current bg-neutral-500/15 px-2.5 py-1.5 text-left">
            <span className="block text-[12px] font-semibold">{m.reply.name}</span>
            <span className="line-clamp-3 text-[13px] opacity-60 whitespace-pre-wrap">{m.reply.text}</span>
          </button>
        )}
        {m.image_url && (
          <button type="button" onClick={() => onImage(m.image_url as string)} className="block overflow-hidden rounded-xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={optimizeImg(m.image_url, 700)} alt="Photo" className="max-h-72 max-w-full object-cover" />
          </button>
        )}
        {m.audio_url && <VoiceNote m={m} mine={mine} avatar={avatar} name={name} />}
        {!hideText && m.content ? (
          <p className="px-1 whitespace-pre-wrap break-words">
            {m.content.split(/(https?:\/\/\S+)/).map((part, i) => (i % 2
              ? <a key={i} href={part} target="_blank" rel="noreferrer" className="break-all underline">{part}</a>
              : part))}
            <span className="float-right ml-2 mt-1.5 flex items-center gap-1 text-[10px] leading-4">
              <span className="opacity-50">{bubbleTime(m.created_at)}</span>
              {mine && <Ticks m={m} />}
            </span>
          </p>
        ) : (
          <p className="flex items-center justify-end gap-1 px-1 text-[10px] leading-4">
            <span className="opacity-50">{bubbleTime(m.created_at)}</span>
            {mine && <Ticks m={m} />}
          </p>
        )}
        {m.state === 'failed' && (
          <button type="button" onClick={() => onRetry?.(m.id)} className="px-1 text-[12px] font-semibold text-red-500">Not sent · Tap to retry</button>
        )}
      </div>
    </div>
  );
}

export function MessageList({ messages, isMine, who, onReply, empty, footer, onRetry }: {
  messages: ChatMsg[];
  isMine: (m: ChatMsg) => boolean;
  who: (m: ChatMsg) => { name: string; avatar?: string | null; label?: string };
  onReply: (m: ChatMsg) => void;
  empty?: ReactNode;
  footer?: ReactNode;
  onRetry?: (id: number) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  const stick = useRef(true);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const watch = new ResizeObserver(() => { if (stick.current) el.scrollTo({ top: el.scrollHeight }); });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  const [image, setImage] = useState<string | null>(null);
  const lastId = messages.length ? messages[messages.length - 1].id : 0;

  useEffect(() => {
    const el = box.current;
    if (!el || !lastId) return;
    const near = el.scrollHeight - el.scrollTop - el.clientHeight < 300;
    const last = messages[messages.length - 1];
    if (first.current || near || isMine(last)) el.scrollTo({ top: el.scrollHeight });
    first.current = false;
  }, [lastId]); // eslint-disable-line react-hooks/exhaustive-deps

  function jump(id: number) {
    const el = document.getElementById(`msg-${id}`);
    if (!el) return;
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    el.animate([{ background: 'rgba(255,255,255,0.18)' }, { background: 'transparent' }], { duration: 1200 });
  }

  let day = '';
  return (
    <div ref={box} onScroll={(e) => { const el = e.currentTarget; stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80; }} className="flex-1 min-h-0 overflow-y-auto bg-black px-3 py-3">
      {messages.length === 0 && empty}
      {messages.map((m) => {
        const d = dayLabel(m.created_at);
        const newDay = d !== day;
        day = d;
        const w = who(m);
        return (
          <div key={m.id} className="mt-1.5">
            {newDay && <p className="my-3 text-center"><span className="rounded-lg bg-mist px-3 py-1 text-[11px] text-white/60">{d}</span></p>}
            {m.sender_type === 'system' ? (
              <p className="my-3 text-center"><span className="inline-block max-w-[85%] rounded-xl bg-mist px-4 py-2 text-[12px] text-white/70">{m.content}</span></p>
            ) : (
              <Bubble m={m} mine={isMine(m)} name={w.name} avatar={w.avatar} label={w.label} onReply={() => { if (m.id > 0) onReply(m); }} onImage={setImage} onJump={jump} onRetry={onRetry} />
            )}
          </div>
        );
      })}
      {footer}
      {image && (
        <button type="button" onClick={() => setImage(null)} aria-label="Close photo" className="fixed inset-0 z-[60] flex items-center justify-center bg-black/95 p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image} alt="" className="max-h-full max-w-full object-contain" />
        </button>
      )}
    </div>
  );
}

export function Composer({ onSend, reply, onCancelReply, onActivity, placeholder = 'Message' }: {
  onSend: (out: Outgoing) => Promise<void>;
  reply: { id: number; name: string; text: string } | null;
  onCancelReply: () => void;
  placeholder?: string;
  onActivity?: (kind: '' | 'typing' | 'recording') => void;
}) {
  const { showToast } = useToast();
  const [text, setText] = useState('');
  const [emoji, setEmoji] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [live, setLive] = useState<number[]>([]);
  const gallery = useRef<HTMLInputElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = input.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 144)}px`;
  }, [text, recording]);

  // keeps the chat above the phone keyboard
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    const root = document.documentElement;
    const fit = () => {
      root.style.setProperty('--vvh', `${view.height}px`);
      window.scrollTo(0, 0);
    };
    fit();
    view.addEventListener('resize', fit);
    view.addEventListener('scroll', fit);
    return () => {
      view.removeEventListener('resize', fit);
      view.removeEventListener('scroll', fit);
      root.style.removeProperty('--vvh');
    };
  }, []);
  const camera = useRef<HTMLInputElement>(null);
  const rec = useRef<{ recorder: MediaRecorder; stream: MediaStream; ctx: AudioContext; timer: ReturnType<typeof setInterval>; levels: number[]; start: number; keep: boolean } | null>(null);
  const starting = useRef(false);
  const alive = useRef(true);

  useEffect(() => {
    if (recording) { onActivity?.('recording'); return; }
    if (!text.trim()) { onActivity?.(''); return; }
    onActivity?.('typing');
    const idle = setTimeout(() => onActivity?.(''), 4000);
    return () => clearTimeout(idle);
  }, [text, recording]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; finish(false); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // never wait for the server: the bubble shows the progress
  function send(out: Outgoing) {
    onSend({ ...out, replyTo: reply?.id }).catch((err) => showToast(err instanceof Error ? err.message : 'Could not send', 'error'));
    onCancelReply();
  }

  function sendText() {
    const t = text.trim();
    if (!t) return;
    setText('');
    setEmoji(false);
    send({ text: t });
  }

  async function record() {
    if (starting.current || rec.current) return;
    starting.current = true;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!alive.current) { stream.getTracks().forEach((t) => t.stop()); return; }
      const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'].find((t) => MediaRecorder.isTypeSupported(t));
      const recorder = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
      const ctx = new AudioContext();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const buf = new Uint8Array(analyser.fftSize);
      const chunks: Blob[] = [];
      const levels: number[] = [];
      const start = Date.now();
      recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      recorder.onstop = () => {
        const r = rec.current;
        rec.current = null;
        stream.getTracks().forEach((t) => t.stop());
        ctx.close();
        if (!r) return;
        if (alive.current) setRecording(false);
        const length = Math.round((Date.now() - start) / 1000);
        if (!r.keep || length < 1) return;
        const mime = recorder.mimeType || 'audio/webm';
        const file = new File(chunks, mime.includes('mp4') ? 'voice.m4a' : 'voice.webm', { type: mime });
        const step = Math.max(1, levels.length / 36);
        const peaks = Array.from({ length: Math.min(36, levels.length) }, (_, i) => levels[Math.floor(i * step)]).join(',');
        send({ audio: file, seconds: length, peaks });
      };
      const timer = setInterval(() => {
        analyser.getByteTimeDomainData(buf);
        let max = 0;
        for (let i = 0; i < buf.length; i++) max = Math.max(max, Math.abs(buf[i] - 128));
        levels.push(Math.min(99, Math.max(8, Math.round((max / 128) * 160))));
        setLive(levels.slice(-32));
        const s = (Date.now() - start) / 1000;
        setSeconds(s);
        if (s >= 180) finish(true);
      }, 100);
      rec.current = { recorder, stream, ctx, timer, levels, start, keep: false };
      recorder.start();
      setSeconds(0);
      setLive([]);
      setEmoji(false);
      setRecording(true);
    } catch {
      showToast('Allow microphone access to record', 'error');
    } finally {
      starting.current = false;
    }
  }

  function finish(keep: boolean) {
    const r = rec.current;
    if (!r || r.recorder.state === 'inactive') return;
    r.keep = keep;
    clearInterval(r.timer);
    r.recorder.stop();
  }

  function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (!f.type.startsWith('image/')) { showToast('Please choose an image', 'error'); return; }
    if (f.size > 8 * 1024 * 1024) { showToast('Image must be under 8MB', 'error'); return; }
    setPhoto(f);
  }

  const round = 'h-12 w-12 shrink-0 rounded-full bg-blue text-black flex items-center justify-center active:scale-95 disabled:opacity-50';

  return (
    <div className="shrink-0 bg-black px-2 pt-1.5" style={{ paddingBottom: 'calc(0.5rem + env(safe-area-inset-bottom))' }}>
      {reply && (
        <div className="mb-1.5 flex items-start gap-2 rounded-xl border-l-4 border-white bg-mist px-3 py-2">
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-semibold text-fg">{reply.name}</p>
            <p className="line-clamp-2 text-[13px] text-white/60">{reply.text}</p>
          </div>
          <button type="button" onClick={onCancelReply} aria-label="Cancel reply" className="text-white/60 px-1">✕</button>
        </div>
      )}
      {recording ? (
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => finish(false)} aria-label="Delete recording" className="h-12 w-12 shrink-0 rounded-full bg-mist text-red-400 flex items-center justify-center">
            <Icon d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
          </button>
          <div className="flex h-12 min-w-0 flex-1 items-center gap-3 rounded-full bg-mist px-4">
            <span className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-red-500" />
            <span className="shrink-0 text-sm text-white tabular-nums">{clock(seconds)}</span>
            <div className="flex h-6 flex-1 items-center justify-end gap-[2px] overflow-hidden">
              {live.map((h, i) => <span key={i} className="w-[3px] shrink-0 rounded-full bg-white/50" style={{ height: `${h}%` }} />)}
            </div>
          </div>
          <button type="button" onClick={() => finish(true)} aria-label="Send voice note" className={round}><Icon d={SEND} /></button>
        </div>
      ) : (
        <div className="flex items-end gap-2">
          <div className="flex min-h-12 min-w-0 flex-1 items-end rounded-3xl bg-mist px-1.5 text-white/55">
            <button type="button" onClick={() => setEmoji((v) => !v)} aria-label="Emoji" className="h-12 w-10 shrink-0 flex items-center justify-center">
              <Icon d="M12 21a9 9 0 100-18 9 9 0 000 18zM8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01" />
            </button>
            <textarea ref={input} value={text} rows={1} placeholder={placeholder}
              onChange={(e) => setText(e.target.value)} onFocus={() => setEmoji(false)}
              className="min-w-0 flex-1 max-h-36 resize-none overflow-y-auto scrollbar-hide placeholder:whitespace-nowrap bg-transparent py-3 text-[16px] leading-6 text-white placeholder:text-white/45 focus:outline-none" />
            <button type="button" onClick={() => gallery.current?.click()} aria-label="Attach photo" className="h-12 w-10 shrink-0 flex items-center justify-center">
              <Icon d="M21 11l-8.5 8.5a5 5 0 01-7-7L14 4a3.5 3.5 0 015 5l-8.5 8.5a2 2 0 01-3-3L15 7" />
            </button>
            {!text && (
              <button type="button" onClick={() => camera.current?.click()} aria-label="Camera" className="h-12 w-10 shrink-0 flex items-center justify-center">
                <Icon d="M4 8h3l2-3h6l2 3h3v11H4zM12 16a3 3 0 100-6 3 3 0 000 6z" />
              </button>
            )}
          </div>
          {text.trim() ? (
            <button type="button" onClick={sendText} onPointerDown={(e) => e.preventDefault()} aria-label="Send" className={round}><Icon d={SEND} /></button>
          ) : (
            <button type="button" onClick={record} aria-label="Record voice note" className={round}>
              <Icon d={MIC} />
            </button>
          )}
        </div>
      )}
      {emoji && !recording && (
        <div className="mt-2 grid max-h-44 grid-cols-8 gap-1 overflow-y-auto">
          {EMOJIS.map((x) => <button key={x} type="button" onClick={() => setText((t) => t + x)} className="py-1.5 text-2xl">{x}</button>)}
        </div>
      )}
      <input ref={gallery} type="file" accept="image/*" onChange={pick} className="hidden" />
      <input ref={camera} type="file" accept="image/*" capture="environment" onChange={pick} className="hidden" />
      {photo && (
        <ImagePreviewSheet file={photo} busy={false} confirmLabel="Send" onCancel={() => setPhoto(null)}
          onConfirm={async (f: File) => { setPhoto(null); send({ image: f }); }} />
      )}
    </div>
  );
}
