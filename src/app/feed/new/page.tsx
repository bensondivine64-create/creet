'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createPost, uploadPostImage, uploadPostVideo, uploadPostFile } from '@/lib/network';
import { useRequireAnyAuth } from '@/contexts/useRequireAnyAuth';
import { useToast } from '@/contexts/ToastContext';
import Avatar from '@/components/Avatar';
import ImagePreviewSheet from '@/components/ImagePreviewSheet';
import VideoEditSheet, { applyVideoEdit, VideoEdit } from '@/components/VideoEditSheet';

const DRAFT_KEY = 'creet_feed_draft';

export default function NewPostPage() {
  const { user, loading } = useRequireAnyAuth();
  const { showToast } = useToast();
  const router = useRouter();

  const [draft, setDraft] = useState(() => {
    try {
      return typeof window !== 'undefined' ? localStorage.getItem(DRAFT_KEY) || '' : '';
    } catch {
      return '';
    }
  });
  const [posting, setPosting] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState('');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState('');
  const [videoEdit, setVideoEdit] = useState<VideoEdit | null>(null);
  const [editingVideo, setEditingVideo] = useState(false);
  const [docFile, setDocFile] = useState<File | null>(null);
  const [reviewFile, setReviewFile] = useState<File | null>(null);
  const photoRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLInputElement>(null);
  const docRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      if (draft) localStorage.setItem(DRAFT_KEY, draft);
      else localStorage.removeItem(DRAFT_KEY);
    } catch {
      // storage unavailable
    }
  }, [draft]);

  function handleMedia(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.type.startsWith('video/')) {
      if (file.size > 30 * 1024 * 1024) { showToast('Video must be under 30MB', 'error'); return; }
      setImageFile(null);
      setImagePreview('');
      setVideoFile(file);
      setVideoPreview(URL.createObjectURL(file));
      setVideoEdit(null);
      setEditingVideo(true);
      return;
    }
    if (!file.type.startsWith('image/')) { showToast('Please choose a photo or video', 'error'); return; }
    if (file.size > 8 * 1024 * 1024) { showToast('Image must be under 8MB', 'error'); return; }
    setVideoFile(null);
    setVideoPreview('');
    setReviewFile(file);
  }

  function handleDoc(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) { showToast('File must be under 15MB', 'error'); return; }
    setDocFile(file);
  }

  async function handlePost() {
    if (!draft.trim()) return;
    setPosting(true);
    try {
      const imageUrl = imageFile ? await uploadPostImage(imageFile) : undefined;
      const videoUrl = videoFile ? applyVideoEdit(await uploadPostVideo(videoFile), videoEdit) : undefined;
      const fileMeta = docFile ? await uploadPostFile(docFile) : undefined;
      await createPost(draft.trim(), imageUrl, videoUrl, fileMeta);
      setDraft('');
      try { localStorage.removeItem(DRAFT_KEY); } catch {}
      router.replace('/feed');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not post', 'error');
      setPosting(false);
    }
  }

  if (loading || !user) return <main className="min-h-screen bg-black" />;

  const option = 'ripple w-full flex items-center gap-3 px-5 py-3.5 border-t border-line text-sm text-fg';

  return (
    <main className="min-h-screen bg-black pb-10">
      <div className="flex items-center justify-between px-5 pt-5 pb-3 safe-top border-b border-line">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => router.push('/feed')} aria-label="Back" className="text-fg text-xl leading-none">←</button>
          <span className="font-display text-lg font-bold text-fg">Create post</span>
        </div>
        <button
          type="button"
          onClick={handlePost}
          disabled={posting || !draft.trim()}
          className="ripple btn-elevated bg-blue disabled:opacity-40 text-black text-xs font-semibold rounded-full px-5 py-2"
        >
          {posting ? 'Posting...' : 'Post'}
        </button>
      </div>

      <div className="flex items-center gap-3 px-5 pt-4">
        <Avatar avatar={user.avatar} name={user.full_name} size={40} />
        <span className="text-sm font-semibold text-fg">{user.full_name}</span>
      </div>

      <textarea
        autoFocus
        value={draft}
        onChange={(e) => setDraft(e.target.value.slice(0, 2000))}
        placeholder="Share an update, a project, or what you're looking for..."
        rows={6}
        className="w-full bg-transparent px-5 py-4 text-base text-fg placeholder:text-fg/40 resize-none focus:outline-none"
      />

      {imagePreview && (
        <div className="relative mx-5 mb-4 rounded-xl overflow-hidden">
          <button type="button" onClick={() => imageFile && setReviewFile(imageFile)} aria-label="Edit photo" className="block w-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imagePreview} alt="" className="w-full max-h-80 object-cover" />
          </button>
          <button type="button" onClick={() => { setImageFile(null); setImagePreview(''); }} aria-label="Remove photo" className="absolute top-2 right-2 h-7 w-7 rounded-full bg-black/70 text-white">✕</button>
        </div>
      )}

      {videoPreview && (
        <div className="relative mx-5 mb-4 rounded-xl overflow-hidden">
          <video src={videoPreview} controls playsInline className="w-full max-h-80 bg-black" />
          <button type="button" onClick={() => setEditingVideo(true)} className="absolute top-2 left-2 rounded-full bg-black/70 px-3 py-1.5 text-xs text-white">Edit{videoEdit && (videoEdit.start > 0 || videoEdit.end !== null) ? ' · trimmed' : ''}{videoEdit?.mute ? ' · muted' : ''}</button>
          <button type="button" onClick={() => { setVideoFile(null); setVideoPreview(''); }} aria-label="Remove video" className="absolute top-2 right-2 h-7 w-7 rounded-full bg-black/70 text-white">✕</button>
        </div>
      )}

      {docFile && (
        <div className="mx-5 mb-4 flex items-center gap-2 rounded-xl border border-line bg-mist px-3 py-2">
          <span className="text-xs text-fg truncate flex-1">{docFile.name}</span>
          <button type="button" onClick={() => setDocFile(null)} aria-label="Remove file" className="text-muted text-xs px-1">✕</button>
        </div>
      )}

      <input ref={photoRef} type="file" accept="image/*" onChange={handleMedia} className="hidden" />
      <input ref={videoRef} type="file" accept="video/mp4,video/webm,video/quicktime" onChange={handleMedia} className="hidden" />
      <input ref={docRef} type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip" onChange={handleDoc} className="hidden" />

      <button type="button" onClick={() => photoRef.current?.click()} className={option}>🖼️ Photo</button>
      <button type="button" onClick={() => videoRef.current?.click()} className={option}>🎥 Video</button>
      <button type="button" onClick={() => docRef.current?.click()} className={option}>📎 File</button>

      {editingVideo && videoPreview && (
        <VideoEditSheet
          src={videoPreview}
          initial={videoEdit}
          onCancel={() => setEditingVideo(false)}
          onConfirm={(edit) => { setVideoEdit(edit); setEditingVideo(false); }}
        />
      )}

      {reviewFile && (
        <ImagePreviewSheet
          file={reviewFile}
          confirmLabel="Use photo"
          onCancel={() => setReviewFile(null)}
          onConfirm={(f) => {
            setImageFile(f);
            setImagePreview(URL.createObjectURL(f));
            setReviewFile(null);
          }}
        />
      )}
    </main>
  );
}
