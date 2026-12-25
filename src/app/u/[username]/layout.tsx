import type { Metadata } from 'next';
import { publicData, short, SITE } from '@/lib/seo';

export async function generateMetadata({ params }: { params: Promise<{ username: string }> }): Promise<Metadata> {
  const { username } = await params;
  const p = await publicData<{ full_name: string; role: string; short_bio?: string; location?: string; avatar?: string }>(`/profile/${encodeURIComponent(username)}`);
  const url = `${SITE}/u/${encodeURIComponent(username)}`;
  if (!p) return { title: `@${username}`, alternates: { canonical: url } };
  const title = `${p.full_name} (@${username})`;
  const description = short(p.short_bio || `${p.full_name} is a ${p.role} on CREET${p.location ? ` in ${p.location}` : ''}. View their profile and get in touch.`);
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: 'profile', url, title, description, images: p.avatar ? [p.avatar] : ['/opengraph-image'] },
    twitter: { card: 'summary', title, description, images: p.avatar ? [p.avatar] : ['/opengraph-image'] },
  };
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
