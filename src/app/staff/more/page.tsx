'use client';

import Link from 'next/link';
import { useRequireAdmin } from '@/contexts/useRequireAdmin';
import { AdminScreen, action } from '@/components/AdminUI';

const LINKS: [string, string, string][] = [
  ['/staff/community', 'Community', 'Welcome, weekly topic, pins and spotlight'],
  ['/staff/activity', 'Activity', 'Sign ups, content, reports and team actions'],
  ['/admin/online', 'Who is online', 'People using CREET now and today'],
  ['/admin/insights', 'Growth numbers', 'This week at a glance'],
  ['/admin/announce', 'Announcements', 'Send a message to users'],
  ['/admin/branding', 'App logo', 'Change how CREET looks'],
  ['/browse', 'Back to CREET', 'Leave the team tools'],
];

export default function TeamMorePage() {
  const { user, loading } = useRequireAdmin();
  if (loading || !user) return <div className="min-h-screen bg-paper" />;
  return (
    <AdminScreen title="More">
      <div className="space-y-2">
        {LINKS.map(([href, label, note]) => (
          <Link key={href} href={href} className={`${action} block text-fg`}>{label}<span className="block text-xs font-normal text-muted">{note}</span></Link>
        ))}
      </div>
    </AdminScreen>
  );
}
