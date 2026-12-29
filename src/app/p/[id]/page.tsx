import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { publicData, short, SITE } from '@/lib/seo';
import { hashtags, jsonLd, unique, words } from '@/lib/keywords';
import type { PublicPost } from '@/lib/publicPosts';

export const revalidate = 3600;
type Props = { params: Promise<{ id: string }> };

const load = async (id: string) =>
  /^\d+$/.test(id) ? publicData<PublicPost>(`/public/posts/${id}`) : null;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await load((await params).id);
  if (!post) return { title: 'Post', robots: { index: false } };
  const url = `${SITE}/p/${post.id}`;
  const title = `${post.author.full_name} on CREET: ${short(post.content || 'Photo', 60)}`;
  const description = short(post.content || `A post by ${post.author.full_name} on CREET`);
  const images = post.image_url?.startsWith('http') ? [post.image_url] : ['/opengraph-image'];
  return {
    title,
    description,
    keywords: unique(...hashtags(post.content), ...words(post.content), post.author.full_name, post.author.username, 'CREET'),
    alternates: { canonical: url },
    openGraph: { type: 'article', url, title, description, images },
    twitter: { card: 'summary_large_image', title, description, images },
  };
}

export default async function PublicPostPage({ params }: Props) {
  const post = await load((await params).id);
  if (!post) notFound();
  const profile = `${SITE}/u/${encodeURIComponent(post.author.username)}`;
  const data = {
    '@context': 'https://schema.org',
    '@type': 'SocialMediaPosting',
    url: `${SITE}/p/${post.id}`,
    headline: short(post.content || 'Photo post', 100),
    articleBody: post.content,
    datePublished: post.created_at,
    keywords: unique(...hashtags(post.content), ...words(post.content)).join(', '),
    ...(post.image_url?.startsWith('http') ? { image: post.image_url } : {}),
    author: { '@type': 'Person', name: post.author.full_name, url: profile },
  };
  return (
    <main className="min-h-screen bg-black px-6 py-10">
      <article className="mx-auto max-w-2xl">
        <Link href="/p" className="text-sm text-muted">Latest posts</Link>
        <h1 className="mt-6 text-lg font-bold text-fg">
          <Link href={`/u/${encodeURIComponent(post.author.username)}`}>{post.author.full_name}</Link> on CREET
        </h1>
        <p className="mt-3 whitespace-pre-wrap leading-relaxed text-fg/90">{post.content}</p>
        {post.image_url?.startsWith('http') && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.image_url} alt={short(post.content || 'Post photo', 100)} className="mt-4 w-full rounded-2xl" />
        )}
        <Link href={`/post/${post.id}`} className="mt-8 inline-block rounded-full bg-blue px-6 py-3 text-sm font-semibold text-black">Reply on CREET</Link>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(data) }} />
      </article>
    </main>
  );
}
