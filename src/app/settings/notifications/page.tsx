'use client';

import { useToast } from '@/contexts/ToastContext';
import PageHeader from '@/components/PageHeader';
import { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { useRequireAnyAuth } from '@/contexts/useRequireAnyAuth';
import { updateNotificationPrefs } from '@/lib/account';

function Toggle({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`relative h-6 w-11 rounded-full transition-colors shrink-0 ${on ? 'bg-blue' : 'bg-white/20'}`}
    >
      <span
        className={`absolute left-0 top-0.5 h-5 w-5 rounded-full transition-transform ${on ? 'bg-black translate-x-5' : 'bg-white translate-x-0.5'}`}
      />
    </button>
  );
}

export default function NotificationSettingsPage() {
  const { user, loading } = useRequireAnyAuth();
  const { refreshUser } = useAuth();
  const [saving, setSaving] = useState(false);
  const { showToast } = useToast();

  if (loading || !user) {
    return <div className="min-h-screen bg-black flex items-center justify-center text-muted text-sm">Loading...</div>;
  }

  async function toggle(field: 'notify_messages' | 'notify_announcements' | 'notify_listing_activity') {
    if (!user) return;
    setSaving(true);
    try {
      await updateNotificationPrefs({ [field]: !user[field] });
      await refreshUser();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save', 'error');
    } finally {
      setSaving(false);
    }
  }

  const rows: { key: 'notify_messages' | 'notify_announcements' | 'notify_listing_activity'; label: string; sub: string }[] = [
    { key: 'notify_messages', label: 'Messages', sub: 'New messages from buyers, sellers, or freelancers.' },
    { key: 'notify_announcements', label: 'Announcements', sub: 'Platform-wide announcements from CREET.' },
    { key: 'notify_listing_activity', label: 'Listing activity', sub: 'Comments and updates on your listings.' },
  ];

  return (
    <main className="min-h-screen bg-black pb-24">
      <PageHeader title="Notifications" backHref="/settings" />

      <div className="max-w-2xl mx-auto px-5 py-6">
        {rows.map((r, i) => (
          <div
            key={r.key}
            className={`flex items-center justify-between py-4 ${i < rows.length - 1 ? 'border-b border-line' : ''}`}
          >
            <div className="min-w-0 pr-3">
              <div className="text-fg text-sm font-medium">{r.label}</div>
              <div className="text-xs text-muted mt-0.5">{r.sub}</div>
            </div>
            <Toggle on={user[r.key]} onClick={() => toggle(r.key)} />
          </div>
        ))}
        {saving && <p className="text-xs text-muted text-center mt-4">Saving...</p>}
      </div>
    </main>
  );
}
