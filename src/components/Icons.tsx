export const PATHS = {
  back: 'M15 18l-6-6 6-6',
  next: 'M9 6l6 6-6 6',
  more: 'M12 6h.01M12 12h.01M12 18h.01',
  message: 'M21 11.5a8.4 8.4 0 01-12.2 7.5L3 21l2-5.8A8.4 8.4 0 1121 11.5z',
  bell: 'M18 9a6 6 0 10-12 0c0 7-3 8-3 8h18s-3-1-3-8M10 21h4',
  bellOff: 'M10 21h4M17 17H3s3-1 3-8c0-.8.2-1.6.5-2.300M9 3.800A6 6 0 0118 9c0 3 .6 5 1.300 6.300M3 3l18 18',
  share: 'M12 15V3m0 0L8 7m4-4l4 4M5 12v8h14v-8',
  block: 'M12 21a9 9 0 100-18 9 9 0 000 18zM5.6 5.6l12.800 12.800',
  calendar: 'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4',
  clock: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2',
};

export default function Icon({ name, size = 22, className = '' }: { name: keyof typeof PATHS; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={name === 'more' ? 2.8 : 1.8}
      strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
