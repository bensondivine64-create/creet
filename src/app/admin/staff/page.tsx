'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRequireAdmin } from '@/contexts/useRequireAdmin';
import { useConfirm } from '@/contexts/ConfirmContext';
import { useToast } from '@/contexts/ToastContext';
import { AdminScreen, Chips, Empty, Sheet } from '@/components/AdminUI';
import Avatar from '@/components/Avatar';
import { listStaff, ROLE_NAMES, setStaff, StaffMember, StaffRole } from '@/lib/staff';
import { formatRelativeTime, parseTime } from '@/lib/time';
import { Skeletons, Stat } from '@/components/console/Ui';

const ABOUT: Record<StaffRole, string[]> = {
  support: ['Gets waiting support chats automatically', 'Replies to users and closes chats', 'Sees and resolves reports'],
  community: ['Welcomes new members', 'Sets weekly topics, pins posts and spotlights people', 'Finds posts nobody has answered', 'Removes bad posts and comments, handles reports'],
  app: ['Sees live numbers and all activity', 'Gives verification badges and suspends accounts', 'Removes posts, listings and comments', 'Sends announcements and changes the logo'],
};
const online = (m: StaffMember) => !!m.last_active && Date.now() - parseTime(m.last_active).getTime() < 180000;

export default function TeamRolesPage() {
  const { user, loading } = useRequireAdmin();
  const confirmDialog = useConfirm();
  const { showToast } = useToast();
  const [staff, setList] = useState<StaffMember[] | null>(null);
  const [filter, setFilter] = useState('all');
  const [adding, setAdding] = useState(false);
  const [username, setUsername] = useState('');
  const [role, setRole] = useState<StaffRole>('support');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => listStaff().then((r) => setList(r.staff)).catch(() => setList([])), []);
  useEffect(() => { if (user) load(); }, [user, load]);

  async function change(name: string, next: StaffRole | '') {
    if (!next && !(await confirmDialog({ title: `Remove @${name} from the team?`, confirmLabel: 'Remove', danger: true }))) return;
    setBusy(true);
    try {
      await setStaff(name, next);
      showToast(next ? 'Role given' : 'Removed from the team', 'success');
      setUsername('');
      setAdding(false);
      await load();
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Could not save', 'error');
    } finally {
      setBusy(false);
    }
  }

  if (loading || !user) return <div className="min-h-screen bg-paper" />;

  const all = staff || [];
  const shown = all.filter((m) => filter === 'all' || m.role === filter);

  return (
    <AdminScreen title="Team" subtitle="Who can help run CREET" back="/admin/more">
      <div className="grid grid-cols-3 gap-2">
        <Stat label="Members" value={all.length} />
        <Stat label="Online" value={all.filter(online).length} tone="text-green-400" />
        <Stat label="Support" value={all.filter((m) => m.role === 'support').length} />
      </div>
      <button type="button" onClick={() => { setUsername(''); setAdding(true); }} className="mt-4 w-full rounded-full bg-white py-3.5 text-sm font-bold text-black active:scale-[0.98]">Add a team member</button>

      <div className="mt-6">
        <Chips value={filter} onChange={setFilter} options={[['all', 'Everyone'], ['support', ROLE_NAMES.support], ['app', ROLE_NAMES.app], ['community', 'Community']]} />
      </div>
      {!staff && <Skeletons />}
      {staff && shown.length === 0 && <Empty>No team members here yet</Empty>}
      <div className="space-y-3">
        {shown.map((m) => (
          <div key={m.username} className="rounded-2xl border border-line bg-mist p-4">
            <div className="flex items-center gap-3">
              <span className="relative shrink-0">
                <Avatar avatar={m.avatar} name={m.full_name} size={46} />
                {online(m) && <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-black bg-green-500" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-semibold text-fg">{m.full_name}</p>
                <p className="truncate text-xs text-muted">@{m.username} · {online(m) ? 'online' : m.last_active ? `seen ${formatRelativeTime(m.last_active)}` : 'not seen yet'}</p>
              </div>
              <span className="shrink-0 rounded-full border border-line px-2.5 py-1 text-[11px] font-semibold text-fg">{ROLE_NAMES[m.role]}</span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" disabled={busy} onClick={() => { setUsername(m.username); setRole(m.role); setAdding(true); }} className="rounded-full border border-line py-2.5 text-[13px] font-semibold text-fg">Change role</button>
              <button type="button" disabled={busy} onClick={() => change(m.username, '')} className="rounded-full bg-red-500/15 py-2.5 text-[13px] font-semibold text-red-400">Remove</button>
            </div>
          </div>
        ))}
      </div>

      {adding && (
        <Sheet onClose={() => setAdding(false)}>
          <p className="font-display text-lg font-bold text-fg">Add a team member</p>
          <p className="mb-3 text-xs text-muted">They need a CREET account first</p>
          <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Their username" autoCapitalize="none"
            className="mb-3 w-full rounded-2xl border border-line bg-black px-4 py-3 text-[15px] text-fg placeholder:text-muted focus:outline-none" />
          <div className="space-y-2">
            {(['support', 'community', 'app'] as StaffRole[]).map((r) => (
              <button key={r} type="button" onClick={() => setRole(r)} aria-pressed={role === r} className={`w-full rounded-2xl border p-4 text-left ${role === r ? 'border-white bg-black' : 'border-line'}`}>
                <span className="block text-[15px] font-semibold text-fg">{ROLE_NAMES[r]}</span>
                {ABOUT[r].map((line) => <span key={line} className="mt-1 block text-xs text-muted">{line}</span>)}
              </button>
            ))}
          </div>
          <button type="button" disabled={busy || !username.trim()} onClick={() => change(username.trim(), role)}
            className="mt-4 w-full rounded-full bg-white py-3.5 text-sm font-bold text-black disabled:opacity-40">Give role</button>
        </Sheet>
      )}
    </AdminScreen>
  );
}
