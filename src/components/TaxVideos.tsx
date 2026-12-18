import { useEffect, useRef, useState } from 'react';
import { TAX_VIDEOS, TAX_VIDEO_MAP, type TaxVideo, type TaxVideoId } from '@/data/taxSavings';
import { Icon } from '@/components/ui/Icon';

export function mmss(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
}

/** Seek and play, loading the video first if nothing has been fetched yet (preload="none"). */
function seek(video: HTMLVideoElement | null, t: number) {
  if (!video) return;
  const go = () => {
    try {
      video.currentTime = t;
    } catch {
      /* not seekable yet */
    }
    const p = video.play();
    if (p && typeof p.catch === 'function') p.catch(() => undefined);
  };
  if (video.readyState >= 1) go();
  else {
    const onMeta = () => {
      video.removeEventListener('loadedmetadata', onMeta);
      go();
    };
    video.addEventListener('loadedmetadata', onMeta);
    video.load();
  }
}

/** The silent video plus its written steps; tapping a step jumps the video there. */
function Player({ video, autoPlay = false }: { video: TaxVideo; autoPlay?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [now, setNow] = useState(-1);
  useEffect(() => {
    if (autoPlay) seek(ref.current, 0);
  }, [autoPlay, video.id]);
  const current = video.steps.reduce((idx, [t], i) => (now + 0.25 >= t ? i : idx), -1);
  return (
    <>
      <video
        ref={ref}
        key={video.id}
        className="block aspect-[1160/912] w-full max-w-full bg-black"
        controls
        playsInline
        preload="none"
        poster={video.poster}
        src={video.file}
        aria-label={`${video.title}, silent screen recording`}
        onTimeUpdate={(e) => setNow(e.currentTarget.currentTime)}
      />
      <StepsList video={video} current={current} onPick={(t) => seek(ref.current, t)} />
    </>
  );
}

function StepsList({ video, current, onPick }: { video: TaxVideo; current: number; onPick: (t: number) => void }) {
  return (
    <div className="space-y-2.5 p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-[16px] font-semibold text-ink">{video.title}</h3>
        <span className="flex flex-wrap gap-1.5 text-[12px]">
          {video.selfEmployedOnly && <span className="rounded-full bg-clay-100 px-2 py-0.5 font-medium text-clay-700">Self-employed only</span>}
          <span className="rounded-full border border-stone-300 bg-stone-100 px-2 py-0.5 text-ink-muted">{mmss(video.duration)}, no sound</span>
        </span>
      </div>
      <p className="text-[13.5px] leading-5 text-ink-muted">
        <span className="font-semibold text-ink">For: </span>
        {video.who}. {video.note}
      </p>
      <ol className="space-y-0.5" aria-label={`Steps in ${video.title}`}>
        {video.steps.map(([t, text], i) => (
          <li key={t}>
            <button
              type="button"
              onClick={() => onPick(t)}
              className={`grid w-full grid-cols-[20px_38px_minmax(0,1fr)] items-baseline gap-2 rounded-md px-2 py-1.5 text-left text-[13.5px] leading-5 hover:bg-stone-100 hover:text-ink ${i === current ? 'bg-sage-50 text-ink' : 'text-ink-muted'}`}
            >
              <span className="text-[12.5px] font-bold text-sage-700">{i + 1}</span>
              <span className="text-[12.5px] tabular-nums text-ink-faint">{mmss(t)}</span>
              <span>{text}</span>
            </button>
          </li>
        ))}
      </ol>
      <p className="border-t border-stone-200 pt-2.5 text-[12.5px] leading-5 text-ink-faint">{video.deadline}</p>
    </div>
  );
}

/** The four how-to videos as cards, for the guide's "Watch how" section. */
export function TaxVideoGrid() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {TAX_VIDEOS.map((v) => (
        <article key={v.id} id={`video-${v.id}`} className="min-w-0 scroll-mt-24 overflow-hidden rounded-lg border border-stone-200 bg-stone-50">
          <Player video={v} />
        </article>
      ))}
    </div>
  );
}

/**
 * "Watch how" pill. In the guide it scrolls to the video card; elsewhere it opens the video
 * in a dialog.
 */
export function WatchButton({ id, label = 'Watch how', onOpen, className = '' }: { id: TaxVideoId; label?: string; onOpen?: (id: TaxVideoId) => void; className?: string }) {
  const v = TAX_VIDEO_MAP[id];
  const click = () => {
    if (onOpen) return onOpen(id);
    const card = document.getElementById(`video-${id}`);
    if (card) {
      card.scrollIntoView({ behavior: 'smooth', block: 'start' });
      seek(card.querySelector('video'), 0);
    }
  };
  return (
    <button
      type="button"
      onClick={click}
      className={`no-print inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-sage-300 bg-sage-50 py-0.5 pr-2.5 pl-1.5 text-[12.5px] font-semibold text-sage-800 hover:bg-sage-100 ${className}`}
    >
      <Icon name="circle-play" size={15} />
      <span>{label}</span>
      <span className="font-medium tabular-nums text-ink-faint">{mmss(v.duration)}</span>
    </button>
  );
}

/** A modal player for the calculator. */
export function TaxVideoDialog({ id, onClose }: { id: TaxVideoId | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (id && !d.open) {
      if (typeof d.showModal === 'function') d.showModal();
      else d.setAttribute('open', '');
    }
    if (!id && d.open) {
      d.querySelectorAll('video').forEach((v) => v.pause());
      if (typeof d.close === 'function') d.close();
      else d.removeAttribute('open');
    }
  }, [id]);
  const video = id ? TAX_VIDEO_MAP[id] : null;
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      aria-label={video ? video.title : 'How-to video'}
      className="m-auto max-h-[92vh] w-[min(920px,calc(100vw-2rem))] overflow-auto rounded-lg border border-stone-300 bg-stone-50 p-0 text-ink backdrop:bg-black/70"
    >
      {video && (
        <div className="grid md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <div className="min-w-0 bg-black">
            <video
              key={video.id}
              className="block aspect-[1160/912] w-full max-w-full"
              controls
              playsInline
              autoPlay
              preload="metadata"
              poster={video.poster}
              src={video.file}
              aria-label={`${video.title}, silent screen recording`}
            />
          </div>
          <div className="min-w-0">
            <div className="flex justify-end px-4 pt-3">
              <button type="button" onClick={onClose} className="rounded-full border border-stone-300 bg-stone-50 px-3 py-1 text-[13px] text-ink-muted hover:text-ink">
                Close
              </button>
            </div>
            <DialogSteps video={video} />
          </div>
        </div>
      )}
    </dialog>
  );
}

function DialogSteps({ video }: { video: TaxVideo }) {
  const pick = (t: number) => seek(document.querySelector<HTMLVideoElement>('dialog[open] video'), t);
  return <StepsList video={video} current={-1} onPick={pick} />;
}
