import { apiCall } from '@/lib/api';

export interface ChatMsg {
  id: number;
  sender_username?: string;
  sender_type?: 'user' | 'ai' | 'agent' | 'system';
  content: string;
  image_url?: string | null;
  audio_url?: string | null;
  audio_seconds?: number | null;
  audio_peaks?: string | null;
  created_at: string;
  state?: 'sending' | 'failed';
  read?: boolean;
  reply?: { id: number; name: string; text: string } | null;
}

export interface Outgoing {
  text?: string;
  image?: File;
  audio?: File;
  seconds?: number;
  peaks?: string;
  replyTo?: number;
}

export async function postForm(path: string, out: Outgoing) {
  const base = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000/api';
  const token = localStorage.getItem('creet_token');
  const form = new FormData();
  if (out.text) form.append('content', out.text);
  if (out.image) form.append('image', out.image);
  if (out.audio) form.append('audio', out.audio);
  if (out.seconds) form.append('seconds', String(out.seconds));
  if (out.peaks) form.append('peaks', out.peaks);
  if (out.replyTo) form.append('reply_to', String(out.replyTo));
  const res = await fetch(`${base}${path}`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    credentials: 'include',
    body: form,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.detail || 'Could not send');
  return data;
}

export const getChat = <T,>(path: string) => apiCall<T>(path);
export const postJson = (path: string, body: Record<string, unknown> = {}) =>
  apiCall<unknown>(path, { method: 'POST', body });
