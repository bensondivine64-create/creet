import TileArt from '@/components/TileArt';

const THEMES = [
  'linear-gradient(135deg,#7a2e1e,#a8431f)',
  'linear-gradient(135deg,#7a1a3a,#a8225a)',
  'linear-gradient(135deg,#3d5c1a,#6a8c2e)',
  'linear-gradient(135deg,#3d1e57,#5c2a5c)',
  'linear-gradient(135deg,#1a3a5c,#2e4a7a)',
  'linear-gradient(135deg,#0f3d3d,#2d5c4a)',
  'linear-gradient(135deg,#5c3a1a,#8c5a2e)',
];

/** Fills its parent (which must be `relative`) when a listing has no photo. */
export default function ListingCover({ id, label, small }: { id: number | string; label: string; small?: boolean }) {
  const n = String(id).split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ backgroundImage: THEMES[n % THEMES.length] }}>
      {small ? (
        <span className="absolute inset-0 flex items-center justify-center text-lg font-bold text-white">
          {label.trim().charAt(0).toUpperCase()}
        </span>
      ) : (
        <TileArt label={label} />
      )}
    </div>
  );
}
