import Link from 'next/link';
import { Listing } from '@/types/listing';
import { optimizeImg } from '@/lib/img';
import ListingCover from '@/components/ListingCover';
import VerifiedBadge from '@/components/VerifiedBadge';
import Avatar from '@/components/Avatar';

/** One search result, shown as a compact row. */
export default function ResultRow({ item }: { item: Listing }) {
  return (
    <Link
      href={`/listing/${item.id}`}
      className="flex gap-3 ripple card-elevated bg-mist border border-line rounded-2xl overflow-hidden active:scale-[0.98] transition-transform"
    >
      <div className="w-24 h-24 shrink-0 relative">
        {item.images && item.images.length > 0 ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={optimizeImg(item.images[0], 400)} alt={item.title} className="h-full w-full object-cover" loading="lazy" decoding="async" />
        ) : (
          <ListingCover id={item.id} label={item.title + ' ' + item.category} />
        )}
      </div>
      <div className="flex-1 min-w-0 py-2.5 pr-3 flex flex-col justify-between">
        <div>
          <div className="text-sm font-semibold text-fg leading-snug line-clamp-2">{item.title}</div>
          <div className="flex items-center gap-1 mt-1">
            <Avatar avatar={item.seller.avatar} name={item.seller.full_name} size={14} />
            <span className="text-[11px] text-muted truncate flex items-center gap-0.5">
              {item.seller.full_name}
              {item.seller.verified && <VerifiedBadge size={9} />}
            </span>
          </div>
        </div>
        <div className="text-right text-xs text-muted">
          {item.kind === 'request' ? 'Budget' : 'From'}{' '}
          <span className="text-sm font-bold text-fg">{item.currency} {item.price.toLocaleString()}</span>
        </div>
      </div>
    </Link>
  );
}
