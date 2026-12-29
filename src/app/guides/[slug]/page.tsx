import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { NAME, SITE } from '@/lib/seo';
import { GUIDES } from '@/lib/guides';

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const guide = GUIDES.find((g) => g.slug === slug);
  if (!guide) return {};
  const url = `${SITE}/guides/${guide.slug}`;
  return {
    title: guide.title,
    description: guide.description,
    alternates: { canonical: url },
    openGraph: { type: 'article', url, title: guide.title, description: guide.description },
  };
}

export default async function GuidePage({ params }: Props) {
  const { slug } = await params;
  const guide = GUIDES.find((g) => g.slug === slug);
  if (!guide) notFound();
  const url = `${SITE}/guides/${guide.slug}`;
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Article', headline: guide.title, description: guide.description, mainEntityOfPage: url, author: { '@type': 'Organization', name: NAME, url: SITE }, publisher: { '@id': `${SITE}/#organization` } },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: NAME, item: SITE },
          { '@type': 'ListItem', position: 2, name: 'Guides', item: `${SITE}/guides` },
          { '@type': 'ListItem', position: 3, name: guide.title, item: url },
        ],
      },
    ],
  };

  return (
    <main className="min-h-screen bg-black px-6 py-10">
      <article className="mx-auto max-w-2xl">
        <Link href="/guides" className="text-sm text-muted">All guides</Link>
        <h1 className="mt-6 font-display text-3xl font-bold text-fg">{guide.title}</h1>
        <p className="mt-4 leading-relaxed text-fg/90">{guide.intro}</p>
        {guide.sections.map((s) => (
          <section key={s.heading} className="mt-8">
            <h2 className="text-lg font-bold text-fg">{s.heading}</h2>
            {s.text && <p className="mt-2 leading-relaxed text-muted">{s.text}</p>}
            {s.steps && (
              <ol className="mt-2 list-decimal space-y-1.5 pl-5 leading-relaxed text-muted">
                {s.steps.map((step) => <li key={step}>{step}</li>)}
              </ol>
            )}
          </section>
        ))}
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/browse" className="rounded-full bg-blue px-6 py-3 text-sm font-semibold text-black">Explore CREET</Link>
          <Link href="/faq" className="rounded-full border border-line px-6 py-3 text-sm font-semibold text-fg">Read the FAQ</Link>
        </div>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />
      </article>
    </main>
  );
}
