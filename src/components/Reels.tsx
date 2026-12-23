'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { NetworkPost } from '@/lib/network';
import Avatar from '@/components/Avatar';

// Video inside a feed card: keeps its own shape, opens full screen on tap.
export function FeedVideo({ src, onOpen }: { src: string; onOpen: () => void }) {
  const [ratio, setRatio] = useState(4 / 5);
  return (
    <button type="button" onClick={onOpen} aria-label="Play video" className="relative block w-full bg-black" style={{ aspectRatio: ratio }}>
      <video
        src={`${src}#t=0.1`}
        muted
        playsInline
        preload="metadata"
        onLoadedMetadata={(e) => {
          const v = e.currentTarget;
          if (v.videoWidth && v.videoHeight) setRatio(Math.max(v.videoWidth / v.videoHeight, 0.66));
        }}
        className="h-full w-full object-cover pointer-events-none"
      />
      <span className="absolute inset-0 flex items-center justify-center">
        <span className="h-14 w-14 rounded-full bg-black/60 text-white flex items-center justify-center text-xl">▶</span>
      </span>
    </button>
  );
}

function Reel({ post, muted, onMute }: { post: NetworkPost; muted: boolean; onMute: () => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(false);

  // play only the video that is on screen
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        v.play().catch(() => {
          v.muted = true; // the browser blocked sound, play silently
          v.play().catch(() => {});
        });
      } else {
        v.pause();
        v.currentTime = 0;
      }
    }, { threshold: 0.6 });
    observer.observe(v);
    return () => observer.disconnect();
  }, []);

  return (
    <section id={`reel-${post.id}`} className="relative h-full w-full snap-start snap-always">
      <video
        ref={ref}
        src={post.video_url || ''}
        loop
        playsInline
        muted={muted}
        onPlay={() => setPaused(false)}
        onPause={() => setPaused(true)}
        onClick={() => { const v = ref.current; if (!v) return; if (v.paused) v.play(); else v.pause(); }}
        className="h-full w-full object-contain"
      />
      {paused && <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-5xl text-white/80">▶</span>}
      <button type="button" onClick={onMute} aria-label="Sound" className="absolute right-4 bottom-32 h-11 w-11 rounded-full bg-black/60 text-lg">
        {muted ? '🔇' : '🔊'}
      </button>
      <div className="absolute inset-x-0 bottom-0 bg-black/50 px-4 pt-3 pb-8">
        <Link href={`/u/${post.author.username}`} className="flex items-center gap-2.5">
          <Avatar avatar={post.author.avatar} name={post.author.full_name} size={34} />
          <span className="text-sm font-semibold text-white">{post.author.full_name}</span>
        </Link>
        <p className="mt-2 text-sm text-white/90 line-clamp-3">{post.content}</p>
      </div>
    </section>
  );
}

export default function ReelViewer({ posts, startId, onClose }: { posts: NetworkPost[]; startId: number; onClose: () => void }) {
  const [muted, setMuted] = useState(false);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    document.getElementById(`reel-${startId}`)?.scrollIntoView();
    document.body.style.overflow = 'hidden';
    window.history.pushState(null, ''); // so the phone's back button closes the video
    const close = () => closeRef.current();
    window.addEventListener('popstate', close);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('popstate', close);
    };
  }, [startId]);

  return createPortal(
    <div className="fixed inset-0 z-[100] bg-black">
      <div className="h-full overflow-y-auto snap-y snap-mandatory">
        {posts.map((p) => (
          <Reel key={p.id} post={p} muted={muted} onMute={() => setMuted((m) => !m)} />
        ))}
      </div>
      <button type="button" onClick={() => window.history.back()} aria-label="Close" className="absolute top-4 left-4 h-10 w-10 rounded-full bg-black/60 text-white text-xl">✕</button>
    </div>,
    document.body
  );
}
