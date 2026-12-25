'use client';

import { useCachedState } from '@/lib/pageCache';
import { useEffect, useState } from 'react';
import { NetworkPost } from '@/lib/network';
import { apiCall } from '@/lib/api';
import { formatRelativeTime } from '@/lib/time';
import { useAuth } from '@/contexts/AuthContext';
import ViewableImage from '@/components/ViewableImage';
import FileAttachment from '@/components/FileAttachment';
import ReelViewer, { FeedVideo } from '@/components/Reels';

export default function ProfilePosts({ username }: { username: string }) {
  const [posts, setPosts] = useCachedState<NetworkPost[] | null>(`posts.${username}`, null);
  const [reelId, setReelId] = useState<number | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    apiCall<{ posts: NetworkPost[] }>(`/posts/user/${username}`)
      .then((res) => setPosts(res.posts))
      .catch(() => setPosts((p) => p || []));
  }, [username]);

  const change = (id: number, patch: Partial<NetworkPost>) =>
    setPosts((list) => list && list.map((p) => (p.id === id ? { ...p, ...patch } : p)));

  if (!posts) return <div className="space-y-3">{[0, 1].map((i) => <div key={i} className="animate-pulse bg-neutral-800 h-40 rounded-2xl" />)}</div>;
  if (posts.length === 0) return <p className="py-10 text-center text-sm text-muted">No posts yet.</p>;

  return (
    <div className="space-y-3">
      {posts.map((p) => (
        <div key={p.id} className="bg-mist border border-line rounded-2xl p-4">
          {p.content && <p className="text-[15px] text-fg/90 leading-relaxed whitespace-pre-wrap break-words line-clamp-6">{p.content}</p>}
          {p.image_url && (
            <div className="mt-3 rounded-xl overflow-hidden">
              <ViewableImage src={p.image_url} alt="" imgClassName="w-full max-h-96 object-cover" />
            </div>
          )}
          {p.video_url && (
            <div className="mt-3 rounded-xl overflow-hidden bg-black">
              <FeedVideo src={p.video_url} onOpen={() => setReelId(p.id)} />
            </div>
          )}
          {p.file_url && <FileAttachment url={p.file_url} name={p.file_name} />}
          <div className="flex items-center gap-3 mt-3 text-xs text-muted">
            <span>{formatRelativeTime(p.created_at)}</span>
            <span>{p.view_count || 0} view{p.view_count === 1 ? '' : 's'}</span>
            {p.like_count > 0 && <span>{p.like_count} like{p.like_count === 1 ? '' : 's'}</span>}
            {p.comment_count > 0 && <span>{p.comment_count} comment{p.comment_count === 1 ? '' : 's'}</span>}
          </div>
        </div>
      ))}
      {reelId !== null && (
        <ReelViewer posts={posts.filter((p) => p.video_url)} startId={reelId} me={user?.username || ''} onChange={change} onClose={() => setReelId(null)} />
      )}
    </div>
  );
}
