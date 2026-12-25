import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/admin', '/inbox', '/settings', '/profile', '/feed', '/post/', '/post-gig', '/post-product', '/post-request',
        '/notifications', '/saved', '/connections', '/dashboard', '/create-profile', '/verify', '/reset-password',
        '/listing/*/edit-',
      ],
    },
    sitemap: `${SITE}/sitemap.xml`,
    host: SITE,
  };
}
