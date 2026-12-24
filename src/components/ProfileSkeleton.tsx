'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Avatar from '@/components/Avatar';
import { getPerson, Person } from '@/lib/people';

export default function ProfileSkeleton({ username }: { username: string }) {
  const router = useRouter();
  const [person, setPerson] = useState<Person | undefined>();
  useEffect(() => setPerson(getPerson(username)), [username]);
  return (
    <main className="min-h-screen bg-black">
      <div className="flex items-center justify-between px-5 py-4 border-b border-line safe-top">
        <button type="button" onClick={() => router.back()} className="text-sm text-muted">← Back</button>
        <span className="font-display text-lg font-bold tracking-tight text-fg">CREET</span>
        <span className="w-10" />
      </div>
      <div className="animate-pulse bg-neutral-800 h-36" />
      <div className="max-w-2xl mx-auto px-5">
        {person ? (
          <div className="relative -mt-11 inline-block rounded-full ring-4 ring-black"><Avatar avatar={person.avatar} name={person.full_name} size={88} /></div>
        ) : (
          <div className="animate-pulse bg-neutral-800 -mt-11 h-24 w-24 rounded-full ring-4 ring-black" />
        )}
        {person ? <h1 className="mt-3 font-display text-xl font-bold text-fg">{person.full_name}</h1> : <div className="animate-pulse bg-neutral-800 mt-4 h-5 w-44 rounded" />}
        <p className="mt-2 text-sm text-muted">@{username}</p>
        <div className="animate-pulse bg-neutral-800 mt-3 h-3 w-3/4 rounded" />
        <div className="animate-pulse bg-neutral-800 mt-2 h-3 w-1/2 rounded" />
        <div className="animate-pulse bg-neutral-800 mt-5 h-11 w-full rounded-full" />
        <div className="mt-6 grid grid-cols-2 gap-4">
          {[0, 1, 2, 3].map((i) => <div key={i} className="animate-pulse bg-neutral-800 h-40 rounded-2xl" />)}
        </div>
      </div>
    </main>
  );
}
