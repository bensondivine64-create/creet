'use client';

import { useEffect, useRef, useState } from 'react';
import { useRequireAdmin } from '@/contexts/useRequireAdmin';
import { useConfirm } from '@/contexts/ConfirmContext';
import { useToast } from '@/contexts/ToastContext';
import { getBranding, uploadLogo, removeLogo } from '@/lib/branding';
import { AdminScreen, AdminLogo } from '@/components/AdminUI';

export default function AdminBrandingPage() {
  const { user, loading } = useRequireAdmin();
  const confirmDialog = useConfirm();
  const { showToast } = useToast();
  const [logo, setLogo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    getBranding().then((r) => setLogo(r.logo_url)).catch(() => {});
  }, []);

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 4.5 * 1024 * 1024) { showToast('Logo must be under 4MB', 'error'); return; }
    setBusy(true);
    try {
      setLogo((await uploadLogo(file)).logo_url);
      showToast('Logo saved', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed', 'error');
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!(await confirmDialog({ title: 'Remove the app logo?', confirmLabel: 'Remove', danger: true }))) return;
    try {
      await removeLogo();
      setLogo(null);
      showToast('Logo removed', 'success');
    } catch {
      showToast('Could not remove logo', 'error');
    }
  }

  if (loading || !user) return <div className="min-h-screen bg-paper" />;

  return (
    <AdminScreen title="App logo" back="/admin/more">
      <div className="flex flex-col items-center rounded-3xl border border-line bg-mist px-5 py-8">
        <AdminLogo url={logo} size={120} />
        <p className="mt-4 text-center text-xs text-muted">Use a square PNG, JPG or WEBP image.</p>
        <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" onChange={pick} className="hidden" />
        <button type="button" disabled={busy} onClick={() => input.current?.click()} className="mt-5 w-full rounded-full bg-blue py-3.5 text-sm font-bold text-black disabled:opacity-50">
          {busy ? 'Uploading...' : logo ? 'Change logo' : 'Add logo'}
        </button>
        {logo && <button type="button" onClick={remove} className="mt-2 w-full rounded-full py-3 text-sm font-semibold text-red-400">Remove logo</button>}
      </div>
    </AdminScreen>
  );
}
