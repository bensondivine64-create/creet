// Plain how-to guides. Keep every statement true to how CREET works.
export type Guide = {
  slug: string;
  title: string;
  description: string;
  intro: string;
  sections: { heading: string; text?: string; steps?: string[] }[];
};

export const GUIDES: Guide[] = [
  {
    slug: 'how-to-hire-a-freelancer-in-nigeria',
    title: 'How to hire a freelancer in Nigeria',
    description: 'How to find a freelancer on CREET, what to agree before work starts and how to stay safe when paying.',
    intro: 'To hire a freelancer, find someone whose work fits the job, agree on the work, price and delivery time in writing, and be careful about paying in full before you receive anything.',
    sections: [
      { heading: 'Hire from a gig', steps: ['Create a buyer account on creet.name.ng and confirm your email.', 'Browse the gigs and open one that fits your job.', 'Check the freelancer profile, then tap Message.', 'Agree on the work, price and delivery time before you start.'] },
      { heading: 'Or post a request', text: 'If you cannot find what you need, post a request with a title, details and your budget, so freelancers can reach you. You can add a deadline and pictures.' },
      { heading: 'What to put in your agreement', steps: ['Exactly what will be delivered.', 'The price and currency.', 'The delivery date.', 'How many changes are included.'] },
      { heading: 'Stay safe', text: 'Keep your agreement in the CREET chat. Never share your password or verification codes. You can block or report an account from its profile or from the chat.' },
    ],
  },
  {
    slug: 'how-to-sell-online-in-nigeria',
    title: 'How to sell products online in Nigeria',
    description: 'How vendors list products on CREET and write listings that buyers trust.',
    intro: 'To sell online you need clear photos, a fair price, an honest description and quick replies. On CREET you list products with a vendor account.',
    sections: [
      { heading: 'List your first product', steps: ['Create a vendor account on creet.name.ng and confirm your email.', 'Set up your store profile.', 'Post a product with photos, title, description, category, price, stock and condition.', 'Reply to buyers who message you.'] },
      { heading: 'Write a listing buyers trust', text: 'Use your own photos in good light. Say the true condition, what is included, where you are and whether you deliver. A buyer who knows what to expect is less likely to complain.' },
      { heading: 'Stay safe', text: 'Keep your agreement in the CREET chat, confirm payment in your own bank app before you send goods, and never share your password or verification codes.' },
    ],
  },
  {
    slug: 'how-to-get-clients-as-a-freelancer',
    title: 'How to get clients as a freelancer',
    description: 'How to set up a profile and gigs on CREET that help buyers choose you.',
    intro: 'Clients pick freelancers they understand and trust. Say clearly what you do, show your work and reply fast.',
    sections: [
      { heading: 'Set up on CREET', steps: ['Create a freelancer account and complete your profile.', 'Add a photo and a short bio that says what you do.', 'Post a gig with a clear title, description, category, price and delivery days.', 'Check the requests buyers post and message the ones you can do.'] },
      { heading: 'Make your gig easy to choose', text: 'Offer one clear service in each gig. Say what the buyer gets, what you need from them and how long it takes. Only promise what you can deliver.' },
      { heading: 'Build trust', text: 'Share your work as posts, reply politely, and keep every agreement in the chat so both sides can check it.' },
    ],
  },
];
