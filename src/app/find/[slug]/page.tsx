import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { short, SITE } from '@/lib/seo';
import { allListings, TOPICS } from '@/lib/find';
import { jsonLd } from '@/lib/keywords';

export const revalidate = 3600;
type Props = { params: Promise<{ slug: string }> };

const GROUPS = [
  { kinds: ['gig'], title: 'Freelancer gigs' },
  { kinds: ['product'], title: 'Products from vendors' },
  { kinds: ['request', 'hiring'], title: 'Requests and jobs from buyers' },
];

async function load(slug: string) {
  const topic = TOPICS.find((t) => t.slug === slug);
  if (!topic) return null;
  const items = (await allListings()).filter((i) => i.category === topic.name);
  return { topic, items };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await load((await params).slug);
  if (!data) return {};
  const { name, slug } = data.topic;
  const title = `${name} in Nigeria: freelancers, products and requests`;
  const description = `Hire ${name} freelancers, buy ${name} products and see what buyers are asking for on CREET.`;
  return {
    title,
    description,
    keywords: [`${name} Nigeria`, `hire ${name}`, `${name} freelancers`, `buy ${name}`, `${name} jobs`, 'CREET'],
    alternates: { canonical: `${SITE}/find/${slug}` },
    openGraph: { type: 'website', url: `${SITE}/find/${slug}`, title, description },
    // an empty page helps nobody, so keep it out of search until it has listings
    robots: data.items.length ? undefined : { index: false, follow: true },
  };
}

export default async function TopicPage({ params }: Props) {
  const data = await load((await params).slug);
  if (!data) notFound();
  const { topic, items } = data;
  const list = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: items.map((i, n) => ({ '@type': 'ListItem', position: n + 1, url: `${SITE}/listing/${i.id}`, name: i.title })),
  };

  return (
    <main className="min-h-screen bg-black px-6 py-10">
      <div className="mx-auto max-w-2xl">
        <Link href="/find" className="text-sm text-muted">All categories</Link>
        <h1 className="mt-6 font-display text-3xl font-bold text-fg">{topic.name} in Nigeria</h1>
        {items.length === 0 && <p className="mt-4 text-muted">Nothing here yet. Post the first one on CREET.</p>}
        {GROUPS.map((group) => {
          const found = items.filter((i) => group.kinds.includes(i.kind));
          if (!found.length) return null;
          return (
            <section key={group.title} className="mt-8">
              <h2 className="text-lg font-bold text-fg">{group.title}</h2>
              <div className="mt-3 space-y-3">
                {found.map((i) => (
                  <Link key={i.id} href={`/listing/${i.id}`} className="block rounded-2xl border border-line p-4">
                    <h3 className="font-semibold text-fg">{i.title}</h3>
                    {i.description && <p className="mt-1 text-sm text-muted">{short(i.description, 140)}</p>}
                    {i.seller && <p className="mt-1 text-xs text-fg/50">{i.seller.full_name}</p>}
                  </Link>
                ))}
              </div>
            </section>
          );
        })}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(list) }} />
      </div>
    </main>
  );
}
