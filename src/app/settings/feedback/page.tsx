'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useRequireAnyAuth } from '@/contexts/useRequireAnyAuth';
import { useToast } from '@/contexts/ToastContext';
import PageHeader from '@/components/PageHeader';
import { submitFeedback } from '@/lib/feedback';

const KINDS = ['Idea', 'Problem', 'Praise'];

export default function SendFeedbackPage() {
  const { user, loading } = useRequireAnyAuth();
  const { showToast } = useToast();
  const router = useRouter();
  const [kind, setKind] = useState('Idea');
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);

  if (loading || !user) return <div className="min-h-screen bg-black" />;

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await submitFeedback(rating, `[${kind}] ${comment.trim()}`);
      showToast('Thank you. The team will see this.', 'success');
      router.push('/settings');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not send', 'error');
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-black pb-24">
      <PageHeader title="Send feedback" backHref="/settings" />
      <form onSubmit={send} className="mx-auto max-w-2xl space-y-5 px-5 py-8">
        <div className="flex gap-2">
          {KINDS.map((k) => (
            <button key={k} type="button" onClick={() => setKind(k)} className={`rounded-full px-4 py-2 text-sm font-semibold ${kind === k ? 'bg-blue text-black' : 'border border-line bg-mist text-muted'}`}>{k}</button>
          ))}
        </div>
        <div>
          <p className="mb-2 text-sm text-fg">How is CREET for you?</p>
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" aria-label={`${n} stars`} onClick={() => setRating(n)} className={`text-4xl ${n <= rating ? 'text-yellow-400' : 'text-white/20'}`}>★</button>
            ))}
          </div>
        </div>
        <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={5} maxLength={900} required placeholder="Tell us more" className="w-full rounded-2xl border border-line bg-mist px-4 py-3 text-sm text-fg placeholder:text-muted focus:outline-none" />
        <button type="submit" disabled={busy || rating === 0 || !comment.trim()} className="w-full rounded-lg bg-blue py-3.5 text-sm font-semibold text-black disabled:opacity-40">{busy ? 'Sending...' : 'Send'}</button>
      </form>
    </main>
  );
}
