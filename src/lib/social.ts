import { apiCall } from '@/lib/api';
import { PostComment } from '@/lib/network';

export interface ThreadComment extends PostComment {
  parent_id: number | null;
  like_count: number;
  liked: boolean;
}

export const getThread = (postId: number) => apiCall<{ comments: ThreadComment[] }>(`/posts/${postId}/thread`);

export const addToThread = (postId: number, content: string, parentId?: number) =>
  apiCall<{ comment: ThreadComment }>(`/posts/${postId}/thread`, { method: 'POST', body: { content, parent_id: parentId } });

export const likeComment = (id: number, liked: boolean) =>
  apiCall<{ liked: boolean; like_count: number }>(`/post-comments/${id}/like`, { method: 'POST', body: { liked } });

// Views are collected for a moment and sent together.
const sent = new Set<number>();
let waiting: number[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;

export function recordView(postId: number) {
  if (sent.has(postId)) return;
  sent.add(postId);
  waiting.push(postId);
  if (timer) return;
  timer = setTimeout(() => {
    const ids = waiting;
    waiting = [];
    timer = null;
    apiCall<{ views?: Record<number, number> }>('/posts/views', { method: 'POST', body: { ids } })
      .then((res) => window.dispatchEvent(new CustomEvent('creet:views', { detail: res.views || {} })))
      .catch(() => ids.forEach((id) => sent.delete(id)));
  }, 1500);
}

export function compact(n: number) {
  if (n < 1000) return String(n);
  if (n < 1000000) return `${(n / 1000).toFixed(n < 10000 ? 1 : 0).replace('.0', '')}K`;
  return `${(n / 1000000).toFixed(1).replace('.0', '')}M`;
}
