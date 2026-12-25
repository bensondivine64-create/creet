'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { apiCall } from '@/lib/api';
import { deletePost, NetworkPost } from '@/lib/network';
import { useRequireAnyAuth } from '@/contexts/useRequireAnyAuth';
import { useToast } from '@/contexts/ToastContext';
import PostCard from '@/components/PostCard';
import ReelViewer from '@/components/Reels';

export default function PostPage() {
  const { user } = useRequireAnyAuth();
  const id = useParams().id as string;
  const router = useRouter();
  const { showToast } = useToast();
  const [post, setPost] = useState<NetworkPost | null>(null);
  const [missing, setMissing] = useState('');
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!user) return;
    apiCall<{ post: NetworkPost }>(`/posts/${id}`)
      .then((r) => setPost(r.post))
      .catch((e) => setMissing(e instanceof Error ? e.message : 'Post not found'));
  }, [user, id]);

  const change = (_: number, patch: Partial<NetworkPost>) => setPost((p) => p && { ...p, ...patch });

  async function remove(postId: number) {
    try {
      await deletePost(postId);
      router.replace('/feed');
    } catch {
      showToast('Could not delete post', 'error');
    }
  }

  return (
    <main className="min-h-screen bg-black pb-16">
      <header className="safe-top sticky top-0 z-20 flex items-center gap-4 border-b border-line bg-black px-4 py-3">
        <button type="button" onClick={() => (window.history.length > 1 ? router.back() : router.push('/feed'))} aria-label="Back" className="text-fg">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
        </button>
        <h1 className="text-lg font-bold text-fg">Post</h1>
      </header>
      <div className="mx-auto max-w-2xl">
        {post && user && <PostCard post={post} isMine={post.author.username === user.username} onDelete={remove} onPlay={() => setPlaying(true)} onChange={change} />}
        {!post && <p className="py-16 text-center text-sm text-muted">{missing || 'Loading...'}</p>}
      </div>
      {playing && post && user && <ReelViewer posts={[post]} startId={post.id} me={user.username} onChange={change} onClose={() => setPlaying(false)} />}
    </main>
  );
}
