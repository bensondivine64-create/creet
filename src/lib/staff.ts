import { apiCall } from '@/lib/api';

export type StaffRole = 'support' | 'app' | 'community';
export interface StaffMember { username: string; full_name: string; role: StaffRole; avatar?: string | null; last_active?: string | null }

export const ROLE_NAMES: Record<StaffRole, string> = { support: 'Customer support', app: 'App management', community: 'Community manager' };

export const getMyRole = () => apiCall<{ role: StaffRole | null }>('/admin/staff/me');
export const listStaff = () => apiCall<{ staff: StaffMember[] }>('/admin/staff');
export const setStaff = (username: string, role: StaffRole | '') =>
  apiCall('/admin/staff', { method: 'POST', body: { username, role } });
