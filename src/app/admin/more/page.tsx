'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { useRequireAdmin } from '@/contexts/useRequireAdmin';
import { useConfirm } from '@/contexts/ConfirmContext';
import { useToast } from '@/contexts/ToastContext';
import { getPlatform, updatePlatform, Platform } from '@/lib/branding';
import { AdminScreen, action } from '@/components/AdminUI';

export default function AdminMorePage() {
  const { user, loading } = useRequireAdmin();
  const { logout } = useAuth();
  const confirmDialog = useConfirm();
  const { showToast } = useToast();
  const [platform, setPlatform] = useState<Platform | null>(null);

  useEffect(() => {
    if (!user) return;
    getPlatform().then(setPlatform).catch(() => showToast('Could not load settings', 'error'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  async function change(patch: Partial<Platform>) {
    try {
      setPlatform(await updatePlatform(patch));
      showToast('Saved', 'success');
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Could not save', 'error');
    }
  }

  async function maintenance() {
    if (!platform) return;
    const next = !platform.maintenance_mode;
    if (next && !(await confirmDialog({ title: 'Turn maintenance mode on?', description: 'Users may not be able to use CREET.', confirmLabel: 'Turn on', danger: true }))) return;
    change({ maintenance_mode: next });
  }

  if (loading || !user) return <div className="min-h-screen bg-paper" />;

  return (
    <AdminScreen title="More">
      <div className="space-y-2">
        <Link href="/staff" className={`${action} block text-fg`}>App management</Link>
        <Link href="/staff/community" className={`${action} block text-fg`}>Community</Link>
        <Link href="/admin/feedback" className={`${action} block text-fg`}>Feedback</Link>
        <Link href="/admin/staff" className={`${action} block text-fg`}>Team roles</Link>
        <Link href="/admin/online" className={`${action} block text-fg`}>Online now</Link>
        <Link href="/admin/insights" className={`${action} block text-fg`}>Insights</Link>
        <Link href="/admin/posts" className={`${action} block text-fg`}>Feed posts</Link>
        <Link href="/admin/support" className={`${action} block text-fg`}>Support chats</Link>
        <Link href="/admin/branding" className={`${action} block text-fg`}>App logo</Link>
        <Link href="/admin/email" className={`${action} block text-fg`}>Email all users</Link>
        <Link href="/admin/insights" className={`${action} block text-fg`}>Insights and export</Link>
        <Link href="/admin/announce" className={`${action} block text-fg`}>Announcements</Link>
        <Link href="/admin/ai" className={`${action} block text-fg`}>AI Assistant</Link>
        {platform && (
          <button type="button" onClick={maintenance} className={`${action} flex justify-between text-fg`}>
            <span>Maintenance mode</span><span className={platform.maintenance_mode ? 'text-yellow-400' : 'text-muted'}>{platform.maintenance_mode ? 'On' : 'Off'}</span>
          </button>
        )}
        {platform?.banner_active && (
          <button type="button" onClick={() => change({ banner_active: false })} className={`${action} text-fg`}>
            Remove banner<span className="block truncate text-xs font-normal text-muted">{platform.banner_text}</span>
          </button>
        )}
        <Link href="/browse" className={`${action} block text-fg`}>← Back to CREET</Link>
        <button type="button" onClick={logout} className={`${action} text-red-400`}>Log out</button>
      </div>
    </AdminScreen>
  );
}
