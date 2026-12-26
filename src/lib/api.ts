import { rememberPeople } from '@/lib/people';
import { forgetToken } from '@/lib/accounts';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000/api';

interface ApiOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  auth?: boolean;
  /** Give up after this long, so no screen waits for ever on a bad network. */
  timeoutMs?: number;
}

const SLOW = 'This is taking too long. Check your network and try again.';

export class ApiError extends Error {
  status: number;
  errorCode?: string;
  data?: { until?: string | null; reason?: string | null };
  constructor(message: string, status: number, errorCode?: string, data?: ApiError['data']) {
    super(message);
    this.status = status;
    this.errorCode = errorCode;
    this.data = data;
  }
}

// The server can be asleep or restarting. Wake it before sending something that must not be lost.
let awakeAt = 0;
let waking: Promise<void> | null = null;
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Waits for the server, but never longer than this before trying anyway. */
export function wakeServerBriefly(ms = 25_000): Promise<void> {
  return Promise.race([wakeServer(), pause(ms).then(() => {})]);
}

export function wakeServer(): Promise<void> {
  if (Date.now() - awakeAt < 5 * 60_000) return Promise.resolve();
  waking ??= (async () => {
    const end = Date.now() + 75_000;
    while (Date.now() < end) {
      const stop = new AbortController();
      const timer = setTimeout(() => stop.abort(), 20_000);
      try {
        const res = await fetch(`${API_BASE}/health`, { signal: stop.signal, cache: 'no-store' });
        if (res.ok) {
          awakeAt = Date.now();
          return;
        }
      } catch {
        // still starting
      } finally {
        clearTimeout(timer);
      }
      await pause(2000);
    }
  })().finally(() => {
    waking = null;
  });
  return waking;
}

// Reading is safe to repeat, so a short network drop is retried quietly.
async function send(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const tries = init.method === 'GET' ? 3 : 1;
  for (let i = 1; ; i++) {
    // left running on purpose: it also stops a reply that starts and then stalls
    const stop = new AbortController();
    setTimeout(() => stop.abort(), timeoutMs);
    try {
      const res = await fetch(url, { ...init, signal: stop.signal });
      if (i >= tries || ![502, 503, 504].includes(res.status)) return res;
    } catch (err) {
      if (i >= tries) throw err;
    }
    await pause(i * 1500);
  }
}

function signOutSuspended(data: { until?: string | null; reason?: string | null }) {
  if (typeof window === 'undefined' || !localStorage.getItem('creet_token')) return;
  forgetToken(localStorage.getItem('creet_token'));
  localStorage.removeItem('creet_token');
  localStorage.removeItem('creet_user');
  sessionStorage.setItem('creet_suspended', JSON.stringify({ until: data.until, reason: data.reason }));
  window.location.replace('/login');
}

export async function apiCall<T = unknown>(path: string, options: ApiOptions = {}): Promise<T> {
  const { method = 'GET', body, auth = true } = options;
  const timeoutMs = options.timeoutMs ?? (method === 'GET' ? 30_000 : 90_000);
  // only say JSON when sending some: the header alone costs an extra round trip
  const headers: Record<string, string> = body ? { 'Content-Type': 'application/json' } : {};

  if (auth) {
    const token = typeof window !== 'undefined' ? localStorage.getItem('creet_token') : null;
    if (token) headers['Authorization'] = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await send(`${API_BASE}${path}`, {
      method,
      headers,
      credentials: 'include',
      body: body ? JSON.stringify(body) : undefined,
    }, timeoutMs);
  } catch (err) {
    const slow = err instanceof Error && err.name === 'AbortError';
    throw new ApiError(slow ? SLOW : 'Could not reach the server. Check your connection.', 0);
  }

  const data = await res.json().catch((err) => {
    if (err?.name === 'AbortError') throw new ApiError(SLOW, 0);
    return {};
  });

  if (!res.ok) {
    if (auth && data.error_code === 'account_suspended') signOutSuspended(data);
    throw new ApiError(data.detail || `Request failed with status ${res.status}`, res.status, data.error_code, data);
  }

  rememberPeople(data);
  return data as T;
}
