'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRequireAdmin } from '@/contexts/useRequireAdmin';
import { getAdminListings, deleteListingAdmin } from '@/lib/admin';
import { useConfirm } from '@/contexts/ConfirmContext';
import { useToast } from '@/contexts/ToastContext';
import { Listing } from '@/types/listing';
import { AdminScreen, Chips, Search, Empty } from '@/components/AdminUI';

export default function AdminListingsPage() {
  const { user, loading } = useRequireAdmin();
  const confirmDialog = useConfirm();
  const { showToast } = useToast();
  const [listings, setListings] = useState<Listing[]>([]);
  const [search, setSearch] = useState('');
  const [kind, setKind] = useState('');
  const [busy, setBusy] = useState(true);

  useEffect(() => {
    if (!user) return;
    const timer = setTimeout(() => {
      setBusy(true);
      getAdminListings({ search, kind })
        .then((r) => setListings(r.listings))
        .catch(() => showToast('Could not load listings', 'error'))
        .finally(() => setBusy(false));
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, search, kind]);

  async function remove(id: number) {
    if (!(await confirmDialog({ title: 'Remove this listing?', description: 'This cannot be undone.', confirmLabel: 'Remove', danger: true }))) return;
    try {
      await deleteListingAdmin(id);
      setListings((prev) => prev.filter((l) => l.id !== id));
      showToast('Listing removed', 'success');
    } catch {
      showToast('Could not remove listing', 'error');
    }
  }

  if (loading || !user) return <div className="min-h-screen bg-paper" />;

  return (
    <AdminScreen title="Listings">
      <Search value={search} onChange={setSearch} placeholder="Search by title" />
      <Chips value={kind} onChange={setKind} options={[['', 'All'], ['gig', 'Gigs'], ['product', 'Products'], ['request', 'Requests']]} />
      {busy && <Empty>Loading...</Empty>}
      {!busy && listings.length === 0 && <Empty>No listings found.</Empty>}
      {!busy && (
        <div className="space-y-3">
          {listings.map((l) => (
            <div key={l.id} className="rounded-2xl border border-line bg-mist p-4">
              <p className="text-[15px] font-semibold text-fg">{l.title}</p>
              <p className="mt-0.5 text-xs text-muted">{l.kind} · @{l.seller.username}</p>
              <p className="mt-1 text-sm font-bold text-fg">{l.currency} {l.price.toLocaleString()}</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Link href={`/listing/${l.id}`} className="rounded-full border border-line py-2.5 text-center text-[13px] font-semibold text-fg">View</Link>
                <button type="button" onClick={() => remove(l.id)} className="rounded-full bg-red-500/15 py-2.5 text-[13px] font-semibold text-red-400">Remove</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </AdminScreen>
  );
}
