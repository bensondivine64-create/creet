'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRequireAdmin } from '@/contexts/useRequireAdmin';
import { useConfirm } from '@/contexts/ConfirmContext';
import { useToast } from '@/contexts/ToastContext';
import { getEmailOverview, sendTestEmail, sendEmailToAll, continueEmail, Overview } from '@/lib/adminEmail';
import { AdminScreen, Chips, Empty } from '@/components/AdminUI';

const field = 'w-full rounded-2xl border border-line bg-mist px-4 py-3 text-[15px] text-fg placeholder:text-muted focus:outline-none';

export default function AdminEmailPage() {
  const { user, loading } = useRequireAdmin();
  const confirmDialog = useConfirm();
  const { showToast } = useToast();
  const [data, setData] = useState<Overview | null>(null);
  const [role, setRole] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    getEmailOverview().then(setData).catch((e) => showToast(e instanceof Error ? e.message : 'Could not load', 'error'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { if (user) load(); }, [user, load]);

  // refresh progress while sending
  useEffect(() => {
    if (!data?.sending) return;
    const timer = setTimeout(load, 4000);
    return () => clearTimeout(timer);
  }, [data, load]);

  async function run(task: () => Promise<unknown>, done: (r: unknown) => string) {
    setBusy(true);
    try {
      showToast(done(await task()), 'success');
      load();
      return true;
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Could not send', 'error');
      return false;
    } finally {
      setBusy(false);
    }
  }

  const reach = (data as unknown as { reach?: { all: number; unverified: number; off: number } } | null)?.reach;

  async function sendAll() {
    const count = data?.audience[role] ?? 0;
    if (!(await confirmDialog({ title: `Email ${count} users?`, description: subject, confirmLabel: 'Send' }))) return;
    const ok = await run(() => sendEmailToAll(subject, message, role), (r) => `Sending to ${(r as { total: number }).total} users`);
    if (ok) { setSubject(''); setMessage(''); }
  }

  if (loading || !user) return <div className="min-h-screen bg-paper" />;

  const ready = subject.trim() && message.trim() && !busy;

  return (
    <AdminScreen title="Email users" subtitle={data ? `${data.left_today} emails left today` : undefined} back="/admin/more">
      <Chips value={role} onChange={setRole} options={[['', 'Everyone'], ['buyer', 'Buyers'], ['freelancer', 'Freelancers'], ['vendor', 'Vendors']]} />
      <p className="mb-3 text-xs text-muted">{data ? `${data.audience[role]} people will get this` : ''}</p>
      {reach && (
        <p className="mb-3 rounded-xl border border-line bg-mist px-4 py-3 text-xs leading-relaxed text-muted">
          {reach.all} accounts in total. {reach.unverified} have not verified their email and {reach.off} turned announcements off. Suspended accounts are skipped too. You can send up to 70 emails a day.
        </p>
      )}
      <input value={subject} onChange={(e) => setSubject(e.target.value.slice(0, 150))} placeholder="Subject" className={`${field} mb-3`} />
      <textarea value={message} onChange={(e) => setMessage(e.target.value.slice(0, 5000))} rows={8} placeholder="Write your message..." className={`${field} resize-none`} />
      <div className="mt-4 grid grid-cols-2 gap-3">
        <button type="button" disabled={!ready} onClick={() => run(() => sendTestEmail(subject, message), (r) => `Test sent to ${(r as { to: string }).to}`)} className="rounded-full border border-line py-3.5 text-sm font-bold text-fg disabled:opacity-40">Send test to me</button>
        <button type="button" disabled={!ready || !data || data.sending} onClick={sendAll} className="rounded-full bg-blue py-3.5 text-sm font-bold text-black disabled:opacity-40">Send to all</button>
      </div>

      <h2 className="mt-8 mb-2 font-display text-base font-bold text-fg">History</h2>
      {data && data.history.length === 0 && <Empty>No emails sent yet.</Empty>}
      <div className="space-y-3">
        {data?.history.map((c) => (
          <div key={c.id} className="rounded-2xl border border-line bg-mist p-4">
            <p className="text-sm font-semibold text-fg">{c.subject}</p>
            <p className="mt-1 text-xs text-muted">{new Date(c.created_at).toLocaleString()}</p>
            <p className="mt-1 text-xs text-muted">{c.sent} sent · {c.failed} failed · {c.pending} waiting</p>
            {c.pending > 0 && (
              <button type="button" disabled={data.sending || busy} onClick={() => run(() => continueEmail(c.id), () => 'Sending the rest')} className="mt-3 w-full rounded-full border border-line py-2.5 text-[13px] font-semibold text-fg disabled:opacity-40">
                {data.sending ? 'Sending...' : 'Continue sending'}
              </button>
            )}
          </div>
        ))}
      </div>
    </AdminScreen>
  );
}
