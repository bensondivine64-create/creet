'use client';

import { useRouter } from 'next/navigation';

export default function ProfileSkeleton({ username }: { username: string }) {
  const router = useRouter();
  return (
    <main className="min-h-screen bg-black">
      <div className="flex items-center justify-between px-5 py-4 border-b border-line safe-top">
        <button type="button" onClick={() => router.back()} className="text-sm text-muted">← Back</button>
        <span className="font-display text-lg font-bold tracking-tight text-fg">CREET</span>
        <span className="w-10" />
      </div>
      <div className="skeleton h-36" />
      <div className="max-w-2xl mx-auto px-5">
        <div className="skeleton -mt-11 h-24 w-24 rounded-full ring-4 ring-black" />
        <div className="skeleton mt-4 h-5 w-44 rounded" />
        <p className="mt-2 text-sm text-muted">@{username}</p>
        <div className="skeleton mt-3 h-3 w-3/4 rounded" />
        <div className="skeleton mt-2 h-3 w-1/2 rounded" />
        <div className="skeleton mt-5 h-11 w-full rounded-full" />
        <div className="mt-6 grid grid-cols-2 gap-4">
          {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-40 rounded-2xl" />)}
        </div>
      </div>
    </main>
  );
}
