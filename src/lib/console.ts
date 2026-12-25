import { useEffect } from 'react';
import { apiCall } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { useCachedState } from '@/lib/pageCache';
import { getMyRole, StaffRole } from '@/lib/staff';

export interface Overview {
  users: number; new_today: number; new_week: number; previous_week: number;
  online: number; active_today: number; active_week: number;
  verified: number; premium: number; suspended: number; unconfirmed: number;
  posts: number; listings: number; messages: number; pending_reports: number; support_open: number;
  roles: Record<string, number>;
  countries: { name: string; count: number }[];
  series: { labels: string[]; signups: number[]; posts: number[]; messages: number[]; listings: number[] };
  updated_at: string;
}
export interface Member {
  id: number; username: string; full_name: string; email: string; avatar: string | null; role: string;
  is_admin: boolean; is_verified: boolean; badge: boolean; premium: boolean; suspended: boolean;
  until: string | null; online: boolean; last_active: string | null; created_at: string | null;
}
export interface MemberDetail extends Member {
  reason: string | null; times_suspended: number; country: string | null; phone: string | null; email_confirmed: boolean;
  listings: number; posts: number; reports: number;
  history: { action: string; detail: string; created_at: string | null; by: string }[];
}
export interface ConsoleComment { id: number; kind: 'post' | 'listing'; content: string; created_at: string | null; parent_id: number; author: string; author_id: number }
export interface ActivityEvent { type: string; text: string; created_at: string | null; user_id: number | null }

const base = '/admin/console';
export const getOverview = () => apiCall<Overview>(`${base}/overview`);
export const getMembers = (q: string, filter: string, offset = 0) =>
  apiCall<{ users: Member[]; total: number }>(`${base}/users?q=${encodeURIComponent(q)}&filter=${filter}&offset=${offset}`);
export const getMember = (id: number) => apiCall<MemberDetail>(`${base}/users/${id}`);
export const setBadge = (id: number, on: boolean) => apiCall<Member>(`${base}/users/${id}/badge`, { method: 'POST', body: { on } });
export const suspend = (id: number, duration: string, reason: string) =>
  apiCall<Member>(`${base}/users/${id}/suspend`, { method: 'POST', body: { duration, reason } });
export const unsuspend = (id: number) => apiCall<Member>(`${base}/users/${id}/unsuspend`, { method: 'POST' });
export const getComments = () => apiCall<{ comments: ConsoleComment[] }>(`${base}/comments`);
export const deleteComment = (c: ConsoleComment) => apiCall(`${base}/comments/${c.kind}/${c.id}`, { method: 'DELETE' });
export const getActivity = (type: string) => apiCall<{ events: ActivityEvent[] }>(`${base}/activity?type=${type}`);

export function useStaffRole(): StaffRole | null {
  const { user } = useAuth();
  const [role, setRole] = useCachedState<StaffRole | null>('staff.role', null);
  useEffect(() => {
    if (user) getMyRole().then((r) => setRole(r.role)).catch(() => {});
  }, [user?.id, setRole]); // eslint-disable-line react-hooks/exhaustive-deps
  return role;
}
