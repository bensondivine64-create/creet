'use client';

import { useRef, useState } from 'react';
import { ChatMsg, Outgoing } from '@/lib/chat';

// Shows a message the moment you press send, then delivers it in the background, in order.
export function useOutbox(deliver: (out: Outgoing) => Promise<void>, mine: Partial<ChatMsg>) {
  const [pending, setPending] = useState<ChatMsg[]>([]);
  const jobs = useRef(new Map<number, Outgoing>());
  const queue = useRef<Promise<void>>(Promise.resolve());
  const counter = useRef(0);

  function run(id: number) {
    queue.current = queue.current.then(async () => {
      const out = jobs.current.get(id);
      if (!out) return;
      try {
        await deliver(out);
        jobs.current.delete(id);
        setPending((list) => list.filter((m) => m.id !== id));
      } catch {
        setPending((list) => list.map((m) => (m.id === id ? { ...m, state: 'failed' } : m)));
      }
    });
  }

  async function send(out: Outgoing) {
    const id = -(Date.now() * 10 + (counter.current++ % 10));
    jobs.current.set(id, out);
    setPending((list) => [...list, {
      ...mine,
      id,
      content: out.text || '',
      image_url: out.image ? URL.createObjectURL(out.image) : null,
      audio_url: out.audio ? URL.createObjectURL(out.audio) : null,
      audio_seconds: out.seconds,
      audio_peaks: out.peaks,
      created_at: new Date().toISOString(),
      state: 'sending',
    }]);
    run(id);
  }

  function retry(id: number) {
    setPending((list) => list.map((m) => (m.id === id ? { ...m, state: 'sending' } : m)));
    run(id);
  }

  return { pending, send, retry };
}
