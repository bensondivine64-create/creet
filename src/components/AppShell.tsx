'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { getBranding } from '@/lib/branding';
import { pingPresence } from '@/lib/adminExtra';

interface InstallEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const SINCE = 'creet_install_since';
const SKIPPED = 'creet_install_skip';
const LATER = 14 * 24 * 60 * 60 * 1000;

const read = (k: string) => { try { return Number(localStorage.getItem(k)) || 0; } catch { return 0; } };
const save = (k: string, v: number) => { try { localStorage.setItem(k, String(v)); } catch { /* storage off */ } };
const installed = () => window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;

export default function AppShell() {
  const { user } = useAuth();
  const path = usePathname();
  const [offer, setOffer] = useState<InstallEvent | null>(null);
  const [open, setOpen] = useState(false);
  const [logo, setLogo] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
    const onOffer = (e: Event) => { e.preventDefault(); setOffer(e as InstallEvent); };
    const onAsk = () => setOpen(true);
    const onDone = () => setOpen(false);
    // after a new release, an old open page can fail to load a screen: reload once
    const onBroken = (e: PromiseRejectionEvent) => {
      if (e.reason?.name !== 'ChunkLoadError' || Date.now() - read('creet_reloaded') < 60000) return;
      save('creet_reloaded', Date.now());
      window.location.reload();
    };
    window.addEventListener('beforeinstallprompt', onOffer);
    window.addEventListener('appinstalled', onDone);
    window.addEventListener('creet:install', onAsk);
    window.addEventListener('unhandledrejection', onBroken);
    return () => {
      window.removeEventListener('beforeinstallprompt', onOffer);
      window.removeEventListener('appinstalled', onDone);
      window.removeEventListener('creet:install', onAsk);
      window.removeEventListener('unhandledrejection', onBroken);
    };
  }, []);

  // tells the server you are here
  useEffect(() => {
    if (!user) return;
    const ping = () => { if (document.visibilityState === 'visible') pingPresence().catch(() => {}); };
    ping();
    const t = setInterval(ping, 60000);
    document.addEventListener('visibilitychange', ping);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', ping); };
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // ask to install one minute after sign up or first use
  useEffect(() => {
    if (!user || open || installed() || Date.now() - read(SKIPPED) < LATER) return;
    if (!read(SINCE)) save(SINCE, Date.now());
    const wait = Math.max(5000, read(SINCE) + 60000 - Date.now());
    const t = setTimeout(() => {
      const typing = ['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName || '');
      if (typing || /^\/(inbox|admin|post-)/.test(window.location.pathname)) setRetry((n) => n + 1);
      else setOpen(true);
    }, retry ? 20000 : wait);
    return () => clearTimeout(t);
  }, [user?.id, path, retry, open]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (open) getBranding().then((r) => setLogo(r.logo_url)).catch(() => {});
  }, [open]);

  if (!open) return null;

  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const skip = () => { save(SKIPPED, Date.now()); setOpen(false); };

  async function install() {
    if (!offer) return;
    await offer.prompt();
    const { outcome } = await offer.userChoice;
    setOffer(null);
    if (outcome === 'accepted') setOpen(false);
    else skip();
  }

  return (
    <div className="fixed inset-0 z-[90] flex flex-col justify-end bg-black/70">
      <div className="mx-auto w-full max-w-md rounded-t-3xl border-t border-line bg-black px-6 pb-8 pt-6 text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl bg-white text-2xl font-extrabold text-black">
          {logo ? <img src={logo} alt="CREET" className="h-full w-full object-cover" /> : 'C'}
        </span>
        <h2 className="mt-4 font-display text-xl font-bold text-fg">Install CREET</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">Open it from your home screen, full screen, just like an app.</p>
        {!offer && (
          <p className="mt-4 rounded-2xl bg-mist px-4 py-3 text-sm leading-relaxed text-fg">
            {ios ? 'Tap the Share button in Safari, then tap "Add to Home Screen".' : 'Open your browser menu (⋮), then tap "Install app" or "Add to Home screen".'}
          </p>
        )}
        {offer && <button type="button" onClick={install} className="mt-5 w-full rounded-full bg-white py-3.5 text-sm font-bold text-black active:scale-[0.98]">Install</button>}
        <button type="button" onClick={skip} className="mt-2 w-full py-3 text-sm font-semibold text-muted">Skip</button>
      </div>
    </div>
  );
}
