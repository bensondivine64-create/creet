'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useRequireAnyAuth } from '@/contexts/useRequireAnyAuth';
import { AdminScreen, action } from '@/components/AdminUI';
import { getMyRole, ROLE_NAMES, StaffRole } from '@/lib/staff';

const TOOLS: Record<StaffRole, [string, string][]> = {
  support: [['/admin/support', 'Support chats'], ['/admin/reports', 'Reports']],
  app: [
    ['/admin/posts', 'Posts'], ['/admin/listings', 'Listings'], ['/admin/reports', 'Reports'],
    ['/admin/online', 'Who is online'], ['/admin/insights', 'Growth numbers'],
    ['/admin/announce', 'Announcements'], ['/admin/branding', 'App logo'],
  ],
};

export default function StaffPage() {
  const { user } = useRequireAnyAuth();
  const router = useRouter();
  const [role, setRole] = useState<StaffRole | null>(null);

  useEffect(() => {
    if (!user) return;
    getMyRole()
      .then((r) => (r.role ? setRole(r.role) : router.replace('/settings')))
      .catch(() => router.replace('/settings'));
  }, [user, router]);

  if (!user || !role) return <div className="min-h-screen bg-paper" />;

  return (
    <AdminScreen title={ROLE_NAMES[role]} subtitle="CREET team" back="/settings">
      <div className="space-y-2">
        {TOOLS[role].map(([href, label]) => (
          <Link key={href} href={href} className={`${action} block text-fg`}>{label}</Link>
        ))}
      </div>
    </AdminScreen>
  );
}
