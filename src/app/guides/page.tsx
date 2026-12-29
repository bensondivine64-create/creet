import type { Metadata } from 'next';
import Link from 'next/link';
import { SITE } from '@/lib/seo';
import { GUIDES } from '@/lib/guides';

export const metadata: Metadata = {
  title: 'Guides to hiring, selling and freelancing',
  description: 'Simple guides from CREET on hiring freelancers, selling products online and getting clients.',
  alternates: { canonical: `${SITE}/guides` },
};

export default function GuidesPage() {
  return (
    <main className="min-h-screen bg-black px-6 py-10">
      <div className="mx-auto max-w-2xl">
        <Link href="/" className="text-lg font-bold text-fg">CREET</Link>
        <h1 className="mt-8 font-display text-3xl font-bold text-fg">Guides</h1>
        <div className="mt-6 space-y-3">
          {GUIDES.map((g) => (
            <Link key={g.slug} href={`/guides/${g.slug}`} className="block rounded-2xl border border-line p-5">
              <h2 className="font-bold text-fg">{g.title}</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted">{g.description}</p>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
