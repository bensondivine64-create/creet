'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { apiCall } from '@/lib/api';

export type Activity = '' | 'typing' | 'recording';

// Tells the other person what you are doing, and shows what they are doing.
export function useActivity(chat: string, ready: boolean) {
  const [other, setOther] = useState<Activity>('');
  const mine = useRef<Activity>('');

  const ping = useCallback(async (stopped = false) => {
    try {
      const res = await apiCall<{ other: Activity }>(`/chat/${chat}/activity`, { method: 'POST', body: { kind: mine.current, stopped } });
      setOther(res.other);
    } catch {
      setOther('');
    }
  }, [chat]);

  useEffect(() => {
    if (!ready) return;
    ping();
    const t = setInterval(() => {
      if (document.visibilityState === 'visible') ping();
    }, 2500);
    return () => {
      clearInterval(t);
      if (mine.current) {
        mine.current = '';
        ping(true);
      }
    };
  }, [ready, ping]);

  const report = useCallback((kind: Activity) => {
    if (kind === mine.current) return;
    mine.current = kind;
    ping(!kind);
  }, [ping]);

  return { other, report };
}
