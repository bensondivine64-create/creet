'use client';

import { useState } from 'react';
import { useRequireAdmin } from '@/contexts/useRequireAdmin';
import { AdminScreen, Chips } from '@/components/AdminUI';
import { FeedbackPanel, NotesPanel } from '@/components/console/TeamInbox';

export default function AdminFeedbackPage() {
  const { user, loading } = useRequireAdmin();
  const [tab, setTab] = useState('team');
  if (loading || !user) return <div className="min-h-screen bg-paper" />;
  return (
    <AdminScreen title="Feedback" subtitle="From your team and your users" back="/admin">
      <Chips value={tab} onChange={setTab} options={[['team', 'From the team'], ['users', 'From users']]} />
      {tab === 'team' ? <NotesPanel /> : <FeedbackPanel />}
    </AdminScreen>
  );
}
