import type { Metadata } from 'next';
import Link from 'next/link';
import { publicData, short, SITE } from '@/lib/seo';
import type { PublicPost } from '@/lib/publicPosts';

export const revalidate = 3600;
export const metadata: Metadata = {
  title: 'Latest posts on CREET',
  description: 'What freelancers, vendors and buyers are posting on CREET.',
  alternates: { canonical: `${SITE}/p` },
};

export default async function PostsPage() {
  const posts = (await publicData<{ posts: PublicPost[] }>('/public/posts?limit=50'))?.posts || [];
  return (
    <main className="min-h-screen bg-black px-6 py-10">
      <div className="mx-auto max-w-2xl">
        <Link href="/" className="text-lg font-bold text-fg">CREET</Link>
        <h1 className="mt-8 font-display text-3xl font-bold text-fg">Latest posts</h1>
        <div className="mt-6 space-y-3">
          {posts.map((p) => (
            <Link key={p.id} href={`/p/${p.id}`} className="block rounded-2xl border border-line p-4">
              <p className="text-sm font-bold text-fg">{p.author.full_name} <span className="font-normal text-muted">@{p.author.username}</span></p>
              <p className="mt-1 text-sm text-fg/80">{short(p.content || 'Photo post', 200)}</p>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
