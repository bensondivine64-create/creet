'use client';

import FollowCounts from '@/components/FollowCounts';
import ProfileSkeleton from '@/components/ProfileSkeleton';
import { parseTime } from '@/lib/time';
import ListingCover from '@/components/ListingCover';
import { postJson } from '@/lib/chat';
import { hasCache, useCachedState } from '@/lib/pageCache';
import { optimizeImg } from '@/lib/img';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { getPublicProfile, PublicProfile } from '@/lib/profile';
import VerifiedBadge from '@/components/VerifiedBadge';
import RecruiterBadge from '@/components/RecruiterBadge';
import EmptyState from '@/components/EmptyState';
import Avatar from '@/components/Avatar';
import ViewableImage from '@/components/ViewableImage';
import ReportModal from '@/components/ReportModal';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { getConnectionStatus, sendConnectionRequest, acceptConnection, declineConnection, ConnectionStatus } from '@/lib/connections';
import { getBlockStatus, blockUser, unblockUser } from '@/lib/blocks';
import FollowButton from '@/components/FollowButton';
import ProfilePosts from '@/components/ProfilePosts';

function buildHeadline(role: string, categories: string[], location?: string | null) {
  const parts = [role.charAt(0).toUpperCase() + role.slice(1)];
  if (categories.length > 0) parts.push(categories[0]);
  if (location) parts.push(location);
  return parts.join(' · ');
}

function formatJoined(iso?: string | null) {
  if (!iso) return null;
  const date = parseTime(iso);
  return `Joined ${date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`;
}

function CalendarIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <rect x="3.5" y="5" width="17" height="16" rx="2" />
      <path strokeLinecap="round" d="M8 3v4M16 3v4M3.5 10h17" />
    </svg>
  );
}

