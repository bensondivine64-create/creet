export type ListingKind = 'gig' | 'product' | 'request' | 'hiring';

interface ListingSeller {
  username: string;
  full_name: string;
  avatar?: string | null;
  verified: boolean;
}

interface ListingBase {
  id: number;
  title: string;
  description: string;
  category: string;
  price: number;
  currency: string;
  display_price?: number;
  display_currency?: string;
  images: string[];
  seller: ListingSeller;
  rating_avg: number;
  rating_count: number;
  comment_count?: number;
  created_at: string;
}

export interface Gig extends ListingBase {
  kind: 'gig';
  delivery_days: number;
}

export interface Product extends ListingBase {
  kind: 'product';
  condition: 'new' | 'used';
  stock: number;
  sold_at?: string | null;
}

export interface BuyerRequest extends ListingBase {
  kind: 'request';
  deadline?: string | null;
}

export interface HiringPost extends ListingBase {
  kind: 'hiring';
  deadline?: string | null;
}

export type Listing = Gig | Product | BuyerRequest | HiringPost;

export interface ListingsResponse {
  listings: Listing[];
  total: number;
  /** When a search finds nothing in this tab: matches found in other tabs. */
  elsewhere?: Partial<Record<ListingKind, number>>;
}

export interface CreateRequestPayload {
  title: string;
  description: string;
  category: string;
  price: number;
  currency?: string;
  deadline?: string;
  images?: string[];
}

export interface CreateHiringPayload {
  title: string;
  description: string;
  category: string;
  price: number;
  currency?: string;
  deadline?: string;
  images?: string[];
}

export interface CreateGigPayload {
  title: string;
  description: string;
  category: string;
  price: number;
  currency?: string;
  delivery_days: number;
  images?: string[];
}

export interface CreateProductPayload {
  title: string;
  description: string;
  category: string;
  price: number;
  currency?: string;
  condition: 'new' | 'used';
  stock: number;
  images?: string[];
}
