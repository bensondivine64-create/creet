'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AdminScreen, Chips, Empty } from '@/components/AdminUI';
import { FeedbackPanel, NotesPanel } from '@/components/console/TeamInbox';
import Avatar from '@/components/Avatar';
import { Skeletons, Stat, Title } from '@/components/console/Ui';
import { useToast } from '@/contexts/ToastContext';
import { useCachedState } from '@/lib/pageCache';
import { formatRelativeTime } from '@/lib/time';
import {
  CommunityOverview, CommunityPerson, endPoll, getCommunityOverview, pinPost, startPoll, removeLive, spotlight, startTopic, welcomeMembers,
} from '@/lib/community';

const field = 'w-full rounded-2xl border border-line bg-black px-4 py-3 text-[15px] text-fg placeholder:text-muted focus:outline-none';
const main = 'rounded-full bg-white px-4 py-2 text-[13px] font-bold text-black disabled:opacity-40';
const plain = 'rounded-full border border-line px-4 py-2 text-center text-[13px] font-semibold text-fg disabled:opacity-40';

function Person({ p, note, children }: { p: CommunityPerson; note: string; children?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-line bg-mist p-3">
      <Link href={`/u/${p.username}`} className="flex min-w-0 flex-1 items-center gap-3">
        <Avatar avatar={p.avatar} name={p.full_name} size={42} />
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold text-fg">{p.full_name}</span>
          <span className="block truncate text-xs text-muted">{note}</span>
        </span>
      </Link>
      {children}
    </div>
  );
}

