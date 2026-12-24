const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000/api';

async function request<T>(path: string, body?: object): Promise<T> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('creet_token') : null;
  const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
  if (body) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${API_BASE}/email${path}`, { method: body ? 'POST' : 'GET', headers, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.detail || 'Something went wrong');
  return data as T;
}

export type Campaign = { id: number; subject: string; created_at: string; sent: number; failed: number; pending: number };
export type Overview = { left_today: number; sending: boolean; audience: Record<string, number>; history: Campaign[] };
export const getEmailOverview = () => request<Overview>('/overview');
export const sendTestEmail = (subject: string, message: string) => request<{ to: string }>('/test', { subject, message });
export const sendEmailToAll = (subject: string, message: string, role: string) => request<{ total: number }>('/send', { subject, message, role });
export const continueEmail = (id: number) => request(`/${id}/continue`, {});
export const getInsights = () => request<{ signups: { date: string; count: number }[]; roles: Record<string, number> }>('/insights');
export const exportUsers = () => request<{ rows: string[][] }>('/users-export');
