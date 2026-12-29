import type { Metadata, Viewport } from "next";
import { Sora, Plus_Jakarta_Sans, IBM_Plex_Mono } from "next/font/google";
import { AuthProvider } from "@/contexts/AuthContext";
import { ToastProvider } from "@/contexts/ToastContext";
import { ConfirmProvider } from "@/contexts/ConfirmContext";
import { NotificationsProvider } from "@/contexts/NotificationsContext";
import IntroSplash from "@/components/IntroSplash";
import CookieConsentBanner from "@/components/CookieConsentBanner";
import AppEnhancements from "@/components/AppEnhancements";
import NavProgress from "@/components/NavProgress";
import AttributionCapture from "@/components/AttributionCapture";
import FeedbackPrompt from "@/components/FeedbackPrompt";
import PageTransition from "@/components/PageTransition";
import BrandIcon from "@/components/BrandIcon";
import { API, COMPANY, DESCRIPTION, FOUNDER, NAME, SITE, TAGLINE } from "@/lib/seo";
import AppShell from "@/components/AppShell";
import "./globals.css";

const display = Sora({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

const body = Plus_Jakarta_Sans({
  variable: "--font-body",
  subsets: ["latin"],
});

const mono = IBM_Plex_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["500", "600"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: `${NAME}: ${TAGLINE}`, template: `%s | ${NAME}` },
  description: DESCRIPTION,
  applicationName: NAME,
  keywords: ["CREET", "hire freelancers in Nigeria", "buy and sell in Nigeria", "freelance jobs in Nigeria", "Nigerian marketplace", "find vendors", "post a request", "freelancers in Nigeria", "hire freelancers", "online marketplace", "buy and sell online", "sell services online", "gigs", "vendors", "Benson Divine", "CU_RIOUS TECH"],
  authors: [{ name: FOUNDER, url: `${SITE}/about` }],
  creator: FOUNDER,
  publisher: COMPANY,
  category: "marketplace",
  openGraph: { type: "website", siteName: NAME, locale: "en_NG", title: `${NAME}: ${TAGLINE}`, description: DESCRIPTION },
  twitter: { card: "summary_large_image", title: `${NAME}: ${TAGLINE}`, description: DESCRIPTION },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/icon-96.png", sizes: "96x96", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "CREET",
  },
};

const structured = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE}/#organization`,
      name: NAME,
      url: SITE,
      logo: `${SITE}/icon-512.png`,
      image: `${SITE}/opengraph-image`,
      alternateName: ["CREET marketplace", "creet.name.ng"],
      description: DESCRIPTION,
      founder: { "@type": "Person", name: FOUNDER },
      parentOrganization: { "@type": "Organization", name: COMPANY },
    },
    { "@type": "WebSite", "@id": `${SITE}/#website`, url: SITE, name: NAME, publisher: { "@id": `${SITE}/#organization` } },
  ],
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: "#000000",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${body.variable} ${mono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-body text-fg bg-paper">
        <script dangerouslySetInnerHTML={{ __html: "window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__creetInstall=e;window.dispatchEvent(new Event('creet:ready'))})" }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structured) }} />
        <link rel="preconnect" href={new URL(API).origin} crossOrigin="use-credentials" />
        <IntroSplash />
        <AuthProvider>
          <ToastProvider>
            <ConfirmProvider>
              <NotificationsProvider>
                <PageTransition>{children}</PageTransition>
                <FeedbackPrompt />
                <AppShell />
              </NotificationsProvider>
            </ConfirmProvider>
          </ToastProvider>
        </AuthProvider>
        <NavProgress />
        <AppEnhancements />
        <BrandIcon />
        <CookieConsentBanner />
        <AttributionCapture />
      </body>
    </html>
  );
}
