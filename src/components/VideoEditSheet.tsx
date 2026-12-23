'use client';

import { useRef, useState } from 'react';

export type VideoEdit = { start: number; end: number | null; mute: boolean };

// Cloudinary applies the edit from the link; the .mp4 + aac settings keep sound playable.
export function applyVideoEdit(url: string, edit: VideoEdit | null) {
  if (!url.includes('/video/upload/')) return url;
  const parts: string[] = [];
  if (edit && edit.start > 0) parts.push(`so_${edit.start}`);
  if (edit && edit.end !== null) parts.push(`eo_${edit.end}`);
  parts.push('vc_h264', edit?.mute ? 'ac_none' : 'ac_aac');
  return url
    .replace('/video/upload/', `/video/upload/${parts.join(',')}/`)
    .replace(/\.(mov|webm|mp4)$/i, '.mp4');
}

interface Props {
  src: string;
  initial: VideoEdit | null;
  onCancel: () => void;
  onConfirm: (edit: VideoEdit) => void;
}

export default function VideoEditSheet({ src, initial, onCancel, onConfirm }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const [duration, setDuration] = useState(0);
  const [start, setStart] = useState(initial?.start ?? 0);
  const [end, setEnd] = useState<number | null>(initial?.end ?? null);
  const [mute, setMute] = useState(initial?.mute ?? false);
  const stop = end ?? duration;

  function seek(time: number) {
    if (ref.current) ref.current.currentTime = time;
  }

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col">
      <div className="flex items-center justify-between px-5 py-3">
        <button type="button" onClick={onCancel} className="text-sm text-muted">Cancel</button>
        <span className="font-display font-bold text-fg">Edit video</span>
        <button
          type="button"
          onClick={() => onConfirm({ start, end, mute })}
          className="bg-blue text-black text-xs font-semibold rounded-full px-4 py-2"
        >
          Done
        </button>
      </div>

      <div className="flex-1 min-h-0 flex items-center justify-center">
        <video
          ref={ref}
          src={src}
          controls
          playsInline
          muted={mute}
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d)) setDuration(Math.floor(d * 10) / 10);
          }}
          onTimeUpdate={(e) => {
            const v = e.currentTarget;
            if (end !== null && v.currentTime > end) { v.pause(); v.currentTime = start; }
          }}
          className="max-h-full w-full"
        />
      </div>

      <div className="px-5 pt-4 pb-8 space-y-4">
        {duration > 1 && (
          <>
            <label className="block text-xs text-muted">
              Start: {start.toFixed(1)}s
              <input
                type="range" min={0} max={duration} step={0.1} value={start}
                onChange={(e) => { const t = Math.min(Number(e.target.value), stop - 1); setStart(Math.max(t, 0)); seek(t); }}
                className="w-full accent-white"
              />
            </label>
            <label className="block text-xs text-muted">
              End: {stop.toFixed(1)}s
              <input
                type="range" min={0} max={duration} step={0.1} value={stop}
                onChange={(e) => { const t = Math.max(Number(e.target.value), start + 1); setEnd(t >= duration ? null : t); seek(t); }}
                className="w-full accent-white"
              />
            </label>
          </>
        )}
        <button type="button" onClick={() => setMute((m) => !m)} className="w-full rounded-full border border-line bg-mist py-3 text-sm font-semibold text-fg">
          {mute ? '🔇 Sound off' : '🔊 Sound on'}
        </button>
      </div>
    </div>
  );
}
