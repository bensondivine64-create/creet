import type { Metadata } from 'next';
import { publicData, short, SITE } from '@/lib/seo';
import { jsonLd, unique, words } from '@/lib/keywords';

type Profile = { full_name: string; role: string; short_bio?: string; location?: string; avatar?: string; categories?: string[]; listings?: { title: string }[] };
type Props = { params: Promise<{ username: string }> };

const load = (username: string) => publicData<Profile>(`/profile/${encodeURIComponent(username)}`);
const ROLE: Record<string, string> = { freelancer: 'Freelancer', vendor: 'Vendor', buyer: 'Buyer' };

function facts(p: Profile) {
  const role = ROLE[p.role] || 'Member';
  // buyers have interests, not skills
  const skills = p.role === 'buyer' ? [] : p.categories || [];
  const place = p.location ? ` in ${p.location}` : '';
  return { role, skills, place };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  const p = await load(username);
  const url = `${SITE}/u/${encodeURIComponent(username)}`;
  if (!p) return { title: `@${username}`, alternates: { canonical: url } };
  const { role, skills, place } = facts(p);
  const title = `${p.full_name} (@${username}) - ${skills[0] ? `${skills[0]} ` : ''}${role}${place}`;
  const offers = (p.listings || []).slice(0, 3).map((l) => l.title).join(', ');
  const description = short(
    [p.short_bio, `${p.full_name} is a ${role.toLowerCase()} on CREET${place}.`, offers && `${p.role === 'buyer' ? 'Looking for' : 'Offers'}: ${offers}.`]
      .filter(Boolean).join(' '));
  const images = p.avatar ? [p.avatar] : ['/opengraph-image'];
  return {
    title,
    description,
    keywords: unique(p.full_name, username, `${p.full_name} CREET`, `${role}${place}`,
      ...skills.map((s) => `${s} ${role.toLowerCase()}${place}`),
      ...words(`${p.short_bio || ''} ${(p.listings || []).map((l) => l.title).join(' ')}`)),
    alternates: { canonical: url },
    openGraph: { type: 'profile', url, title, description, images },
    twitter: { card: 'summary', title, description, images },
  };
}

export default async function Layout({ children, params }: Props & { children: React.ReactNode }) {
  const { username } = await params;
  const p = await load(username);
  const url = `${SITE}/u/${encodeURIComponent(username)}`;
  const data = p && {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url,
    mainEntity: {
      '@type': 'Person',
      name: p.full_name,
      alternateName: `@${username}`,
      url,
      ...(p.avatar?.startsWith('http') ? { image: p.avatar } : {}),
      ...(p.short_bio ? { description: p.short_bio } : {}),
      ...(facts(p).skills.length ? { knowsAbout: facts(p).skills } : {}),
    },
  };
  return (
    <>
      {data && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(data) }} />}
      {children}
    </>
  );
}
