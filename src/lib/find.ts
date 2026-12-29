import { CATEGORIES } from '@/lib/categories';
import { publicData } from '@/lib/seo';

export const slugOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const TOPICS = CATEGORIES.filter((c) => c !== 'Other').map((name) => ({ name, slug: slugOf(name) }));

export type FindItem = { id: number; kind: string; title: string; description?: string; category?: string; seller?: { username: string; full_name: string } };

export async function allListings(): Promise<FindItem[]> {
  const res = await Promise.all(['gig', 'product', 'request', 'hiring'].map((type) =>
    publicData<{ listings?: FindItem[] }>(`/listings?type=${type}&limit=100`)));
  return res.flatMap((r) => r?.listings || []);
}
