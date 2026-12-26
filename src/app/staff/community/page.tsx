'use client';

import { useRequireAdmin } from '@/contexts/useRequireAdmin';
import CommunityDesk from '@/components/console/CommunityDesk';

export default function TeamCommunityPage() {
  const { user, loading } = useRequireAdmin();
  if (loading || !user) return <div className="min-h-screen bg-paper" />;
  return <CommunityDesk />;
}
