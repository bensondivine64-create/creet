import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'CREET FAQ',
  description: 'Answers to common questions about CREET: accounts, messages, posts, hiring, selling, verification and safety.',
  alternates: { canonical: 'https://creet.name.ng/faq' },
};

const sections = [
  {
    "id": "general",
    "title": "General",
    "items": [
      {
        "q": "What is CREET?",
        "a": "CREET is a marketplace and social network where people hire freelancers, buy and sell products, post requests and chat. The website is creet.name.ng."
      },
      {
        "q": "Who founded CREET?",
        "a": "CREET was founded by Benson Divine and is built by CU_RIOUS TECH."
      },
      {
        "q": "Who is CREET for?",
        "a": "Buyers who need a product or a service, freelancers who offer skills, and vendors who sell products."
      },
      {
        "q": "Do I need to download an app?",
        "a": "No. CREET works in your browser. You can also use your browser menu to add it to your home screen so it opens like an app."
      }
    ]
  },
  {
    "id": "your-account",
    "title": "Your account",
    "items": [
      {
        "q": "How do I create an account?",
        "a": "Open creet.name.ng, choose Buyer, Freelancer or Vendor, fill in your details and confirm your email."
      },
      {
        "q": "I did not get my verification email. What do I do?",
        "a": "Check your spam folder and confirm that you typed your email correctly. Then try logging in again to continue verification."
      },
      {
        "q": "I forgot my password.",
        "a": "Tap Log in, then choose the forgot password option and follow the email you receive."
      },
      {
        "q": "Can I use more than one account?",
        "a": "Yes. You can add up to three accounts in Settings and switch between them."
      },
      {
        "q": "How do I delete my account?",
        "a": "Go to Settings, then your account settings. Deleting an account is permanent and cannot be undone."
      }
    ]
  },
  {
    "id": "messages",
    "title": "Messages",
    "items": [
      {
        "q": "How do I message someone?",
        "a": "Open their profile and tap Message."
      },
      {
        "q": "Can I send photos and voice notes?",
        "a": "Yes. Use the paperclip or camera for photos, and hold a conversation with voice notes using the microphone button."
      },
      {
        "q": "What do the two lines on my message mean?",
        "a": "They show your message was sent. They turn bright white when the other person has seen it."
      },
      {
        "q": "Can I see when someone is typing?",
        "a": "Yes. The top of the chat shows when the other person is typing or recording a voice note."
      },
      {
        "q": "How do I mute a chat?",
        "a": "Tap the name at the top of the chat, then tap Mute. Muted chats no longer count on your inbox badge on that phone."
      }
    ]
  },
  {
    "id": "feed-and-posts",
    "title": "Feed and posts",
    "items": [
      {
        "q": "What can I post?",
        "a": "Text, photos, videos and files."
      },
      {
        "q": "Can I reply to and like comments?",
        "a": "Yes. Open the comments on a post, then tap Reply or the heart beside a comment."
      },
      {
        "q": "What are views?",
        "a": "Views show how many people had the post on their screen. Each person is counted once."
      },
      {
        "q": "Why can I only follow some people?",
        "a": "Only verified accounts can be followed."
      }
    ]
  },
  {
    "id": "buying-and-selling",
    "title": "Buying and selling",
    "items": [
      {
        "q": "How do I hire a freelancer?",
        "a": "Browse the gigs, open one you like and message the freelancer. Agree on the work, price and delivery time before you start."
      },
      {
        "q": "How do I sell something?",
        "a": "Vendors can post products and freelancers can post gigs. Add clear photos, a price and an honest description."
      },
      {
        "q": "How do I ask for something I cannot find?",
        "a": "Post a request that says what you need, so freelancers and vendors can reach you."
      }
    ]
  },
  {
    "id": "verification-and-premium",
    "title": "Verification and Premium",
    "items": [
      {
        "q": "What does the blue badge mean?",
        "a": "It marks a verified account. This includes accounts verified by CREET and accounts with an active Premium plan."
      },
      {
        "q": "What is CREET Premium?",
        "a": "A paid plan that gives buyers, freelancers and vendors extra visibility and tools, including a badge. Open the Premium page to see current prices."
      }
    ]
  },
  {
    "id": "safety-and-support",
    "title": "Safety and support",
    "items": [
      {
        "q": "How do I stay safe when paying?",
        "a": "Never share your password or verification codes. Check the profile first, keep your agreement in the CREET chat and be careful about paying in full before you receive anything."
      },
      {
        "q": "How do I block or report someone?",
        "a": "Open their profile or the chat profile. You can block them or report them there."
      },
      {
        "q": "Can I hide when I am online?",
        "a": "Yes. Turn off the option that shows when you are active in your privacy settings."
      },
      {
        "q": "How do I get help?",
        "a": "Open the support chat in your inbox. CREET AI answers first, and you can ask to talk to human support."
      }
    ]
  }
];

const structured = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: sections.flatMap((s) => s.items.map((i) => ({ '@type': 'Question', name: i.q, acceptedAnswer: { '@type': 'Answer', text: i.a } }))),
};

export default function FaqPage() {
  return (
    <main className="min-h-screen scroll-smooth bg-white text-black">
      <header className="sticky top-0 z-20 border-b border-neutral-200 bg-white/95 backdrop-blur safe-top">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-3.5">
          <Link href="/" className="text-lg font-extrabold tracking-tight text-black">CREET</Link>
          <nav className="flex gap-5 text-sm font-medium text-neutral-500">
            <Link href="/">Home</Link>
            <Link href="/about">About</Link>
            <span className="font-semibold text-black">FAQ</span>
          </nav>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-5 pb-16 pt-8">
        <h1 className="font-display text-3xl font-bold text-black">CREET FAQ</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-neutral-600">
          Answers to the questions people ask most about CREET. Tap a question to jump to its answer.
        </p>

        <div className="mt-7 rounded-2xl bg-neutral-100 p-5">
          {sections.map((s) => (
            <div key={s.id} className="mb-5 last:mb-0">
              <a href={`#${s.id}`} className="text-[15px] font-bold text-black">{s.title}</a>
              <ul className="mt-2 space-y-2">
                {s.items.map((i, n) => (
                  <li key={i.q}><a href={`#${s.id}-${n}`} className="text-sm leading-snug text-neutral-600 underline decoration-neutral-300 underline-offset-2">{i.q}</a></li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {sections.map((s) => (
          <section key={s.id} id={s.id} className="mt-12 scroll-mt-20">
            <h2 className="border-b border-neutral-200 pb-2 font-display text-2xl font-bold text-black">{s.title}</h2>
            {s.items.map((i, n) => (
              <div key={i.q} id={`${s.id}-${n}`} className="mt-6 scroll-mt-20">
                <h3 className="text-[17px] font-bold text-black">{i.q}</h3>
                <p className="mt-1.5 text-[15px] leading-relaxed text-neutral-700">{i.a}</p>
              </div>
            ))}
          </section>
        ))}

        <div className="mt-14 rounded-2xl bg-neutral-100 p-6 text-center">
          <p className="font-bold text-black">Still need help?</p>
          <p className="mt-1 text-sm text-neutral-600">Chat with CREET support.</p>
          <Link href="/inbox/support" className="mt-4 inline-block rounded-full bg-black px-7 py-3 text-sm font-semibold text-white">Contact support</Link>
        </div>
        <p className="mt-10 text-center text-xs text-neutral-500">Founded by Benson Divine · CU_RIOUS TECH</p>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structured) }} />
    </main>
  );
}
