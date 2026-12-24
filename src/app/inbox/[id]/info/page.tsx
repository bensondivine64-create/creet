'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCachedState } from '@/lib/pageCache';
import { useRequireAnyAuth } from '@/contexts/useRequireAnyAuth';
import { useToast } from '@/contexts/ToastContext';
import { useConfirm } from '@/contexts/ConfirmContext';
import { ChatMsg, getChat } from '@/lib/chat';
import { getPublicProfile, PublicProfile } from '@/lib/profile';
import { getBlockStatus, blockUser, unblockUser } from '@/lib/blocks';
import { optimizeImg } from '@/lib/img';
import Avatar from '@/components/Avatar';
import VerifiedBadge from '@/components/VerifiedBadge';
import ProfilePosts from '@/components/ProfilePosts';
import ListingCover from '@/components/ListingCover';

interface Participant { username: string; full_name: string; avatar?: string | null; is_online?: boolean; verified?: boolean }

const action = 'flex flex-1 flex-col items-center gap-1 rounded-2xl border border-line bg-mist py-3 text-xs font-semibold text-fg active:scale-95';

export default function ChatProfilePage() {
  const { user } = useRequireAnyAuth();
  const id = useParams().id as string;
  const router = useRouter();
  const { showToast } = useToast();
  const confirmDialog = useConfirm();
  const [messages, setMessages] = useCachedState<ChatMsg[]>(`chat.${id}`, []);
  const [other, setOther] = useCachedState<Participant | null>(`chatwith.${id}`, null);
  const [profile, setProfile] = useCachedState<PublicProfile | null>(`u.profile.${other?.username || id}`, null);
  const [tab, setTab] = useState<'work' | 'posts' | 'media' | 'links'>('work');
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    if (!user) return;
    getChat<{ messages: ChatMsg[]; participant: Participant | null }>(`/chat/${id}`)
      .then((r) => { setMessages(r.messages); setOther(r.participant); })
      .catch(() => {});
  }, [user, id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!other?.username) return;
    getPublicProfile(other.username).then(setProfile).catch(() => {});
  }, [other?.username]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (profile?.id) getBlockStatus(profile.id).then((r) => setBlocked(r.i_blocked_them)).catch(() => {});
  }, [profile?.id]);

  async function share() {
    if (!other) return;
    const url = `${window.location.origin}/u/${other.username}`;
    try {
      if (navigator.share) await navigator.share({ title: other.full_name, url });
      else { await navigator.clipboard.writeText(url); showToast('Link copied', 'success'); }
    } catch {
      // share menu closed
    }
  }

  async function toggleBlock() {
    if (!profile) return;
    if (!blocked && !(await confirmDialog({ title: `Block ${profile.full_name}?`, description: 'You will not be able to message each other.', confirmLabel: 'Block', danger: true }))) return;
    try {
      if (blocked) await unblockUser(profile.id);
      else await blockUser(profile.id);
      setBlocked(!blocked);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update', 'error');
    }
  }

  const photos = messages.filter((m) => m.image_url).reverse();
  const links = messages.flatMap((m) => m.content.match(/https?:\/\/[^\s]+/g) || []).reverse();
  const work = profile?.role === 'vendor' ? 'Products' : profile?.role === 'buyer' ? 'Requests' : 'Gigs';
  const empty = (text: string) => <p className="py-10 text-center text-sm text-muted">{text}</p>;

  return (
    <main className="min-h-screen bg-black pb-16">
      <button type="button" onClick={() => router.back()} aria-label="Back" className="safe-top px-4 py-3 text-xl text-fg">←</button>
      <div className="mx-auto max-w-2xl px-4">
        <div className="flex flex-col items-center text-center">
          {other ? <Avatar avatar={other.avatar} name={other.full_name} size={112} viewable /> : <div className="h-28 w-28 animate-pulse rounded-full bg-neutral-800" />}
          <h1 className="mt-3 flex items-center gap-1.5 font-display text-2xl font-bold text-fg">
            {other?.full_name}
            {profile?.verified_badge && <VerifiedBadge size={18} />}
          </h1>
          <p className={`text-sm ${other?.is_online ? 'text-green-400' : 'text-muted'}`}>{other?.is_online ? 'Active now' : 'Offline'}</p>
        </div>

        <div className="mt-4 flex gap-2">
          <button type="button" onClick={() => router.back()} className={action}><span className="text-lg">💬</span>Message</button>
          {other && <Link href={`/u/${other.username}`} className={action}><span className="text-lg">👤</span>Profile</Link>}
          <button type="button" onClick={share} className={action}><span className="text-lg">🔗</span>Share</button>
          <button type="button" onClick={toggleBlock} className={`${action} !text-red-400`}><span className="text-lg">🚫</span>{blocked ? 'Unblock' : 'Block'}</button>
        </div>

        {other && (
          <div className="mt-4 rounded-2xl border border-line bg-mist px-4">
            {profile?.short_bio && (
              <div className="border-b border-line py-3">
                <p className="text-[15px] text-fg">{profile.short_bio}</p>
                <p className="text-xs text-muted">Bio</p>
              </div>
            )}
            <button type="button" onClick={() => navigator.clipboard.writeText(`@${other.username}`).then(() => showToast('Copied', 'success')).catch(() => {})} className="block w-full py-3 text-left">
              <span className="block text-[15px] text-fg">@{other.username}</span>
              <span className="block text-xs text-muted">Username</span>
            </button>
            {profile?.location && (
              <div className="border-t border-line py-3">
                <p className="text-[15px] text-fg">{profile.location}</p>
                <p className="text-xs text-muted">Location</p>
              </div>
            )}
          </div>
        )}

        <div className="mt-4 flex rounded-full border border-line bg-mist p-1">
          {([['work', work], ['posts', 'Posts'], ['media', 'Media'], ['links', 'Links']] as const).map(([key, label]) => (
            <button key={key} type="button" onClick={() => setTab(key)} className={`flex-1 rounded-full py-2 text-sm font-semibold ${tab === key ? 'bg-blue text-black' : 'text-muted'}`}>{label}</button>
          ))}
        </div>

        <div className="mt-4">
          {tab === 'work' && (!profile ? empty('Loading...') : profile.listings.length === 0 ? empty('Nothing posted yet') : (
            <div className="grid grid-cols-2 gap-3">
              {profile.listings.map((item) => (
                <Link key={item.id} href={`/listing/${item.id}`} className="overflow-hidden rounded-2xl border border-line bg-mist">
                  <div className="relative aspect-video">
                    {item.images && item.images.length > 0
                      ? <img src={optimizeImg(item.images[0], 400)} alt="" className="h-full w-full object-cover" loading="lazy" />
                      : <ListingCover id={item.id} label={item.title} />}
                  </div>
                  <p className="p-2.5 text-xs font-semibold text-fg line-clamp-2">{item.title}</p>
                </Link>
              ))}
            </div>
          ))}
          {tab === 'posts' && other && <ProfilePosts username={other.username} />}
          {tab === 'media' && (photos.length === 0 ? empty('No photos shared yet') : (
            <div className="grid grid-cols-3 gap-1">
              {photos.map((m) => (
                <a key={m.id} href={m.image_url as string} target="_blank" rel="noreferrer" className="aspect-square overflow-hidden">
                  <img src={optimizeImg(m.image_url as string, 300)} alt="Shared photo" className="h-full w-full object-cover" loading="lazy" />
                </a>
              ))}
            </div>
          ))}
          {tab === 'links' && (links.length === 0 ? empty('No links shared yet') : links.map((url, i) => (
            <a key={i} href={url} target="_blank" rel="noreferrer" className="block truncate border-b border-line py-3 text-sm text-fg underline">{url}</a>
          )))}
        </div>
      </div>
    </main>
  );
}
