'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Chips, Empty } from '@/components/AdminUI';
import Avatar from '@/components/Avatar';
import { Skeletons, Stat } from '@/components/console/Ui';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { formatRelativeTime } from '@/lib/time';
import { FeedbackList, getFeedback, getNotes, replyNote, sendNote, TeamNote, thankForFeedback } from '@/lib/community';

const field = 'w-full rounded-2xl border border-line bg-black px-4 py-3 text-[15px] text-fg placeholder:text-muted focus:outline-none';
const plain = 'rounded-full border border-line py-2.5 text-center text-[13px] font-semibold text-fg disabled:opacity-40';
const main = 'rounded-full bg-white py-2.5 text-[13px] font-bold text-black disabled:opacity-40';

function Stars({ n }: { n: number }) {
  return (
    <span aria-label={`${n} out of 5`} className="text-sm tracking-wider">
      <span className="text-yellow-400">{'★'.repeat(n)}</span>
      <span className="text-white/20">{'★'.repeat(5 - n)}</span>
    </span>
  );
}

/** What users said about CREET. */
export function FeedbackPanel() {
  const { showToast } = useToast();
  const [filter, setFilter] = useState('new');
  const [data, setData] = useState<FeedbackList | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(
    () => getFeedback(filter)
      .then((d) => { setData(d); setError(''); })
      .catch((e) => setError(e instanceof Error ? e.message : 'Could not load')),
    [filter],
  );
  useEffect(() => { setData(null); load(); }, [load]);

  async function run(job: () => Promise<unknown>, done: string) {
    setBusy(true);
    try {
      await job();
      showToast(done, 'success');
      await load();
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Could not save', 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      {error && <p className="text-center text-sm text-red-400">{error}</p>}
      {data && (
        <div className="grid grid-cols-2 gap-3">
          <Stat label="Average rating, 30 days" value={data.average ?? '-'} />
          <Stat label="Feedback, 30 days" value={data.count} note={`${(data.stars['1'] || 0) + (data.stars['2'] || 0)} unhappy`} />
        </div>
      )}
      <Chips value={filter} onChange={setFilter} options={[['new', 'New'], ['low', 'Unhappy'], ['all', 'All']]} />
      {!data && !error && <Skeletons />}
      {data && data.items.length === 0 && <Empty>No feedback here</Empty>}
      {data?.items.map((f) => (
        <div key={f.id} className="rounded-2xl border border-line bg-mist p-4">
          <div className="flex items-center gap-3">
            <Link href={`/u/${f.user.username}`} className="flex min-w-0 flex-1 items-center gap-3">
              <Avatar avatar={f.user.avatar} name={f.user.full_name} size={36} />
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-fg">{f.user.full_name}</span>
                <span className="block text-xs text-muted">{f.created_at ? formatRelativeTime(f.created_at) : ''}</span>
              </span>
            </Link>
            <Stars n={f.rating} />
          </div>
          {f.comment && <p className="mt-2 whitespace-pre-wrap break-words text-sm text-fg">{f.comment}</p>}
          {f.status !== 'new' && <p className="mt-2 text-xs font-semibold text-muted">{f.status === 'escalated' ? 'Sent to admins' : 'Thanked'}</p>}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" disabled={busy || f.status === 'handled'} onClick={() => run(() => thankForFeedback(f.id), 'Thank you sent')} className={plain}>Say thanks</button>
            <button type="button" disabled={busy || f.status === 'escalated'} onClick={() => run(() => sendNote('', f.rating <= 2, f.id), 'Sent to admins')} className={main}>Send to admins</button>
          </div>
        </div>
      ))}
    </div>
  );
}

/** Notes between the team and the admins. Admins reply, others send. */
export function NotesPanel() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [notes, setNotes] = useState<TeamNote[] | null>(null);
  const [message, setMessage] = useState('');
  const [urgent, setUrgent] = useState(false);
  const [replies, setReplies] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => getNotes().then((r) => setNotes(r.notes)).catch(() => setNotes([])), []);
  useEffect(() => { load(); }, [load]);

  async function run(job: () => Promise<unknown>, done: string) {
    setBusy(true);
    try {
      await job();
      showToast(done, 'success');
      await load();
      return true;
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Could not send', 'error');
      return false;
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      {!user?.is_admin && (
        <div className="space-y-2">
          <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={3} maxLength={500} placeholder="An idea, a problem or a complaint the admins should know" className={field} />
          <label className="flex items-center gap-2 text-sm text-fg">
            <input type="checkbox" checked={urgent} onChange={(e) => setUrgent(e.target.checked)} /> Urgent
          </label>
          <button type="button" disabled={busy || !message.trim()} onClick={async () => { if (await run(() => sendNote(message, urgent), 'Sent to admins')) { setMessage(''); setUrgent(false); } }} className={`${main} w-full`}>Send to admins</button>
        </div>
      )}
      {!notes && <Skeletons />}
      {notes && notes.length === 0 && <Empty>No notes yet</Empty>}
      {notes?.map((n) => (
        <div key={n.id} className={`rounded-2xl border bg-mist p-4 ${n.urgent && !n.done ? 'border-red-500/50' : 'border-line'}`}>
          <p className="text-xs text-muted">
            {n.from}{n.created_at ? ` · ${formatRelativeTime(n.created_at)}` : ''}{n.urgent ? ' · urgent' : ''}{n.done ? ' · done' : ''}
          </p>
          <p className="mt-1 whitespace-pre-wrap break-words text-sm text-fg">{n.message}</p>
          {n.reply && <p className="mt-2 rounded-xl bg-black px-3 py-2 text-sm text-fg"><span className="font-semibold">{n.replied_by || 'Admin'}: </span>{n.reply}</p>}
          {user?.is_admin && !n.done && (
            <div className="mt-3 space-y-2">
              <input value={replies[n.id] || ''} onChange={(e) => setReplies({ ...replies, [n.id]: e.target.value })} maxLength={500} placeholder="Reply (optional)" className={field} />
              <button type="button" disabled={busy} onClick={() => run(() => replyNote(n.id, replies[n.id] || ''), 'Done')} className={`${main} w-full`}>{replies[n.id]?.trim() ? 'Reply and close' : 'Mark as done'}</button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
