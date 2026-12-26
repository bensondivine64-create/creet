'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useRequireAnyAuth } from '@/contexts/useRequireAnyAuth';
import { AdminScreen, action } from '@/components/AdminUI';
import Dashboard from '@/components/console/Dashboard';
import CommunityDesk from '@/components/console/CommunityDesk';
import { getMyRole, StaffRole } from '@/lib/staff';

export default function StaffPage() {
  const { user } = useRequireAnyAuth();
  const router = useRouter();
  const [role, setRole] = useState<StaffRole | null>(null);

  useEffect(() => {
    if (!user) return;
    if (user.is_admin) { setRole('app'); return; }
    getMyRole()
      .then((r) => (r.role ? setRole(r.role) : router.replace('/settings')))
      .catch(() => router.replace('/settings'));
  }, [user, router]);

  if (!user || !role) return <div className="min-h-screen bg-paper" />;
  if (role === 'app') return <Dashboard />;
  if (role === 'community') return <CommunityDesk />;

  return (
    <AdminScreen title="Customer support" subtitle="CREET team" back="/settings">
      <div className="space-y-2">
        <Link href="/admin/support" className={`${action} block text-fg`}>Support chats<span className="block text-xs font-normal text-muted">Keep it open to receive the next waiting user</span></Link>
        <Link href="/admin/reports" className={`${action} block text-fg`}>Reports<span className="block text-xs font-normal text-muted">Problems users have reported</span></Link>
      </div>
    </AdminScreen>
  );
}
