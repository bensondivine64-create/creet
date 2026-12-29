import type { Metadata } from 'next';
import Link from 'next/link';
import { SITE } from '@/lib/seo';
import { TOPICS } from '@/lib/find';

export const metadata: Metadata = {
  title: 'Find freelancers, products and jobs in Nigeria',
  description: 'Browse CREET by category: freelancer gigs, vendor products and buyer requests in Nigeria.',
  alternates: { canonical: `${SITE}/find` },
};

export default function FindPage() {
  return (
    <main className="min-h-screen bg-black px-6 py-10">
      <div className="mx-auto max-w-2xl">
        <Link href="/" className="text-lg font-bold text-fg">CREET</Link>
        <h1 className="mt-8 font-display text-3xl font-bold text-fg">Find freelancers, products and jobs</h1>
        <div className="mt-6 space-y-3">
          {TOPICS.map((t) => (
            <Link key={t.slug} href={`/find/${t.slug}`} className="block rounded-2xl border border-line p-5 font-bold text-fg">{t.name}</Link>
          ))}
        </div>
      </div>
    </main>
  );
}
