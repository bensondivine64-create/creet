'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRequireAdmin } from '@/contexts/useRequireAdmin';
import { getAdminReports, resolveReport, AdminReport } from '@/lib/reports';
import { useToast } from '@/contexts/ToastContext';
import { useStaffRole } from '@/lib/console';
import { AdminScreen, Chips, Empty } from '@/components/AdminUI';

export default function AdminReportsPage() {
  const { user, loading } = useRequireAdmin();
  const { showToast } = useToast();
  const role = useStaffRole();
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [status, setStatus] = useState('pending');
  const [busy, setBusy] = useState(true);

  useEffect(() => {
    if (!user) return;
    setBusy(true);
    getAdminReports(status || undefined)
      .then((r) => setReports(r.reports))
      .catch(() => setReports([]))
      .finally(() => setBusy(false));
  }, [user, status]);

  async function resolve(id: number) {
    try {
      await resolveReport(id);
      setReports((prev) => prev.map((r) => (r.id === id ? { ...r, status: 'resolved' } : r)));
      showToast('Report resolved', 'success');
    } catch {
      showToast('Could not resolve report', 'error');
    }
  }

  if (loading || !user) return <div className="min-h-screen bg-paper" />;

  return (
    <AdminScreen title="Reports">
      <Chips value={status} onChange={setStatus} options={[['pending', 'Pending'], ['resolved', 'Resolved'], ['', 'All']]} />
      {busy && <Empty>Loading...</Empty>}
      {!busy && reports.length === 0 && <Empty>No reports.</Empty>}
      {!busy && (
        <div className="space-y-3">
          {reports.map((r) => (
            <div key={r.id} className="rounded-2xl border border-line bg-mist p-4">
              <div className="flex items-start justify-between gap-3">
                <p className="text-[15px] font-semibold text-fg">{r.reason}</p>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${r.status === 'pending' ? 'bg-yellow-500/15 text-yellow-400' : 'bg-green-500/15 text-green-400'}`}>{r.status}</span>
              </div>
              <p className="mt-1 text-xs text-muted">{r.target_type}: {r.target_label} · by {r.reporter}</p>
              {r.description && <p className="mt-2 text-sm text-fg">{r.description}</p>}
              <div className="mt-3 flex gap-2">
                {r.target_type === 'listing' && <Link href={`/listing/${r.target_id}`} className="flex-1 rounded-full border border-line py-2.5 text-center text-[13px] font-semibold text-fg">View listing</Link>}
                {r.target_type === 'user' && (user.is_admin || role === 'app') && <Link href={`/staff/users?id=${r.target_id}`} className="flex-1 rounded-full border border-line py-2.5 text-center text-[13px] font-semibold text-fg">Manage user</Link>}
                {r.status === 'pending' && <button type="button" onClick={() => resolve(r.id)} className="flex-1 rounded-full bg-blue py-2.5 text-[13px] font-semibold text-black">Resolve</button>}
              </div>
            </div>
          ))}
        </div>
      )}
    </AdminScreen>
  );
}
