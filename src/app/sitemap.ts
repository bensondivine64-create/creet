import type { MetadataRoute } from 'next';
import { publicData, SITE } from '@/lib/seo';
import { parseTime } from '@/lib/time';
import { GUIDES } from '@/lib/guides';
import { publicIndex } from '@/lib/publicIndex';
import { allListings, TOPICS } from '@/lib/find';
import type { PublicPost } from '@/lib/publicPosts';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = [
    ['', 1], ['/browse', 0.9], ['/about', 0.8], ['/faq', 0.8], ['/freelancer/signup', 0.7], ['/vendor/signup', 0.7],
    ['/buyer/signup', 0.7], ['/guides', 0.8],
    ...GUIDES.map((g) => [`/guides/${g.slug}`, 0.7]), ['/terms', 0.3], ['/privacy', 0.3],
  ].map(([path, priority]) => ({ url: `${SITE}${path}`, changeFrequency: 'daily' as const, priority: priority as number }));

  const [lists, people] = await Promise.all([
    Promise.all(['gig', 'product', 'request'].map((type) =>
      publicData<{ listings?: { id: number; created_at?: string }[] }>(`/listings?type=${type}&limit=100`))),
    Promise.all(['freelancer', 'vendor', 'buyer'].map((role) =>
      publicData<{ profiles?: { username: string }[] }>(`/profile/directory/${role}?limit=100`))),
  ]);

  for (const item of lists.flatMap((r) => r?.listings || [])) {
    pages.push({ url: `${SITE}/listing/${item.id}`, lastModified: item.created_at ? parseTime(item.created_at) : undefined, changeFrequency: 'weekly', priority: 0.6 });
  }
  for (const person of people.flatMap((r) => r?.profiles || [])) {
    pages.push({ url: `${SITE}/u/${encodeURIComponent(person.username)}`, changeFrequency: 'weekly', priority: 0.5 });
  }
  const [posts, listed] = await Promise.all([
    publicData<{ posts: PublicPost[] }>('/public/posts?limit=500'),
    allListings(),
  ]);
  pages.push({ url: `${SITE}/find`, changeFrequency: 'daily', priority: 0.8 });
  for (const topic of TOPICS.filter((t) => listed.some((i) => i.category === t.name))) {
    pages.push({ url: `${SITE}/find/${topic.slug}`, changeFrequency: 'daily', priority: 0.8 });
  }
  pages.push({ url: `${SITE}/p`, changeFrequency: 'daily', priority: 0.6 });
  for (const post of posts?.posts || []) {
    pages.push({ url: `${SITE}/p/${post.id}`, lastModified: post.created_at ? parseTime(post.created_at) : undefined, priority: 0.5 });
  }
  // everyone and everything, not only the first hundred
  const all = await publicIndex();
  const seen = new Set(pages.map((p) => p.url));
  const add = (url: string, extra: Partial<MetadataRoute.Sitemap[number]>) => {
    if (!seen.has(url)) {
      seen.add(url);
      pages.push({ url, ...extra });
    }
  };
  add(`${SITE}/directory`, { changeFrequency: 'daily', priority: 0.7 });
  for (const p of all.people) add(`${SITE}/u/${encodeURIComponent(p.username)}`, { changeFrequency: 'weekly', priority: 0.5 });
  for (const l of all.listings) add(`${SITE}/listing/${l.id}`, { lastModified: l.created_at ? parseTime(l.created_at) : undefined, priority: 0.6 });
  return pages;
}
