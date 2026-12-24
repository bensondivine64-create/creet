// Muted chats, kept on this device.
const key = (me: string) => `creet_muted_${me}`;

export function getMuted(me: string): number[] {
  if (typeof window === 'undefined') return [];
  try {
    const list = JSON.parse(localStorage.getItem(key(me)) || '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function setMuted(me: string, chat: number, muted: boolean) {
  const rest = getMuted(me).filter((id) => id !== chat);
  try {
    localStorage.setItem(key(me), JSON.stringify(muted ? [...rest, chat] : rest));
  } catch {
    // storage unavailable
  }
}
