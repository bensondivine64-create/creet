import { publicData } from '@/lib/seo';

export type PublicIndex = {
  people: { username: string; full_name: string; role: string; location?: string | null }[];
  listings: { id: number; created_at?: string | null }[];
};

export const publicIndex = async (): Promise<PublicIndex> =>
  (await publicData<PublicIndex>('/public/index')) || { people: [], listings: [] };
