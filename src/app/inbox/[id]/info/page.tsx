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
import { getMuted, setMuted } from '@/lib/mute';
import { optimizeImg } from '@/lib/img';
import { parseTime } from '@/lib/time';
import Icon from '@/components/Icons';
import Avatar from '@/components/Avatar';
import VerifiedBadge from '@/components/VerifiedBadge';
import ReportModal from '@/components/ReportModal';
import ProfilePosts from '@/components/ProfilePosts';
import ListingCover from '@/components/ListingCover';

interface Participant { username: string; full_name: string; avatar?: string | null; is_online?: boolean; last_active?: string | null }

function status(p: Participant | null) {
  if (!p) return ' ';
  if (p.is_online) return 'online';
  if (!p.last_active) return 'last seen recently';
  const d = parseTime(p.last_active);
  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  return d.toDateString() === new Date().toDateString()
    ? `last seen at ${time}`
    : `last seen ${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`;
}

const action = 'flex flex-1 flex-col items-center gap-1.5 rounded-xl bg-[#141417] py-3 text-[12px] font-medium text-fg transition active:scale-95 active:bg-[#1d1d22]';

export default function ChatProfilePage() {
  const { user } = useRequireAnyAuth();
  const id = useParams().id as string;
  const router = useRouter();
  const { showToast } = useToast();
  const confirmDialog = useConfirm();
  const [messages, setMessages] = useCachedState<ChatMsg[]>(`chat.${id}`, []);
  const [other, setOther] = useCachedState<Participant | null>(`chatwith.${id}`, null);
  const [profile, setProfile] = useCachedState<PublicProfile | null>(`u.profile.${other?.username || id}`, null);
  const [tab, setTab] = useState<'work' | 'posts' | 'media' | 'links'>('media');
  const [blocked, setBlocked] = useState(false);
  const [muted, setMutedState] = useState(false);
  const [menu, setMenu] = useState(false);
  const [report, setReport] = useState(false);

  useEffect(() => {
    if (!user) return;
    setMutedState(getMuted(user.username).includes(Number(id)));
    getChat<{ messages: ChatMsg[]; participant: Participant | null }>(`/chat/${id}`)
      .then((r) => { setMessages(r.messages); setOther(r.participant); })
      .catch(() => {});
  }, [user, id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (other?.username) getPublicProfile(other.username).then(setProfile).catch(() => {});
  }, [other?.username]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (profile?.id) getBlockStatus(profile.id).then((r) => setBlocked(r.i_blocked_them)).catch(() => {});
  }, [profile?.id]);

  function toggleMute() {
    if (!user) return;
    setMuted(user.username, Number(id), !muted);
    setMutedState(!muted);
    showToast(muted ? 'Chat unmuted' : 'Chat muted', 'success');
  }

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
  const empty = (text: string) => <p className="py-14 text-center text-sm text-muted">{text}</p>;
  const row = 'block w-full px-4 py-3 text-left';

  return (
    <main className="min-h-screen bg-black pb-16">
      <header className="safe-top flex items-center justify-between px-2 py-2">
        <button type="button" onClick={() => router.back()} aria-label="Back" className="flex h-10 w-10 items-center justify-center text-fg"><Icon name="back" size={26} /></button>
        <div className="relative">
          <button type="button" onClick={() => setMenu((v) => !v)} aria-label="More" className="flex h-10 w-10 items-center justify-center text-fg"><Icon name="more" /></button>
          {menu && (
            <>
              <button type="button" aria-label="Close menu" className="fixed inset-0 z-20 cursor-default" onClick={() => setMenu(false)} />
              <div className="absolute right-0 top-11 z-30 w-44 overflow-hidden rounded-xl border border-line bg-[#141417] shadow-xl">
                <button type="button" onClick={() => { setMenu(false); setReport(true); }} className="block w-full px-4 py-3 text-left text-sm text-fg">Report user</button>
              </div>
            </>
          )}
        </div>
      </header>

      <div className="mx-auto max-w-2xl px-4">
        <div className="flex flex-col items-center text-center">
          {other ? <Avatar avatar={other.avatar} name={other.full_name} size={104} viewable /> : <div className="h-24 w-24 animate-pulse rounded-full bg-neutral-800" />}
          <h1 className="mt-3 flex items-center gap-1.5 text-[22px] font-semibold text-fg">
            {other?.full_name}
            {profile?.verified_badge && <VerifiedBadge size={18} />}
          </h1>
          <p className={`text-[13px] ${other?.is_online ? 'text-green-400' : 'text-muted'}`}>{status(other)}</p>
        </div>

        <div className="mt-5 flex gap-2">
          <button type="button" onClick={() => router.back()} className={action}><Icon name="message" />Message</button>
          <button type="button" onClick={toggleMute} className={action}><Icon name={muted ? 'bellOff' : 'bell'} />{muted ? 'Unmute' : 'Mute'}</button>
          <button type="button" onClick={share} className={action}><Icon name="share" />Share</button>
          <button type="button" onClick={toggleBlock} className={`${action} !text-red-400`}><Icon name="block" />{blocked ? 'Unblock' : 'Block'}</button>
        </div>

        {other && (
          <div className="mt-3 divide-y divide-line overflow-hidden rounded-xl bg-[#141417]">
            {profile?.short_bio && (
              <div className={row}>
                <p className="text-[15px] leading-snug text-fg">{profile.short_bio}</p>
                <p className="mt-0.5 text-xs text-muted">Bio</p>
              </div>
            )}
            <button type="button" className={row} onClick={() => navigator.clipboard.writeText(`@${other.username}`).then(() => showToast('Username copied', 'success')).catch(() => {})}>
              <span className="block text-[15px] text-fg">@{other.username}</span>
              <span className="mt-0.5 block text-xs text-muted">Username</span>
            </button>
            {profile?.location && (
              <div className={row}>
                <p className="text-[15px] text-fg">{profile.location}</p>
                <p className="mt-0.5 text-xs text-muted">Location</p>
              </div>
            )}
            <Link href={`/u/${other.username}`} className="flex items-center justify-between px-4 py-3.5 text-[15px] text-fg">
              View full profile
              <Icon name="next" size={18} className="text-muted" />
            </Link>
          </div>
        )}

        <div className="mt-5 flex border-b border-line">
          {([['media', 'Media'], ['links', 'Links'], ['posts', 'Posts'], ['work', work]] as const).map(([k, label]) => (
            <button key={k} type="button" onClick={() => setTab(k)} className={`-mb-px flex-1 border-b-2 py-3 text-sm font-semibold ${tab === k ? 'border-fg text-fg' : 'border-transparent text-muted'}`}>{label}</button>
          ))}
        </div>

        <div className="mt-3">
          {tab === 'media' && (photos.length === 0 ? empty('No photos shared yet') : (
            <div className="grid grid-cols-3 gap-0.5">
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
          {tab === 'posts' && other && <ProfilePosts username={other.username} />}
          {tab === 'work' && (!profile ? empty('Loading...') : profile.listings.length === 0 ? empty('Nothing posted yet') : (
            <div className="grid grid-cols-2 gap-3">
              {profile.listings.map((item) => (
                <Link key={item.id} href={`/listing/${item.id}`} className="overflow-hidden rounded-xl bg-[#141417]">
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
        </div>
      </div>

      {report && profile && <ReportModal targetType="user" targetId={profile.id} onClose={() => setReport(false)} />}
    </main>
  );
}
