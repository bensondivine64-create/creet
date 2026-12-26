import { ListingKind } from '@/types/listing';

const NAMES: Partial<Record<ListingKind, string>> = { gig: 'Freelancers', product: 'Products', request: 'Requests' };

/** Shown when a search finds nothing here but does find something in another tab. */
export default function ElsewhereHint({
  found,
  onPick,
}: {
  found?: Partial<Record<ListingKind, number>>;
  onPick: (kind: ListingKind) => void;
}) {
  const entries = Object.entries(found || {}) as [ListingKind, number][];
  if (entries.length === 0) return null;
  return (
    <div className="flex flex-wrap justify-center gap-2 pt-1">
      {entries.map(([kind, count]) => (
        <button
          key={kind}
          type="button"
          onClick={() => onPick(kind)}
          className="rounded-full bg-blue px-4 py-2 text-sm font-medium text-black active:scale-[0.97] transition-transform"
        >
          {count} found in {NAMES[kind]}
        </button>
      ))}
    </div>
  );
}
