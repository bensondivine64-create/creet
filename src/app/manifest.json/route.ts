// Built on each request so the logo uploaded in Admin becomes the app icon.
export const dynamic = 'force-dynamic';

const base = {
  "name": "CREET",
  "short_name": "CREET",
  "description": "Buy, hire, and sell, all in one place.",
  "id": "/",
  "scope": "/",
  "start_url": "/browse",
  "display": "standalone",
  "background_color": "#000000",
  "theme_color": "#000000",
  "orientation": "portrait"
};

export async function GET() {
  const api = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000/api';
  let icons: unknown = [192, 512].map((n) => ({ src: `/icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' }));
  try {
    const res = await fetch(`${api}/branding`, { cache: 'no-store', signal: AbortSignal.timeout(5000) });
    const { logo_url } = await res.json();
    if (logo_url) {
      icons = [192, 512].map((size) => ({
        src: logo_url.replace('/image/upload/', `/image/upload/w_${size},h_${size},c_pad,b_black,f_png/`).replace(/\.(jpe?g|webp|png)$/i, '.png'),
        sizes: `${size}x${size}`,
        type: 'image/png',
      }));
    }
  } catch {
    // backend asleep: keep the default icons
  }
  return Response.json({ ...base, icons }, { headers: { 'Content-Type': 'application/manifest+json' } });
}
