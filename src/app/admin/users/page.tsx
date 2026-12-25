'use client';

import UsersManager from '@/components/console/UsersManager';
import { useRequireAdmin } from '@/contexts/useRequireAdmin';

export default function AdminUsersPage() {
  const { user, loading } = useRequireAdmin();
  if (loading || !user) return <div className="min-h-screen bg-paper" />;
  return <UsersManager />;
}
