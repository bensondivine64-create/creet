'use client';

import { useToast } from '@/contexts/ToastContext';
import PageHeader from '@/components/PageHeader';
import { useEffect, useState } from 'react';
import { apiCall } from '@/lib/api';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { useRequireAnyAuth } from '@/contexts/useRequireAnyAuth';
import { updateProfile } from '@/lib/profile';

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

export default function PrivacySettingsPage() {
  const { user, loading } = useRequireAnyAuth();
  const { refreshUser } = useAuth();
  const [saving, setSaving] = useState(false);
  const { showToast } = useToast();
  const [onSearch, setOnSearch] = useState<boolean | null>(null);
  const userId = user?.id;

  useEffect(() => {
    if (!userId) return;
    apiCall<{ visible: boolean }>('/public/search-visibility').then((r) => setOnSearch(r.visible)).catch(() => {});
  }, [userId]);

  async function toggleSearch() {
    setSaving(true);
    try {
      const r = await apiCall<{ visible: boolean }>('/public/search-visibility', { method: 'POST', body: { visible: !onSearch } });
      setOnSearch(r.visible);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save', 'error');
    } finally {
      setSaving(false);
    }
  }

  if (loading || !user) {
    return <div className="min-h-screen bg-black flex items-center justify-center text-muted text-sm">Loading...</div>;
  }

  async function toggleActiveStatus() {
    if (!user) return;
    setSaving(true);
    try {
      await updateProfile({ hide_online_status: !user.hide_online_status });
      await refreshUser();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-black pb-24">
      <PageHeader title="Privacy" backHref="/settings" />

      <div className="max-w-2xl mx-auto px-5 py-6">
        <div className="flex items-center justify-between py-4 border-b border-line">
          <div className="min-w-0 pr-3">
            <div className="text-fg text-sm font-medium">Show when I&apos;m active</div>
            <div className="text-xs text-muted mt-0.5">
              Let your connections and people you&apos;ve messaged see when you&apos;re online, in the Inbox.
            </div>
          </div>
          <Toggle on={!user.hide_online_status} onClick={toggleActiveStatus} />
        </div>
        {onSearch !== null && (
          <div className="flex items-center justify-between py-4 border-b border-line">
            <div className="min-w-0 pr-3">
              <div className="text-fg text-sm font-medium">Show my posts on Google</div>
              <div className="text-xs text-muted mt-0.5">Anyone can read your posts, including people without an account. Changes take up to an hour here, longer on Google.</div>
            </div>
            <Toggle on={onSearch} onClick={toggleSearch} />
          </div>
        )}
        {saving && <p className="text-xs text-muted text-center mt-4">Saving...</p>}
      </div>
    </main>
  );
}
