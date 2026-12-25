'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { getMyRole, ROLE_NAMES, StaffRole } from '@/lib/staff';

export default function StaffLink() {
  const { user } = useAuth();
  const [role, setRole] = useState<StaffRole | null>(null);

  useEffect(() => {
    if (!user || user.is_admin) return;
    getMyRole().then((r) => setRole(r.role)).catch(() => {});
  }, [user]);

  if (!role) return null;
  return (
    <Link href="/staff" className="w-full flex items-center gap-4 py-4 border-b border-line active:opacity-60">
      <span className="text-muted shrink-0">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.500-1-8-4-8-9V6z" /></svg>
      </span>
      <span className="text-fg font-medium text-sm">Team tools: {ROLE_NAMES[role]}</span>
    </Link>
  );
}
