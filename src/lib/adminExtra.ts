import { apiCall } from '@/lib/api';

export interface OnlineUser { id: number; username: string; full_name: string; avatar?: string | null; role: string; last_active: string | null; hidden: boolean }
export interface OnlineData { online_count: number; today_count: number; online: OnlineUser[]; recent: OnlineUser[] }
export interface Insights {
  users: number; posts: number; messages: number; listings: number;
  new_users_today: number; new_users_week: number; posts_today: number; messages_today: number;
  roles: Record<string, number>; signups: { day: string; count: number }[];
}
export interface AdminPost { id: number; content: string; image_url?: string | null; video_url?: string | null; created_at: string; full_name: string; username: string }

export const getOnline = () => apiCall<OnlineData>('/admin/online');
export const getInsights = () => apiCall<Insights>('/admin/insights');
export const getAdminPosts = (search: string) => apiCall<{ posts: AdminPost[] }>(`/admin/posts?search=${encodeURIComponent(search)}`);
export const deleteAdminPost = (id: number) => apiCall(`/admin/posts/${id}`, { method: 'DELETE' });
export const pingPresence = () => apiCall('/admin/ping', { method: 'POST' });
