import { apiCall } from '@/lib/api';

export interface CommunityPerson { id: number; username: string; full_name: string; avatar: string | null; role: string; verified: boolean }
export interface CommunityLive {
  pinned: { post_id: number; content: string; author: CommunityPerson } | null;
  spotlight: { user: CommunityPerson; note: string } | null;
  prompt: { title: string; body: string; ends_at: string | null } | null;
}
export interface CommunityOverview {
  stats: { new_members: number; posts_today: number; comments_today: number; active_members: number };
  newcomers: (CommunityPerson & { joined: string | null; welcomed: boolean; posted: boolean })[];
  quiet_posts: { id: number; content: string; created_at: string | null; author: CommunityPerson }[];
  top_members: (CommunityPerson & { posts: number; comments: number })[];
  live: CommunityLive;
  welcome_message: string;
}

const base = '/admin/community';
export const getCommunity = () => apiCall<CommunityLive>('/community');
export const getCommunityOverview = () => apiCall<CommunityOverview>(`${base}/overview`);
export const welcomeMembers = (user_ids: number[], message: string) =>
  apiCall<{ sent: number }>(`${base}/welcome`, { method: 'POST', body: { user_ids, message } });
export const pinPost = (post_id: number) => apiCall(`${base}/pin`, { method: 'POST', body: { post_id } });
export const spotlight = (username: string, note: string) => apiCall(`${base}/spotlight`, { method: 'POST', body: { username, note } });
export const startTopic = (title: string, body: string, days: number) => apiCall(`${base}/prompt`, { method: 'POST', body: { title, body, days } });
export const removeLive = (kind: keyof CommunityLive) => apiCall(`${base}/live/${kind}`, { method: 'DELETE' });
