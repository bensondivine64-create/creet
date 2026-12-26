import { apiCall } from '@/lib/api';

export interface CommunityPerson { id: number; username: string; full_name: string; avatar: string | null; role: string; verified: boolean }
export interface CommunityLive {
  pinned: { post_id: number; content: string; author: CommunityPerson } | null;
  spotlight: { user: CommunityPerson; note: string } | null;
  prompt: { title: string; body: string; ends_at: string | null } | null;
  poll?: Poll | null;
}
export interface Poll { id: number; question: string; options: string[]; votes: number[]; mine: number | null; ends_at: string | null }
export interface FeedbackItem { id: number; rating: number; comment: string | null; created_at: string | null; status: 'new' | 'handled' | 'escalated'; user: CommunityPerson }
export interface FeedbackList { average: number | null; count: number; stars: Record<string, number>; items: FeedbackItem[] }
export interface TeamNote { id: number; message: string; urgent: boolean; done: boolean; reply: string | null; from: string; replied_by: string | null; created_at: string | null }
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
export const removeLive = (kind: 'pinned' | 'spotlight' | 'prompt') => apiCall(`${base}/live/${kind}`, { method: 'DELETE' });
export const getFeedback = (filter: string) => apiCall<FeedbackList>(`${base}/feedback?filter=${filter}`);
export const thankForFeedback = (id: number) => apiCall(`${base}/feedback/${id}/thank`, { method: 'POST', body: {} });
export const getNotes = () => apiCall<{ notes: TeamNote[] }>(`${base}/notes`);
export const sendNote = (message: string, urgent: boolean, feedback_id?: number) =>
  apiCall(`${base}/notes`, { method: 'POST', body: { message, urgent, feedback_id } });
export const replyNote = (id: number, reply: string) => apiCall(`${base}/notes/${id}/reply`, { method: 'POST', body: { reply } });
export const startPoll = (question: string, options: string[], days: number) => apiCall(`${base}/poll`, { method: 'POST', body: { question, options, days } });
export const endPoll = () => apiCall(`${base}/poll`, { method: 'DELETE' });
export const votePoll = (id: number, choice: number) => apiCall<{ poll: Poll }>(`/community/poll/${id}/vote`, { method: 'POST', body: { choice } });
