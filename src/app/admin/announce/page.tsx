'use client';

import { useState } from 'react';
import { useRequireAdmin } from '@/contexts/useRequireAdmin';
import { useConfirm } from '@/contexts/ConfirmContext';
import { useToast } from '@/contexts/ToastContext';
import { sendAnnouncement } from '@/lib/branding';
import { AdminScreen, Chips } from '@/components/AdminUI';

export default function AdminAnnouncePage() {
  const { user, loading } = useRequireAdmin();
  const confirmDialog = useConfirm();
  const { showToast } = useToast();
  const [message, setMessage] = useState('');
  const [role, setRole] = useState('');
  const [banner, setBanner] = useState(false);
  const [sending, setSending] = useState(false);

  async function send() {
    if (!(await confirmDialog({ title: 'Send this announcement?', description: message, confirmLabel: 'Send' }))) return;
    setSending(true);
    try {
      const res = await sendAnnouncement(message.trim(), role, banner);
      showToast(`Sent to ${res.sent} users`, 'success');
      setMessage('');
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Could not send', 'error');
    } finally {
      setSending(false);
    }
  }

  if (loading || !user) return <div className="min-h-screen bg-paper" />;

  return (
    <AdminScreen title="Announcement" back="/admin/more">
      <Chips value={role} onChange={setRole} options={[['', 'Everyone'], ['buyer', 'Buyers'], ['freelancer', 'Freelancers'], ['vendor', 'Vendors']]} />
      <textarea value={message} onChange={(e) => setMessage(e.target.value.slice(0, 250))} rows={5} placeholder="What should they know?"
        className="w-full resize-none rounded-2xl border border-line bg-mist p-4 text-[15px] text-fg placeholder:text-muted focus:outline-none" />
      <p className="mt-1 text-right text-xs text-muted">{message.length}/250</p>
      <label className="my-4 flex items-center gap-3 text-sm text-fg">
        <input type="checkbox" checked={banner} onChange={(e) => setBanner(e.target.checked)} className="h-5 w-5 accent-white" />
        Also show as a banner
      </label>
      <button type="button" onClick={send} disabled={sending || !message.trim()} className="w-full rounded-full bg-blue py-3.5 text-sm font-bold text-black disabled:opacity-40">
        {sending ? 'Sending...' : 'Send'}
      </button>
    </AdminScreen>
  );
}
