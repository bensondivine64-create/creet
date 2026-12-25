import { ImageResponse } from 'next/og';

export const alt = 'CREET: hire freelancers, buy and sell online';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: 90, background: '#000', color: '#fff' }}>
        <div style={{ display: 'flex', fontSize: 150, fontWeight: 800, letterSpacing: -4 }}>CREET</div>
        <div style={{ display: 'flex', fontSize: 46, color: '#d4d4d4', marginTop: 8 }}>Hire freelancers. Buy and sell. All in one place.</div>
        <div style={{ display: 'flex', fontSize: 28, color: '#8a8a8a', marginTop: 60 }}>Founded by Benson Divine · CU_RIOUS TECH · creet.name.ng</div>
      </div>
    ),
    size
  );
}
