'use client';

import { useEffect, useState } from 'react';
import { useRequireAdmin } from '@/contexts/useRequireAdmin';
import { useToast } from '@/contexts/ToastContext';
import { getInsights, exportUsers } from '@/lib/adminEmail';
import { AdminScreen, Empty } from '@/components/AdminUI';

type Data = Awaited<ReturnType<typeof getInsights>>;

export default function AdminInsightsPage() {
  const { user, loading } = useRequireAdmin();
  const { showToast } = useToast();
  const [data, setData] = useState<Data | null>(null);

  useEffect(() => {
    if (!user) return;
    getInsights().then(setData).catch(() => showToast('Could not load insights', 'error'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  async function download() {
    try {
      const { rows } = await exportUsers();
      const csv = [['Name', 'Username', 'Email', 'Role', 'Status', 'Joined'], ...rows]
        .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
        .join('\n');
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
      link.download = 'creet-users.csv';
      link.click();
      URL.revokeObjectURL(link.href);
    } catch {
      showToast('Could not download', 'error');
    }
  }

  if (loading || !user) return <div className="min-h-screen bg-paper" />;

  const top = Math.max(1, ...(data?.signups.map((s) => s.count) || []));

  return (
    <AdminScreen title="Insights" back="/admin/more">
      {!data && <Empty>Loading...</Empty>}
      {data && (
        <>
          <div className="rounded-2xl border border-line bg-mist p-4">
            <p className="mb-3 text-sm font-semibold text-fg">New users, last 7 days</p>
            <div className="flex h-36 items-end gap-2">
              {data.signups.map((s) => (
                <div key={s.date} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                  <span className="text-[11px] text-fg">{s.count}</span>
                  <div className="w-full rounded-t-md bg-blue" style={{ height: `${(s.count / top) * 70}%`, minHeight: 2 }} />
                  <span className="text-[10px] text-muted">{new Date(s.date).toLocaleDateString(undefined, { weekday: 'short' })}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-3">
            {['buyer', 'freelancer', 'vendor'].map((r) => (
              <div key={r} className="rounded-2xl border border-line bg-mist p-3 text-center">
                <div className="font-display text-2xl font-extrabold text-fg">{data.roles[r] || 0}</div>
                <div className="text-xs capitalize text-muted">{r}s</div>
              </div>
            ))}
          </div>
          <button type="button" onClick={download} className="mt-4 w-full rounded-full bg-blue py-3.5 text-sm font-bold text-black">Download user list (CSV)</button>
        </>
      )}
    </AdminScreen>
  );
}
