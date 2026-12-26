'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { getMyRole, StaffRole } from '@/lib/staff';

// admin screens each staff role may open (the server checks again)
const SCREENS: Record<StaffRole, string[]> = {
  support: ['/admin/reports'],
  community: ['/staff', '/staff/community', '/staff/content', '/admin/reports'],
  app: ['/staff', '/staff/community', '/staff/users', '/staff/content', '/staff/activity', '/staff/more', '/admin/listings', '/admin/posts', '/admin/online', '/admin/insights', '/admin/reports', '/admin/announce', '/admin/branding'],
};

export function useRequireAdmin() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const path = usePathname();
  const [staffOk, setStaffOk] = useState('');

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace('/login');
      return;
    }
    if (user.is_admin) return;
    let alive = true;
    getMyRole()
      .then(({ role }) => {
        if (!alive) return;
        if (role && SCREENS[role]?.includes(path)) setStaffOk(path);
        else router.replace(role ? '/staff' : '/');
      })
      .catch(() => { if (alive) router.replace('/'); });
    return () => { alive = false; };
  }, [user, loading, router, path]);

  const allowed = !!user && (user.is_admin || staffOk === path);
  return { user: allowed ? user : null, loading };
}
