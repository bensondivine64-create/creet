import type { Metadata } from 'next';
import Link from 'next/link';
import { SITE } from '@/lib/seo';
import { publicIndex } from '@/lib/publicIndex';

export const revalidate = 3600;
export const metadata: Metadata = {
  title: 'People on CREET: freelancers, vendors and buyers',
  description: 'Find people by name on CREET: freelancers, vendors and buyers.',
  alternates: { canonical: `${SITE}/directory` },
};

const GROUPS = [['freelancer', 'Freelancers'], ['vendor', 'Vendors'], ['buyer', 'Buyers']];

export default async function DirectoryPage() {
  const { people } = await publicIndex();
  return (
    <main className="min-h-screen bg-black px-6 py-10">
      <div className="mx-auto max-w-2xl">
        <Link href="/" className="text-lg font-bold text-fg">CREET</Link>
        <h1 className="mt-8 font-display text-3xl font-bold text-fg">People on CREET</h1>
        {GROUPS.map(([role, title]) => {
          const found = people.filter((p) => p.role === role);
          if (!found.length) return null;
          return (
            <section key={role} className="mt-8">
              <h2 className="text-lg font-bold text-fg">{title}</h2>
              <ul className="mt-3 divide-y divide-line">
                {found.map((p) => (
                  <li key={p.username}>
                    <Link href={`/u/${encodeURIComponent(p.username)}`} className="block py-3">
                      <span className="font-semibold text-fg">{p.full_name}</span>
                      <span className="text-sm text-muted"> @{p.username}{p.location ? ` · ${p.location}` : ''}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </main>
  );
}
