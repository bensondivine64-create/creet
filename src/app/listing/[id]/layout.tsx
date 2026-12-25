import type { Metadata } from 'next';
import { publicData, short, SITE } from '@/lib/seo';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const item = await publicData<{ title: string; description?: string; category?: string; images?: string[] }>(`/listings/${encodeURIComponent(id)}`);
  const url = `${SITE}/listing/${id}`;
  if (!item) return { title: 'Listing' };
  const description = short(item.description || `${item.title} on CREET`);
  const images = item.images?.length ? [item.images[0]] : ['/opengraph-image'];
  return {
    title: short(item.title, 60),
    description,
    alternates: { canonical: url },
    openGraph: { type: 'website', url, title: item.title, description, images },
    twitter: { card: 'summary_large_image', title: item.title, description, images },
  };
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
