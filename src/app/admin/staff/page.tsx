'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRequireAdmin } from '@/contexts/useRequireAdmin';
import { useToast } from '@/contexts/ToastContext';
import { AdminScreen, Chips, Empty } from '@/components/AdminUI';
import { listStaff, ROLE_NAMES, setStaff, StaffMember, StaffRole } from '@/lib/staff';

export default function TeamRolesPage() {
  const { user, loading } = useRequireAdmin();
  const { showToast } = useToast();
  const [staff, setList] = useState<StaffMember[] | null>(null);
  const [username, setUsername] = useState('');
  const [role, setRole] = useState<string>('support');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => listStaff().then((r) => setList(r.staff)).catch(() => setList([])), []);
  useEffect(() => { if (user) load(); }, [user, load]);

  async function change(name: string, next: StaffRole | '') {
    setBusy(true);
    try {
      await setStaff(name, next);
      showToast(next ? 'Role given' : 'Role removed', 'success');
      setUsername('');
      await load();
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Could not save', 'error');
    } finally {
      setBusy(false);
    }
  }

  if (loading || !user) return <div className="min-h-screen bg-paper" />;

  return (
    <AdminScreen title="Team roles" back="/admin/more">
      <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Their CREET username" autoCapitalize="none"
        className="mb-3 w-full rounded-full border border-line bg-mist px-5 py-3 text-[15px] text-fg placeholder:text-muted focus:outline-none" />
      <Chips value={role} onChange={setRole} options={[['support', ROLE_NAMES.support], ['app', ROLE_NAMES.app]]} />
      <button type="button" disabled={busy || !username.trim()} onClick={() => change(username, role as StaffRole)}
        className="mb-6 w-full rounded-full bg-white py-3.5 text-sm font-bold text-black disabled:opacity-40">
        Give role
      </button>
      {!staff && <Empty>Loading...</Empty>}
      {staff && staff.length === 0 && <Empty>No team members yet</Empty>}
      <div className="space-y-2">
        {(staff || []).map((m) => (
          <div key={m.username} className="flex items-center gap-3 rounded-2xl border border-line bg-mist p-4">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-semibold text-fg">{m.full_name}</p>
              <p className="truncate text-xs text-muted">@{m.username} · {ROLE_NAMES[m.role]}</p>
            </div>
            <button type="button" disabled={busy} onClick={() => change(m.username, '')} className="shrink-0 rounded-full border border-red-400/40 px-3.5 py-2 text-[13px] font-semibold text-red-400">Remove</button>
          </div>
        ))}
      </div>
    </AdminScreen>
  );
}
