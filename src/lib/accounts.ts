// Accounts signed in on this device (at most three).
export const MAX_ACCOUNTS = 3;
const KEY = 'creet_accounts';

export interface SavedAccount { token: string; user: { id: number; username: string; full_name: string; avatar?: string | null } & Record<string, unknown> }

export function getAccounts(): SavedAccount[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function write(list: SavedAccount[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // storage unavailable
  }
}

export function rememberAccount(user: object) {
  const token = localStorage.getItem('creet_token');
  if (!token) return;
  const u = user as SavedAccount['user'];
  const list = getAccounts();
  const i = list.findIndex((a) => a.user.id === u.id);
  if (i >= 0) list[i] = { token, user: u };
  else list.push({ token, user: u });
  write(list.slice(-MAX_ACCOUNTS));
}

export function forgetToken(token: string | null) {
  write(getAccounts().filter((a) => a.token !== token));
}

/** Makes a saved account the current one and reloads the app. */
export function openAccount(account: SavedAccount) {
  localStorage.setItem('creet_token', account.token);
  localStorage.setItem('creet_user', JSON.stringify(account.user));
  window.location.href = '/browse';
}
