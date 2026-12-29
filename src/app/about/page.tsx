import type { Metadata } from 'next';
import Link from 'next/link';
import { COMPANY, FOUNDER, SITE } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'About CREET and its founder Benson Divine',
  description: `CREET was founded by ${FOUNDER} and is built by ${COMPANY}. Learn what you can do on CREET: hire freelancers, buy and sell products, and post requests.`,
  alternates: { canonical: `${SITE}/about` },
};

const sections = [
  ['Hire freelancers', 'Browse gigs from freelancers, see their profiles and message them directly.'],
  ['Buy and sell products', 'Vendors list what they sell and buyers find it in one marketplace.'],
  ['Post a request', 'Say what you need and let freelancers and vendors come to you.'],
  ['Stay connected', 'Share posts and videos, follow verified accounts and chat with anyone from their profile.'],
];

const faq = [
  ['What is CREET?', 'CREET is an online marketplace and social network where people hire freelancers, buy and sell products, and post requests. Its official website is creet.name.ng.'],
  ['Who founded CREET?', `CREET was founded by ${FOUNDER} and is built by ${COMPANY}.`],
  ['How do I join CREET?', 'Open creet.name.ng, choose Buyer, Freelancer or Vendor, and create your account.'],
  ['How do I hire a freelancer on CREET?', 'Browse the gigs, open the freelancer profile and send them a message describing the job.'],
  ['How do I sell on CREET?', 'Sign up as a vendor to list products, or as a freelancer to offer your services as gigs.'],
  ['Can I chat with people on CREET?', 'Yes. You can message people from their profile and send text, photos and voice notes.'],
];

const faqData = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
};

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-black px-6 py-10">
      <article className="mx-auto max-w-2xl">
        <Link href="/" className="text-lg font-bold text-fg">CREET</Link>
        <h1 className="mt-8 font-display text-3xl font-bold text-fg">About CREET</h1>
        <p className="mt-4 leading-relaxed text-fg/80">
          CREET is a marketplace and social network where buyers, freelancers and vendors meet. You can hire, buy, sell and talk in one place.
        </p>

        {sections.map(([title, text]) => (
          <section key={title} className="mt-7">
            <h2 className="text-lg font-bold text-fg">{title}</h2>
            <p className="mt-1 leading-relaxed text-muted">{text}</p>
          </section>
        ))}

        <section className="mt-10">
          <h2 className="text-xl font-bold text-fg">Questions about CREET</h2>
          {faq.map(([q, a]) => (
            <div key={q} className="mt-5">
              <h3 className="font-semibold text-fg">{q}</h3>
              <p className="mt-1 leading-relaxed text-muted">{a}</p>
            </div>
          ))}
        </section>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqData) }} />

        <section className="mt-10 rounded-2xl border border-line p-5">
          <h2 className="text-lg font-bold text-fg">Founder</h2>
          <p className="mt-2 leading-relaxed text-fg/80">
            CREET was founded by <strong>{FOUNDER}</strong> and is built by <strong>{COMPANY}</strong>.
          </p>
        </section>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/browse" className="rounded-full bg-blue px-6 py-3 text-sm font-semibold text-black">Explore CREET</Link>
          <Link href="/faq" className="rounded-full border border-line px-6 py-3 text-sm font-semibold text-fg">Read the FAQ</Link>
          <Link href="/guides" className="rounded-full border border-line px-6 py-3 text-sm font-semibold text-fg">Guides</Link>
          <Link href="/" className="rounded-full border border-line px-6 py-3 text-sm font-semibold text-fg">Create an account</Link>
        </div>
      </article>
    </main>
  );
}
