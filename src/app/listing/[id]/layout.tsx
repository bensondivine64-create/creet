import type { Metadata } from 'next';
import { publicData, short, SITE } from '@/lib/seo';
import { jsonLd, unique, words } from '@/lib/keywords';

type Item = { kind: string; title: string; description?: string; category?: string; price?: number; currency?: string; images?: string[]; condition?: string; stock?: number; seller?: { username: string; full_name: string } };
type Props = { params: Promise<{ id: string }> };

const load = (id: string) => publicData<Item>(`/listings/${encodeURIComponent(id)}`);

const KIND: Record<string, { label: string; phrases: (t: string) => string[] }> = {
  gig: { label: 'Hire a freelancer', phrases: (t) => [`hire ${t}`, `${t} freelancer`, `${t} services in Nigeria`] },
  product: { label: 'For sale', phrases: (t) => [`buy ${t}`, `${t} price in Nigeria`, `${t} for sale`] },
  request: { label: 'Wanted', phrases: (t) => [`${t} needed`, `${t} jobs`, `${t} request`] },
  hiring: { label: 'Job opening', phrases: (t) => [`${t} job`, `${t} hiring`, `${t} vacancy in Nigeria`] },
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const item = await load(id);
  const url = `${SITE}/listing/${id}`;
  if (!item) return { title: 'Listing' };
  const kind = KIND[item.kind] || KIND.product;
  const title = short(`${item.title} - ${kind.label}`, 70);
  const description = short(`${kind.label}: ${item.description || item.title}`);
  const images = item.images?.length ? [item.images[0]] : ['/opengraph-image'];
  return {
    title,
    description,
    keywords: unique(item.title, ...kind.phrases(item.title), item.category, ...words(item.description || ''), item.seller?.full_name, 'CREET'),
    alternates: { canonical: url },
    openGraph: { type: 'website', url, title, description, images },
    twitter: { card: 'summary_large_image', title, description, images },
  };
}

export default async function Layout({ children, params }: Props & { children: React.ReactNode }) {
  const { id } = await params;
  const item = await load(id);
  const url = `${SITE}/listing/${id}`;
  const seller = item?.seller && { '@type': 'Person', name: item.seller.full_name, url: `${SITE}/u/${encodeURIComponent(item.seller.username)}` };
  const offer = item?.price && item.currency ? { '@type': 'Offer', price: item.price, priceCurrency: item.currency, url } : undefined;
  const base = item && {
    '@context': 'https://schema.org',
    name: item.title,
    description: item.description,
    url,
    ...(item.images?.[0]?.startsWith('http') ? { image: item.images[0] } : {}),
  };
  const data = base && (
    item.kind === 'product'
      ? { ...base, '@type': 'Product', category: item.category, ...(offer ? { offers: { ...offer, availability: `https://schema.org/${item.stock === 0 ? 'OutOfStock' : 'InStock'}` } } : {}) }
      : item.kind === 'gig'
        ? { ...base, '@type': 'Service', serviceType: item.category, provider: seller, offers: offer }
        : { ...base, '@type': 'WebPage' }
  );
  return (
    <>
      {data && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(data) }} />}
      {children}
    </>
  );
}
