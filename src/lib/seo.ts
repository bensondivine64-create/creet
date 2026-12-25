// Facts about CREET used by search engines and link previews.
export const SITE = 'https://creet.name.ng';
export const NAME = 'CREET';
export const FOUNDER = 'Benson Divine';
export const COMPANY = 'CU_RIOUS TECH';
export const TAGLINE = 'Hire freelancers, buy and sell online';
export const DESCRIPTION =
  'CREET is a marketplace and social network to hire freelancers, buy products, sell your services and post requests. Founded by Benson Divine, built by CU_RIOUS TECH.';
export const API = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000/api';

// Server side fetch that never breaks a page when the server is slow.
export async function publicData<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${API}${path}`, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(6000) });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

export const short = (text: string, max = 155) => {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
};