export default function CommunityDesk() {
  const { showToast } = useToast();
  const [data, setData] = useCachedState<CommunityOverview | null>('community.overview', null);
  const [tab, setTab] = useState('welcome');
  const [message, setMessage] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [days, setDays] = useState(7);
  const [username, setUsername] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '', '', '']);
  const [error, setError] = useState('');

  const load = useCallback(
    () => getCommunityOverview()
      .then((d) => { setData(d); setError(''); })
      .catch((e) => setError(e instanceof Error ? e.message : 'Could not load')),
    [setData],
  );
  useEffect(() => { load(); }, [load]);

  async function run(job: () => Promise<unknown>, done: string) {
    setBusy(true);
    try {
      await job();
      showToast(done, 'success');
      await load();
      return true;
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Could not save', 'error');
      return false;
    } finally {
      setBusy(false);
    }
  }

  const waiting = data ? data.newcomers.filter((n) => !n.welcomed) : [];
  const live = data?.live;
  const current: ['pinned' | 'spotlight' | 'prompt', string, string][] = [];
  if (live?.prompt) current.push(['prompt', 'Topic', live.prompt.title]);
  if (live?.pinned) current.push(['pinned', 'Pinned post', live.pinned.content || 'Photo or video']);
  if (live?.spotlight) current.push(['spotlight', 'Spotlight', live.spotlight.user.full_name]);

  return (
    <AdminScreen title="Community" subtitle="Keep CREET friendly and busy" back="/settings">
      {error && <p className="mb-3 text-center text-sm text-red-400">{error}</p>}
      {!data && !error && <Skeletons n={5} />}
      {data && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Stat label="New this week" value={data.stats.new_members} />
            <Stat label="Active members" value={data.stats.active_members} note="posted or replied in 7 days" />
            <Stat label="Posts today" value={data.stats.posts_today} />
            <Stat label="Replies today" value={data.stats.comments_today} />
          </div>

          <div className="mt-6">
            <Chips value={tab} onChange={setTab} options={[['welcome', `Welcome (${waiting.length})`], ['quiet', `No reply (${data.quiet_posts.length})`], ['highlight', 'Highlight'], ['top', 'Top members'], ['feedback', 'Feedback'], ['admins', 'To admins']]} />
          </div>

          {tab === 'welcome' && (
            <div className="space-y-3">
              <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={3} maxLength={250} placeholder={data.welcome_message} className={field} />
              <button type="button" disabled={busy || waiting.length === 0} onClick={() => run(() => welcomeMembers(waiting.map((n) => n.id), message), 'Welcome sent')} className={`${main} w-full py-3`}>
                Welcome everyone ({waiting.length})
              </button>
              {data.newcomers.length === 0 && <Empty>No new members this week</Empty>}
              {data.newcomers.map((n) => (
                <Person key={n.id} p={n} note={`${n.role} · ${n.joined ? formatRelativeTime(n.joined) : ''}${n.posted ? ' · has posted' : ''}`}>
                  <button type="button" disabled={busy || n.welcomed} onClick={() => run(() => welcomeMembers([n.id], message), 'Welcome sent')} className={plain}>
                    {n.welcomed ? 'Welcomed' : 'Welcome'}
                  </button>
                </Person>
              ))}
            </div>
          )}

          {tab === 'quiet' && (
            <div className="space-y-3">
              {data.quiet_posts.length === 0 && <Empty>Every recent post has a reply</Empty>}
              {data.quiet_posts.map((p) => (
                <div key={p.id} className="rounded-2xl border border-line bg-mist p-4">
                  <p className="text-xs text-muted">@{p.author.username}{p.created_at ? ` · ${formatRelativeTime(p.created_at)}` : ''}</p>
                  <p className="mt-1 line-clamp-4 break-words text-sm text-fg">{p.content}</p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <Link href={`/post/${p.id}`} className={plain}>Reply</Link>
                    <button type="button" disabled={busy} onClick={() => run(() => pinPost(p.id), 'Pinned to the feed')} className={plain}>Pin to feed</button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'highlight' && (
            <>
              {current.length > 0 && (
                <div className="space-y-3">
                  {current.map(([kind, label, text]) => (
                    <div key={kind} className="flex items-center gap-3 rounded-2xl border border-line bg-mist p-4">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-muted">Live: {label}</p>
                        <p className="truncate text-sm font-semibold text-fg">{text}</p>
                      </div>
                      <button type="button" disabled={busy} onClick={() => run(() => removeLive(kind), 'Removed')} className="rounded-full bg-red-500/15 px-4 py-2 text-[13px] font-semibold text-red-400">Remove</button>
                    </div>
                  ))}
                </div>
              )}

              <Title>Poll</Title>
              {live?.poll && (
                <div className="mb-3 rounded-2xl border border-line bg-mist p-4">
                  <p className="text-sm font-semibold text-fg">{live.poll.question}</p>
                  {live.poll.options.map((o, i) => <p key={i} className="mt-1 text-xs text-muted">{o}: {live.poll?.votes[i]}</p>)}
                  <button type="button" disabled={busy} onClick={() => run(endPoll, 'Poll ended')} className="mt-3 rounded-full bg-red-500/15 px-4 py-2 text-[13px] font-semibold text-red-400">End poll</button>
                </div>
              )}
              <div className="space-y-2">
                <input value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={150} placeholder="Ask the community something" className={field} />
                {options.map((o, i) => (
                  <input key={i} value={o} onChange={(e) => setOptions(options.map((x, j) => (j === i ? e.target.value : x)))} maxLength={60} placeholder={`Option ${i + 1}${i > 1 ? ' (optional)' : ''}`} className={field} />
                ))}
                <button type="button" disabled={busy || !question.trim() || options.filter((o) => o.trim()).length < 2} onClick={async () => { if (await run(() => startPoll(question, options, days), 'Poll is live')) { setQuestion(''); setOptions(['', '', '', '']); } }} className={`${main} w-full py-3`}>Start poll</button>
                <p className="text-center text-xs text-muted">Runs for the length chosen under Topic of the week</p>
              </div>

              <Title>Topic of the week</Title>
              <div className="space-y-2">
                <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} placeholder="Show us your best work" className={field} />
                <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={300} rows={2} placeholder="Say more (optional)" className={field} />
                <Chips value={String(days)} onChange={(v) => setDays(Number(v))} options={[['1', '1 day'], ['3', '3 days'], ['7', '1 week'], ['14', '2 weeks']]} />
                <button type="button" disabled={busy || !title.trim()} onClick={async () => { if (await run(() => startTopic(title, body, days), 'Topic is live')) { setTitle(''); setBody(''); } }} className={`${main} w-full py-3`}>Start topic</button>
              </div>

              <Title>Member spotlight</Title>
              <div className="space-y-2">
                <input value={username} onChange={(e) => setUsername(e.target.value)} autoCapitalize="none" placeholder="Their username" className={field} />
                <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="Why they stand out" className={field} />
                <button type="button" disabled={busy || !username.trim()} onClick={async () => { if (await run(() => spotlight(username, note), 'Spotlight is live for a week')) { setUsername(''); setNote(''); } }} className={`${main} w-full py-3`}>Feature them</button>
              </div>
            </>
          )}

          {tab === 'feedback' && <FeedbackPanel />}
          {tab === 'admins' && <NotesPanel />}

          {tab === 'top' && (
            <div className="space-y-3">
              {data.top_members.length === 0 && <Empty>No activity this week yet</Empty>}
              {data.top_members.map((m, i) => (
                <Person key={m.id} p={m} note={`#${i + 1} · ${m.posts} posts, ${m.comments} replies`}>
                  <button type="button" onClick={() => { setUsername(m.username); setTab('highlight'); }} className={plain}>Spotlight</button>
                </Person>
              ))}
            </div>
          )}
        </>
      )}
    </AdminScreen>
  );
}
