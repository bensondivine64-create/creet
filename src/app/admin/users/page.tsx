'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRequireAdmin } from '@/contexts/useRequireAdmin';
import { getAdminUsers, verifyUser, unverifyUser, suspendUser, activateUser, makeAdmin, removeAdmin, AdminUser } from '@/lib/admin';
import { useConfirm } from '@/contexts/ConfirmContext';
import { useToast } from '@/contexts/ToastContext';
import { AdminScreen, Chips, Search, Empty, Sheet, action } from '@/components/AdminUI';

export default function AdminUsersPage() {
  const { user, loading } = useRequireAdmin();
  const confirmDialog = useConfirm();
  const { showToast } = useToast();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');
  const [busy, setBusy] = useState(true);
  const [openId, setOpenId] = useState<number | null>(null);
  const open = users.find((u) => u.id === openId);

  useEffect(() => {
    if (!user) return;
    const timer = setTimeout(() => {
      setBusy(true);
      const isStatus = filter === 'suspended';
      getAdminUsers({ search, role: isStatus ? '' : filter, status: isStatus ? filter : '' })
        .then((r) => { setUsers(r.users); setTotal(r.total); })
        .catch(() => showToast('Could not load users', 'error'))
        .finally(() => setBusy(false));
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, search, filter]);

  async function act(fn: (id: number) => Promise<unknown>, u: AdminUser, ask?: string) {
    setOpenId(null);
    if (ask && !(await confirmDialog({ title: ask, confirmLabel: 'Confirm', danger: true }))) return;
    try {
      const updated = (await fn(u.id)) as AdminUser;
      setUsers((prev) => prev.map((x) => (x.id === u.id ? { ...x, ...updated } : x)));
      showToast('Updated', 'success');
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Could not update', 'error');
    }
  }

  if (loading || !user) return <div className="min-h-screen bg-paper" />;

  return (
    <AdminScreen title="Users" subtitle={`${total} found`}>
      <Search value={search} onChange={setSearch} placeholder="Name, username or email" />
      <Chips value={filter} onChange={setFilter} options={[['', 'All'], ['buyer', 'Buyers'], ['freelancer', 'Freelancers'], ['vendor', 'Vendors'], ['suspended', 'Suspended']]} />
      {busy && <Empty>Loading...</Empty>}
      {!busy && users.length === 0 && <Empty>No users found.</Empty>}
      {!busy && (
        <div className="divide-y divide-white/10">
          {users.map((u) => (
            <button key={u.id} type="button" onClick={() => setOpenId(u.id)} className="flex w-full items-center gap-3 py-3 text-left active:opacity-60">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-mist border border-line font-bold text-fg">{u.full_name.charAt(0).toUpperCase()}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-semibold text-fg">{u.full_name} {u.is_verified && '✔️'}</span>
                <span className="block truncate text-xs text-muted">@{u.username} · {u.role}{u.is_admin ? ' · admin' : ''}</span>
              </span>
              {u.account_status === 'suspended' && <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-bold text-red-400">Suspended</span>}
              <span className="text-muted">›</span>
            </button>
          ))}
        </div>
      )}
      {open && (
        <Sheet onClose={() => setOpenId(null)}>
          <p className="font-display text-lg font-bold text-fg">{open.full_name}</p>
          <p className="text-xs text-muted">{open.email}</p>
          <p className="mb-4 text-xs text-muted">Joined {new Date(open.created_at).toLocaleDateString()}</p>
          <div className="space-y-2">
            <Link href={`/u/${open.username}`} className={`${action} block text-fg`}>View profile</Link>
            <button type="button" className={`${action} text-fg`} onClick={() => act(open.is_verified ? unverifyUser : verifyUser, open)}>{open.is_verified ? 'Remove verification' : 'Verify user'}</button>
            <button type="button" className={`${action} text-fg`} onClick={() => act(open.is_admin ? removeAdmin : makeAdmin, open, open.is_admin ? 'Remove admin access?' : 'Grant admin access?')}>{open.is_admin ? 'Remove admin' : 'Make admin'}</button>
            {open.account_status === 'active'
              ? <button type="button" className={`${action} text-red-400`} onClick={() => act(suspendUser, open, 'Suspend this user?')}>Suspend user</button>
              : <button type="button" className={`${action} text-green-400`} onClick={() => act(activateUser, open)}>Activate user</button>}
          </div>
        </Sheet>
      )}
    </AdminScreen>
  );
}
