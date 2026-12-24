'use client';

import { useEffect } from 'react';
import { getBranding } from '@/lib/branding';

// Uses the uploaded logo as the browser tab and home screen icon.
export default function BrandIcon() {
  useEffect(() => {
    getBranding()
      .then(({ logo_url }) => {
        if (!logo_url) return;
        for (const rel of ['icon', 'apple-touch-icon']) {
          const link = document.createElement('link');
          link.rel = rel;
          link.href = logo_url;
          document.head.appendChild(link);
        }
      })
      .catch(() => {});
  }, []);
  return null;
}
