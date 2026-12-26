'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRequireAdmin } from '@/contexts/useRequireAdmin';
import { useConfirm } from '@/contexts/ConfirmContext';
import { useToast } from '@/contexts/ToastContext';
import { AdminScreen, Chips, Empty, Search } from '@/components/AdminUI';
import { AdminPost, deleteAdminPost, getAdminPosts } from '@/lib/adminExtra';
import { deleteListingAdmin, getAdminListings } from '@/lib/admin';
import { ConsoleComment, deleteComment, getComments, useStaffRole } from '@/lib/console';
import { formatRelativeTime } from '@/lib/time';
import { optimizeImg } from '@/lib/img';
import { Skeletons } from '@/components/console/Ui';

interface Item { key: string; who: string; text: string; when: string | null; image?: string | null; href: string; remove: () => Promise<unknown> }

export default function TeamContentPage() {
  const { user, loading } = useRequireAdmin();
  const confirmDialog = useConfirm();
  const { showToast } = useToast();
  const role = useStaffRole();
  const [tab, setTab] = useState('posts');
  const [q, setQ] = useState('');
  const [items, setItems] = useState<Item[] | null>(null);

  const fetchItems = useCallback(async (): Promise<Item[]> => {
    if (tab === 'posts') {
      const r = await getAdminPosts(q.trim());
      return r.posts.map((p: AdminPost) => ({ key: `p${p.id}`, who: `@${p.username}`, text: p.content || (p.video_url ? 'Video' : 'Photo'), when: p.created_at, image: p.image_url, href: `/post/${p.id}`, remove: () => deleteAdminPost(p.id) }));
    }
    if (tab === 'listings') {
      const r = await getAdminListings({ search: q.trim() });
      return r.listings.map((l) => ({ key: `l${l.id}`, who: `@${l.seller.username} · ${l.kind}`, text: l.title, when: l.created_at, image: l.images?.[0], href: `/listing/${l.id}`, remove: () => deleteListingAdmin(l.id) }));
    }
    const r = await getComments();
    const find = q.trim().toLowerCase();
    return r.comments
      .filter((c: ConsoleComment) => !find || `${c.content} ${c.author}`.toLowerCase().includes(find))
      .map((c) => ({ key: `${c.kind}${c.id}`, who: `@${c.author} · on a ${c.kind}`, text: c.content, when: c.created_at, href: `/${c.kind}/${c.parent_id}`, remove: () => deleteComment(c) }));
  }, [tab, q]);

  useEffect(() => {
    if (!user) return;
    let alive = true;
    setItems(null);
    const t = setTimeout(() => {
      fetchItems()
        .then((r) => { if (alive) setItems(r); })
        .catch(() => { if (alive) { setItems([]); showToast('Could not load', 'error'); } });
    }, q ? 300 : 0);
    return () => { alive = false; clearTimeout(t); };
  }, [user, fetchItems]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading || !user) return <div className="min-h-screen bg-paper" />;

  async function remove(item: Item) {
    if (!(await confirmDialog({ title: 'Delete this?', description: 'This cannot be undone.', confirmLabel: 'Delete', danger: true }))) return;
    try {
      await item.remove();
      setItems((old) => (old || []).filter((x) => x.key !== item.key));
      showToast('Deleted', 'success');
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Could not delete', 'error');
    }
  }

  return (
    <AdminScreen title="Content" subtitle="Newest first">
      <Chips value={tab} onChange={setTab} options={([['posts', 'Posts'], ['listings', 'Listings'], ['comments', 'Comments']] as [string, string][]).filter(([v]) => v !== 'listings' || role !== 'community')} />
      <Search value={q} onChange={setQ} placeholder="Search" />
      {!items && <Skeletons />}
      {items && items.length === 0 && <Empty>Nothing here</Empty>}
      <div className="space-y-3">
        {(items || []).map((it) => (
          <div key={it.key} className="rounded-2xl border border-line bg-mist p-4">
            <p className="text-xs text-muted">{it.who}{it.when ? ` · ${formatRelativeTime(it.when)}` : ''}</p>
            <p className="mt-1 line-clamp-4 whitespace-pre-wrap break-words text-sm text-fg">{it.text}</p>
            {it.image && <img src={optimizeImg(it.image, 300)} alt="" loading="lazy" className="mt-2 max-h-40 rounded-xl" />}
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Link href={it.href} className="rounded-full border border-line py-2.5 text-center text-[13px] font-semibold text-fg">View</Link>
              <button type="button" onClick={() => remove(it)} className="rounded-full bg-red-500/15 py-2.5 text-[13px] font-semibold text-red-400">Delete</button>
            </div>
          </div>
        ))}
      </div>
    </AdminScreen>
  );
}
