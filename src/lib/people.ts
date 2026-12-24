export interface Person { full_name: string; avatar?: string | null }
const KEY = 'creet_people';
let seen: Record<string, Person> | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;

function all(): Record<string, Person> {
  if (seen) return seen;
  try {
    seen = JSON.parse(localStorage.getItem(KEY) || '{}');
  } catch {
    seen = {};
  }
  return seen as Record<string, Person>;
}

export const getPerson = (username: string): Person | undefined => (typeof window === 'undefined' ? undefined : all()[username]);

/** Keeps the name and photo of anyone who appears in a server reply. */
export function rememberPeople(data: unknown, depth = 0) {
  if (typeof window === 'undefined' || !data || typeof data !== 'object' || depth > 4) return;
  const o = data as Record<string, unknown>;
  if (typeof o.username === 'string' && typeof o.full_name === 'string') {
    all()[o.username] = { full_name: o.full_name, avatar: (o.avatar as string) || null };
    clearTimeout(timer);
    timer = setTimeout(() => {
      try {
        localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(Object.entries(all()).slice(-200))));
      } catch {
        // storage unavailable
      }
    }, 500);
  }
  Object.values(o).forEach((v) => rememberPeople(v, depth + 1));
}
