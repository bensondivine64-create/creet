'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { useConfirm } from '@/contexts/ConfirmContext';
import { useToast } from '@/contexts/ToastContext';
import { AdminScreen, Chips, Search, Empty, Sheet, action } from '@/components/AdminUI';
import Avatar from '@/components/Avatar';
import VerifiedBadge from '@/components/VerifiedBadge';
import { getMember, getMembers, Member, MemberDetail, setBadge, suspend, unsuspend } from '@/lib/console';
import { makeAdmin, removeAdmin } from '@/lib/admin';
import { formatRelativeTime, parseTime } from '@/lib/time';
import { Skeletons, Stat } from '@/components/console/Ui';

const FILTERS: [string, string][] = [['all', 'All'], ['online', 'Online'], ['new', 'New'], ['verified', 'Verified'], ['suspended', 'Suspended'], ['buyer', 'Buyers'], ['freelancer', 'Freelancers'], ['vendor', 'Vendors']];
const TIMES: [string, string][] = [['1h', '1 hour'], ['6h', '6 hours'], ['24h', '24 hours'], ['7d', '7 days'], ['30d', '30 days'], ['forever', 'Permanent']];

export default function UsersManager() {
  const { user } = useAuth();
  const confirmDialog = useConfirm();
  const { showToast } = useToast();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [list, setList] = useState<Member[] | null>(null);
  const [total, setTotal] = useState(0);
  const [openId, setOpenId] = useState<number | null>(null);
  const [detail, setDetail] = useState<MemberDetail | null>(null);
  const [banning, setBanning] = useState(false);
  const [duration, setDuration] = useState('6h');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  // a report can link straight to one person: /staff/users?id=5
  useEffect(() => {
    const id = Number(new URLSearchParams(window.location.search).get('id'));
    if (id) setOpenId(id);
  }, []);

  useEffect(() => {
    let alive = true;
    setList(null);
    const t = setTimeout(() => {
      getMembers(q.trim(), filter)
        .then((r) => { if (alive) { setList(r.users); setTotal(r.total); } })
        .catch(() => { if (alive) { setList([]); showToast('Could not load users', 'error'); } });
    }, q ? 300 : 0);
    return () => { alive = false; clearTimeout(t); };
  }, [q, filter]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadDetail = useCallback((id: number) => {
    getMember(id).then(setDetail).catch(() => showToast('Could not load this user', 'error'));
  }, [showToast]);

  useEffect(() => {
    setDetail(null);
    setBanning(false);
    setReason('');
    if (openId) loadDetail(openId);
  }, [openId, loadDetail]);

  async function more() {
    try {
      const r = await getMembers(q.trim(), filter, list?.length || 0);
      setList((old) => [...(old || []), ...r.users]);
    } catch {
      showToast('Could not load more', 'error');
    }
  }

  async function run(job: () => Promise<unknown>, done: string) {
    if (!openId) return;
    setBusy(true);
    try {
      const updated = (await job()) as Partial<Member>;
      setList((old) => (old || []).map((m) => (m.id === openId ? { ...m, ...updated } : m)));
      loadDetail(openId);
      setBanning(false);
      showToast(done, 'success');
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Could not save', 'error');
    } finally {
      setBusy(false);
    }
  }

  async function adminToggle(d: MemberDetail) {
    const ok = await confirmDialog({ title: d.is_admin ? 'Remove admin access?' : 'Give full admin access?', confirmLabel: 'Confirm', danger: true });
    if (ok) run(() => (d.is_admin ? removeAdmin(d.id) : makeAdmin(d.id)).then(() => ({ is_admin: !d.is_admin })), 'Updated');
  }

  const d = detail;
  return (
    <AdminScreen title="Users" subtitle={list ? `${total.toLocaleString()} found` : 'Loading...'}>
      <Search value={q} onChange={setQ} placeholder="Name, username or email" />
      <Chips value={filter} onChange={setFilter} options={FILTERS} />
      {!list && <Skeletons />}
      {list && list.length === 0 && <Empty>No users found</Empty>}
      <div className="divide-y divide-white/10">
        {(list || []).map((m) => (
          <button key={m.id} type="button" onClick={() => setOpenId(m.id)} className="flex w-full items-center gap-3 py-3 text-left active:opacity-60">
            <span className="relative shrink-0">
              <Avatar avatar={m.avatar} name={m.full_name} size={46} />
              {m.online && <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-black bg-green-500" />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5 text-[15px] font-semibold text-fg"><span className="truncate">{m.full_name}</span>{m.badge && <VerifiedBadge size={13} />}</span>
              <span className="block truncate text-xs text-muted">@{m.username} · {m.role}{m.is_admin ? ' · admin' : ''}</span>
            </span>
            {m.suspended && <span className="rounded-full bg-red-500/15 px-2.5 py-1 text-[10px] font-bold text-red-400">Suspended</span>}
          </button>
        ))}
      </div>
      {list && list.length < total && <button type="button" onClick={more} className={`${action} mt-4 text-center text-fg`}>Show more</button>}

      {openId && (
        <Sheet onClose={() => setOpenId(null)}>
          {!d && <Skeletons />}
          {d && (
            <>
              <div className="flex items-center gap-3">
                <Avatar avatar={d.avatar} name={d.full_name} size={56} />
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 font-display text-lg font-bold text-fg"><span className="truncate">{d.full_name}</span>{d.badge && <VerifiedBadge size={15} />}</p>
                  <p className="truncate text-xs text-muted">@{d.username} · {d.role}{d.country ? ` · ${d.country}` : ''}</p>
                  <p className="truncate text-xs text-muted">{d.email}{d.email_confirmed ? '' : ' (not confirmed)'}</p>
                </div>
              </div>
              <p className="mt-3 text-xs text-muted">
                {d.created_at ? `Joined ${parseTime(d.created_at).toLocaleDateString()}` : ''}
                {d.online ? ' · online now' : d.last_active ? ` · last seen ${formatRelativeTime(d.last_active)}` : ''}
              </p>
              <div className="mt-3 grid grid-cols-3 gap-2">
                <Stat label="Posts" value={d.posts} />
                <Stat label="Listings" value={d.listings} />
                <Stat label="Reports" value={d.reports} tone={d.reports ? 'text-yellow-400' : 'text-fg'} />
              </div>

              {d.suspended && (
                <div className="mt-3 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
                  <p className="font-semibold">{d.until ? `Suspended until ${parseTime(d.until).toLocaleString()}` : 'Suspended permanently'}</p>
                  {d.reason && <p className="mt-1 text-xs">{d.reason}</p>}
                </div>
              )}

              {banning ? (
                <div className="mt-4">
                  <p className="mb-2 text-sm font-semibold text-fg">How long?</p>
                  <div className="grid grid-cols-3 gap-2">
                    {TIMES.map(([v, label]) => (
                      <button key={v} type="button" onClick={() => setDuration(v)} className={`rounded-full border py-2.5 text-[13px] font-semibold ${duration === v ? 'border-white bg-white text-black' : 'border-line text-fg'}`}>{label}</button>
                    ))}
                  </div>
                  <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={200} placeholder="Reason (the user will see it)"
                    className="mt-3 w-full rounded-2xl border border-line bg-black px-4 py-3 text-[15px] text-fg placeholder:text-muted focus:outline-none" />
                  <button type="button" disabled={busy || !reason.trim()} onClick={() => run(() => suspend(d.id, duration, reason.trim()), 'Account suspended')}
                    className="mt-3 w-full rounded-full bg-red-500 py-3.5 text-sm font-bold text-white disabled:opacity-40">Suspend account</button>
                  <button type="button" onClick={() => setBanning(false)} className="w-full py-3 text-sm font-semibold text-muted">Cancel</button>
                </div>
              ) : (
                <div className="mt-4 space-y-2">
                  <Link href={`/u/${d.username}`} className={`${action} block text-fg`}>View profile</Link>
                  {!d.is_admin && d.id !== user?.id && (
                    <>
                      <button type="button" disabled={busy} onClick={() => run(() => setBadge(d.id, !d.is_verified), d.is_verified ? 'Badge removed' : 'Badge given')} className={`${action} text-fg`}>
                        {d.is_verified ? 'Remove verification badge' : 'Give verification badge'}
                        {d.premium && <span className="block text-xs font-normal text-muted">Has Premium, which also shows a badge</span>}
                      </button>
                      {d.suspended
                        ? <button type="button" disabled={busy} onClick={() => run(() => unsuspend(d.id), 'Account restored')} className={`${action} text-green-400`}>Lift suspension now</button>
                        : <button type="button" onClick={() => setBanning(true)} className={`${action} text-red-400`}>Suspend account</button>}
                    </>
                  )}
                  {user?.is_admin && d.id !== user.id && (
                    <button type="button" disabled={busy} onClick={() => adminToggle(d)} className={`${action} text-fg`}>{d.is_admin ? 'Remove admin' : 'Make admin'}</button>
                  )}
                </div>
              )}

              {d.history.length > 0 && (
                <div className="mt-5">
                  <p className="mb-2 text-sm font-semibold text-fg">Team history ({d.times_suspended} suspension{d.times_suspended === 1 ? '' : 's'})</p>
                  <div className="divide-y divide-white/10">
                    {d.history.map((h, i) => (
                      <div key={i} className="py-2.5">
                        <p className="text-[13px] capitalize text-fg">{h.action.replace(/_/g, ' ')}</p>
                        <p className="text-xs text-muted">{h.by}{h.created_at ? ` · ${formatRelativeTime(h.created_at)}` : ''}{h.detail ? ` · ${h.detail}` : ''}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </Sheet>
      )}
    </AdminScreen>
  );
}
