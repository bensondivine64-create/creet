'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRequireAdmin } from '@/contexts/useRequireAdmin';
import { useConfirm } from '@/contexts/ConfirmContext';
import { useToast } from '@/contexts/ToastContext';
import { AdminPost, deleteAdminPost, getAdminPosts } from '@/lib/adminExtra';
import { formatRelativeTime } from '@/lib/time';
import { optimizeImg } from '@/lib/img';
import { AdminScreen, Empty, Search } from '@/components/AdminUI';

export default function AdminPostsPage() {
  const { user, loading } = useRequireAdmin();
  const confirmDialog = useConfirm();
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [posts, setPosts] = useState<AdminPost[] | null>(null);

  useEffect(() => {
    if (!user) return;
    const t = setTimeout(() => {
      getAdminPosts(search.trim()).then((r) => setPosts(r.posts)).catch(() => { setPosts([]); showToast('Could not load posts', 'error'); });
    }, 300);
    return () => clearTimeout(t);
  }, [user, search]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading || !user) return <div className="min-h-screen bg-paper" />;

  async function remove(p: AdminPost) {
    if (!(await confirmDialog({ title: 'Delete this post?', description: `By ${p.full_name}. This cannot be undone.`, confirmLabel: 'Delete', danger: true }))) return;
    try {
      await deleteAdminPost(p.id);
      setPosts((list) => (list || []).filter((x) => x.id !== p.id));
      showToast('Post deleted', 'success');
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Could not delete', 'error');
    }
  }

  return (
    <AdminScreen title="Feed posts" subtitle="Latest 50" back="/admin/more">
      <Search value={search} onChange={setSearch} placeholder="Search posts or people" />
      {!posts && <Empty>Loading...</Empty>}
      {posts && posts.length === 0 && <Empty>No posts found.</Empty>}
      <div className="space-y-3">
        {posts?.map((p) => (
          <div key={p.id} className="rounded-2xl border border-line bg-mist p-4">
            <p className="text-sm font-semibold text-fg">{p.full_name} <span className="font-normal text-muted">@{p.username} · {formatRelativeTime(p.created_at)}</span></p>
            {p.content && <p className="mt-1 whitespace-pre-wrap break-words text-sm text-fg/90 line-clamp-4">{p.content}</p>}
            {p.image_url && <img src={optimizeImg(p.image_url, 300)} alt="" className="mt-2 max-h-40 rounded-xl" loading="lazy" />}
            {p.video_url && <p className="mt-2 text-xs text-muted">Has a video</p>}
            <div className="mt-3 flex gap-5 text-xs font-semibold">
              <Link href={`/post/${p.id}`} className="text-fg">View</Link>
              <button type="button" onClick={() => remove(p)} className="text-red-400">Delete</button>
            </div>
          </div>
        ))}
      </div>
    </AdminScreen>
  );
}
