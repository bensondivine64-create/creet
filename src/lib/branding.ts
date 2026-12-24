const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000/api';

async function request<T>(path: string, method = 'GET', body?: FormData | object): Promise<T> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('creet_token') : null;
  const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
  const isForm = body instanceof FormData;
  if (body && !isForm) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${API_BASE}/branding${path}`, {
    method,
    headers,
    body: isForm ? (body as FormData) : body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.detail || 'Something went wrong');
  return data as T;
}

export type Platform = { maintenance_mode: boolean; banner_active: boolean; banner_text: string };
export const getBranding = () => request<{ logo_url: string | null }>('');
export const uploadLogo = (file: File) => {
  const form = new FormData();
  form.append('image', file);
  return request<{ logo_url: string }>('/logo', 'POST', form);
};
export const removeLogo = () => request<{ logo_url: null }>('/logo', 'DELETE');
export const getPlatform = () => request<Platform>('/platform');
export const updatePlatform = (patch: Partial<Platform>) => request<Platform>('/platform', 'POST', patch);
export const sendAnnouncement = (message: string, role: string, banner: boolean) =>
  request<{ sent: number }>('/announce', 'POST', { message, role, banner });