function MoreMenu({
  onReport,
  onBlock,
  isBlocked,
  blockLoading,
}: {
  onReport: () => void;
  onBlock: () => void;
  isBlocked: boolean;
  blockLoading: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label="More options"
        className="h-8 w-8 rounded-full bg-mist border border-line flex items-center justify-center text-muted hover:text-fg active:scale-95 transition-transform"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
          <circle cx="5" cy="12" r="1.8" />
          <circle cx="12" cy="12" r="1.8" />
          <circle cx="19" cy="12" r="1.8" />
        </svg>
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-20" onClick={() => setOpen(false)} />
          <div className="modal-in absolute right-0 top-10 z-30 w-44 bg-mist border border-line rounded-xl overflow-hidden shadow-lg shadow-black/50">
            <button
              onClick={() => { setOpen(false); onReport(); }}
              className="w-full text-left px-4 py-3 text-sm text-fg active:bg-black/50"
            >
              Report user
            </button>
            <button
              onClick={() => { setOpen(false); onBlock(); }}
              disabled={blockLoading}
              className="w-full text-left px-4 py-3 text-sm text-red-400 active:bg-black/50 border-t border-line disabled:opacity-50"
            >
              {blockLoading ? 'Working...' : isBlocked ? 'Unblock user' : 'Block user'}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default function PublicProfilePage() {
  const params = useParams();
  const router = useRouter();
  const username = params.username as string;

  const [profile, setProfile] = useCachedState<PublicProfile | null>(`u.profile.${username}`, null);
  const [loading, setLoading] = useState(() => !hasCache(`u.profile.${username}`));
  const [error, setError] = useState('');
  const [showReport, setShowReport] = useState(false);
  useEffect(() => { if (profile) setLoading(false); }, [profile]); // saved copy is enough
  const { user: viewer } = useAuth();
  const { showToast } = useToast();
  const [connStatus, setConnStatus] = useCachedState<ConnectionStatus>(`u.connStatus.${username}`, 'none');
  const [connId, setConnId] = useCachedState<number | undefined>(`u.connId.${username}`, undefined);
  const [connLoading, setConnLoading] = useState(false);

  const [iBlockedThem, setIBlockedThem] = useCachedState(`u.iBlockedThem.${username}`, false);
  const [theyBlockedMe, setTheyBlockedMe] = useCachedState(`u.theyBlockedMe.${username}`, false);
  const [blockLoading, setBlockLoading] = useState(false);

  useEffect(() => {
    setError('');
    setLoading(!hasCache(`u.profile.${username}`));
    getPublicProfile(username)
      .then(setProfile)
      .catch((err) => { if (!hasCache(`u.profile.${username}`)) setError(err instanceof Error ? err.message : 'Could not load profile'); })
      .finally(() => setLoading(false));
  }, [username]);

  useEffect(() => {
    if (!profile || !viewer || viewer.username === profile.username) return;
    getConnectionStatus(profile.id).then((res) => {
      setConnStatus(res.status);
      setConnId(res.connection_id);
    }).catch(() => {});
    getBlockStatus(profile.id).then((res) => {
      setIBlockedThem(res.i_blocked_them);
      setTheyBlockedMe(res.they_blocked_me);
    }).catch(() => {});
  }, [profile, viewer]);

  const [chatOpening, setChatOpening] = useState(false);
  const [tab, setTab] = useCachedState<'main' | 'posts'>(`u.tab.${username}`, 'main');

  async function openChat() {
    if (!profile) return;
    if (!viewer) {
      router.push('/login');
      return;
    }
    setChatOpening(true);
    try {
      const res = (await postJson('/chat/start', { username: profile.username })) as { conversation_id: number };
      router.push(`/inbox/${res.conversation_id}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not open chat', 'error');
      setChatOpening(false);
    }
  }

  async function handleConnect() {
    if (!profile) return;
    setConnLoading(true);
    try {
      await sendConnectionRequest(profile.id);
      setConnStatus('pending_sent');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not send the request', 'error');
    } finally {
      setConnLoading(false);
    }
  }

  async function handleAccept() {
    if (!connId) return;
    setConnLoading(true);
    try {
      await acceptConnection(connId);
      setConnStatus('connected');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not accept the request', 'error');
    } finally {
      setConnLoading(false);
    }
  }

  async function handleDecline() {
    if (!connId) return;
    setConnLoading(true);
    try {
      await declineConnection(connId);
      setConnStatus('none');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not decline the request', 'error');
    } finally {
      setConnLoading(false);
    }
  }

  async function handleToggleBlock() {
    if (!profile) return;
    setBlockLoading(true);
    try {
      if (iBlockedThem) {
        await unblockUser(profile.id);
        setIBlockedThem(false);
        showToast('User unblocked', 'success');
      } else {
        await blockUser(profile.id);
        setIBlockedThem(true);
        showToast('User blocked', 'success');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update block status', 'error');
    } finally {
      setBlockLoading(false);
    }
  }

  if (loading) {
    return <ProfileSkeleton username={username} />;
  }

  if (error || !profile) {
    return (
      <main className="min-h-screen bg-black">
        <EmptyState icon="search" title="Profile not found" subtitle="This user may not exist." ctaLabel="Back to browse" ctaHref="/browse" />
      </main>
    );
  }

  const headline = buildHeadline(profile.role, profile.categories, profile.location);
  const joined = formatJoined(profile.created_at);
  const isOwnProfile = viewer && viewer.username === profile.username;

  return (
    <main className="min-h-screen bg-black pb-16 animate-fade-in-up">
      <div className="flex items-center justify-between px-5 py-4 border-b border-line relative z-10 bg-black safe-top">
        <button type="button" onClick={() => (window.history.length > 1 ? router.back() : router.push('/browse'))} className="text-sm text-muted hover:text-fg transition-colors">← Back</button>
        <span className="font-display text-lg font-bold tracking-tight text-fg">CREET</span>
        {viewer && !isOwnProfile ? (
          <MoreMenu
            onReport={() => setShowReport(true)}
            onBlock={handleToggleBlock}
            isBlocked={iBlockedThem}
            blockLoading={blockLoading}
          />
        ) : (
          <span className="w-10" />
        )}
      </div>

      <div className="relative">
        <div className="h-36 bg-mist relative overflow-hidden">
          {profile.cover_photo && (
            <ViewableImage src={profile.cover_photo} alt="Cover photo" className="block h-full w-full" imgClassName="h-full w-full object-cover" width={1200} />
          )}
        </div>

        <div className="max-w-2xl mx-auto px-5">
          <div className="relative -mt-11">
            <div className="rounded-full ring-4 ring-black inline-block">
              <Avatar avatar={profile.avatar} name={profile.full_name} size={88} viewable />
            </div>
          </div>

          <div className="mt-3">
            <div className="flex items-center gap-1.5">
              <h1 className="font-display text-xl font-bold text-fg truncate">{profile.full_name}</h1>
              {profile.verified_badge && <VerifiedBadge size={16} />}
              {profile.is_recruiter && <RecruiterBadge size={16} />}
            </div>
            <div className="text-sm text-muted">@{profile.username}</div>
            {viewer && profile.id ? <FollowCounts userId={profile.id} verified={!!profile.verified_badge} /> : null}
            <div className="text-sm text-fg/70 mt-1">{headline}</div>

            {profile.short_bio && (
              <p className="text-sm text-fg/80 mt-2.5 leading-relaxed">{profile.short_bio}</p>
            )}

            <div className="flex items-center gap-3 mt-3 text-sm text-muted">
              {joined && (
                <span className="flex items-center gap-1.5">
                  <CalendarIcon /> {joined}
                </span>
              )}
            </div>

            <div className="flex items-center justify-between mt-2">
              <div className="text-sm">
                <span className="font-semibold text-fg">{profile.connection_count}</span>{' '}
                <span className="text-muted">connection{profile.connection_count === 1 ? '' : 's'}</span>
              </div>

              <div className="flex items-center gap-2">
                {!isOwnProfile && !iBlockedThem && !theyBlockedMe && (
                  <button
                    type="button"
                    onClick={openChat}
                    disabled={chatOpening}
                    className="ripple text-sm font-semibold rounded-full border border-line text-fg px-5 py-2 active:scale-[0.96] transition-transform disabled:opacity-60"
                  >
                    {chatOpening ? 'Opening...' : 'Message'}
                  </button>
                )}
                {viewer && !isOwnProfile && profile.verified_badge && (
                  <FollowButton userId={profile.id} />
                )}
              </div>
            </div>
          </div>

          {viewer && !isOwnProfile && iBlockedThem && (
            <div className="mt-4 bg-mist border border-line rounded-lg py-3 text-center">
              <p className="text-sm text-muted mb-2">You&apos;ve blocked this user</p>
              <button
                onClick={handleToggleBlock}
                disabled={blockLoading}
                className="text-sm text-fg underline underline-offset-2"
              >
                {blockLoading ? 'Working...' : 'Unblock'}
              </button>
            </div>
          )}

          {viewer && !isOwnProfile && !iBlockedThem && !theyBlockedMe && (
            <div className="mt-5">
              {connStatus === 'none' && (
                <button
                  onClick={handleConnect}
                  disabled={connLoading}
                  className="w-full bg-blue disabled:opacity-50 text-black text-sm font-semibold rounded-full py-3"
                >
                  {connLoading ? 'Sending...' : 'Connect'}
                </button>
              )}
              {connStatus === 'pending_sent' && (
                <div className="w-full border border-line text-muted text-sm font-semibold rounded-full py-2.5 text-center">
                  Request sent
                </div>
              )}
              {connStatus === 'pending_received' && (
                <div className="flex gap-2">
                  <button
                    onClick={handleAccept}
                    disabled={connLoading}
                    className="flex-1 bg-blue disabled:opacity-50 text-black text-sm font-semibold rounded-full py-3"
                  >
                    Accept
                  </button>
                  <button
                    onClick={handleDecline}
                    disabled={connLoading}
                    className="flex-1 border border-line text-fg text-sm font-semibold rounded-full py-3"
                  >
                    Decline
                  </button>
                </div>
              )}
              {connStatus === 'connected' && (
                <div className="w-full border border-line text-fg text-sm font-semibold rounded-full py-2.5 text-center">
                  ✓ Connected
                </div>
              )}
            </div>
          )}

          {profile.categories.length > 0 && (
            <div className="mt-6 pt-6 border-t border-line">
              <h2 className="font-display text-base font-bold text-fg mb-3">Skills</h2>
              <div className="flex flex-wrap gap-2">
                {profile.categories.map((cat) => (
                  <span key={cat} className="px-3 py-1 rounded-md text-xs font-medium border border-line text-fg/70">
                    {cat}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6">
            <div className="flex border-b border-line mb-4">
              {(['main', 'posts'] as const).map((t) => (
                <button key={t} type="button" onClick={() => setTab(t)}
                  className={`flex-1 py-3 text-sm font-semibold border-b-2 -mb-px ${tab === t ? 'border-fg text-fg' : 'border-transparent text-muted'}`}>
                  {t === 'posts' ? 'Posts' : profile.role === 'vendor' ? 'Products' : profile.role === 'buyer' ? 'Requests' : 'Gigs'}
                </button>
              ))}
            </div>
            {tab === 'posts' && <ProfilePosts username={profile.username} />}
            <div className={tab === 'main' ? '' : 'hidden'}>

            {profile.listings.length === 0 && (
              <EmptyState icon="listing" title="Nothing posted yet" />
            )}

            {profile.listings.length > 0 && (
              <div className="grid grid-cols-2 gap-4">
                {profile.listings.map((item) => (
                  <Link
                    key={item.id}
                    href={`/listing/${item.id}`}
                    className="block ripple card-elevated bg-mist border border-line rounded-2xl overflow-hidden shadow-lg shadow-black/30 active:scale-[0.98] transition-transform"
                  >
                    <div className="relative aspect-video bg-line/20 overflow-hidden">
                      {item.images && item.images.length > 0 ? (
                        <img src={optimizeImg(item.images[0], 640)} alt={item.title} className="h-full w-full object-cover" loading="lazy" decoding="async" />
                      ) : (
                        <ListingCover id={item.id} label={item.title} />
                      )}
                    </div>
                    <div className="p-3">
                      <div className="text-sm font-semibold text-fg leading-snug line-clamp-2 mb-1.5">
                        {item.title}
                      </div>
                      <div className="text-xs text-muted">
                        {item.kind === 'request' ? 'Budget' : 'From'} <span className="text-sm font-bold text-fg">{item.currency} {item.price.toLocaleString()}</span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
            </div>
          </div>
        </div>
      </div>

      {showReport && (
        <ReportModal targetType="user" targetId={profile.id ?? 0} onClose={() => setShowReport(false)} />
      )}
    </main>
  );
}
