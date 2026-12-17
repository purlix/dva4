'use client';

import { ChevronLeft, ChevronRight, Play, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import type { FileDto } from '@/lib/types';
import { mediaUrl } from '@/lib/client/format';

interface MediaGridProps {
  files: FileDto[];
  /** Компактный режим для ответов в треде */
  compact?: boolean;
}

function isMedia(f: FileDto): boolean {
  return (f.kind === 'image' || f.kind === 'video' || f.kind === 'sticker') && !!(f.thumb || f.path);
}

function tileSrc(f: FileDto): string {
  if (f.kind === 'video') return mediaUrl(f.thumb || f.path);
  return mediaUrl(f.thumb || f.path);
}

function fullSrc(f: FileDto): string {
  return mediaUrl(f.path || f.thumb);
}

export function MediaGrid({ files, compact = false }: MediaGridProps) {
  const media = files.filter(isMedia);
  const [lightbox, setLightbox] = useState<number | null>(null);

  const close = useCallback(() => setLightbox(null), []);
  const step = useCallback(
    (dir: number) => {
      setLightbox((cur) => {
        if (cur === null || media.length < 2) return cur;
        return (cur + dir + media.length) % media.length;
      });
    },
    [media.length],
  );

  useEffect(() => {
    if (lightbox === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [lightbox, close, step]);

  if (media.length === 0) return null;

  const visible = media.slice(0, 4);
  const extra = media.length - visible.length;
  const current = lightbox !== null ? media[lightbox] : null;

  const tile = (f: FileDto, i: number, className = '') => (
    <button
      key={`${f.path}-${i}`}
      type="button"
      onClick={() => setLightbox(i)}
      className={`group relative block overflow-hidden bg-panel text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent ${className}`}
      aria-label={f.kind === 'video' ? 'Открыть видео' : 'Открыть изображение'}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={tileSrc(f)}
        alt={f.displayname || f.name || ''}
        loading="lazy"
        draggable={false}
        className={`h-full w-full transition duration-300 group-hover:brightness-110 ${
          f.kind === 'sticker' ? 'object-contain p-3' : 'object-cover'
        }`}
      />
      {f.kind === 'video' && (
        <>
          <span className="pointer-events-none absolute inset-0 bg-black/15 transition group-hover:bg-black/5" />
          <span className="pointer-events-none absolute left-1/2 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/65 text-white backdrop-blur-sm">
            <Play size={20} fill="currentColor" className="ml-0.5" />
          </span>
          {f.duration && (
            <span className="pointer-events-none absolute bottom-1.5 right-1.5 rounded bg-black/75 px-1.5 py-0.5 text-[11px] font-semibold text-white">
              {f.duration}
            </span>
          )}
        </>
      )}
      {i === 3 && extra > 0 && (
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/55 text-2xl font-bold text-white">
          +{extra}
        </span>
      )}
    </button>
  );

  let grid: React.ReactNode;
  const radius = compact ? 'rounded-xl' : 'rounded-2xl';
  const maxSingle = compact ? 'max-h-[300px]' : 'max-h-[460px]';

  if (visible.length === 1) {
    const f = visible[0];
    grid = (
      <div className={`overflow-hidden border border-line/70 ${radius}`}>
        <button
          type="button"
          onClick={() => setLightbox(0)}
          className="group relative block w-full overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent"
          aria-label={f.kind === 'video' ? 'Открыть видео' : 'Открыть изображение'}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={tileSrc(f)}
            alt={f.displayname || f.name || ''}
            loading="lazy"
            draggable={false}
            className={`block w-full transition duration-300 group-hover:brightness-110 ${
              f.kind === 'sticker' ? `object-contain p-6 ${compact ? 'max-h-[200px]' : 'max-h-[260px]'} mx-auto` : `object-cover ${maxSingle}`
            }`}
          />
          {f.kind === 'video' && (
            <>
              <span className="pointer-events-none absolute inset-0 bg-black/10 transition group-hover:bg-black/0" />
              <span className="pointer-events-none absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/65 text-white backdrop-blur-sm">
                <Play size={24} fill="currentColor" className="ml-0.5" />
              </span>
              {f.duration && (
                <span className="pointer-events-none absolute bottom-2 right-2 rounded bg-black/75 px-1.5 py-0.5 text-xs font-semibold text-white">
                  {f.duration}
                </span>
              )}
            </>
          )}
        </button>
      </div>
    );
  } else if (visible.length === 2) {
    grid = (
      <div className={`grid aspect-[16/9] max-h-[420px] w-full grid-cols-2 gap-1 overflow-hidden border border-line/70 ${radius}`}>
        {visible.map((f, i) => tile(f, i))}
      </div>
    );
  } else if (visible.length === 3) {
    grid = (
      <div className={`grid aspect-[16/10] max-h-[420px] w-full grid-cols-2 grid-rows-2 gap-1 overflow-hidden border border-line/70 ${radius}`}>
        {tile(visible[0], 0, 'row-span-2')}
        {tile(visible[1], 1)}
        {tile(visible[2], 2)}
      </div>
    );
  } else {
    grid = (
      <div className={`grid aspect-[16/10] max-h-[440px] w-full grid-cols-2 grid-rows-2 gap-1 overflow-hidden border border-line/70 ${radius}`}>
        {visible.map((f, i) => tile(f, i))}
      </div>
    );
  }

  return (
    <div className="mt-3">
      {grid}

      {current && (
        <div
          className="fade-in fixed inset-0 z-[110] flex flex-col bg-black/90 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          onClick={close}
        >
          <div className="flex items-center justify-between px-3 py-3 sm:px-5">
            <div className="min-w-0 truncate text-sm text-white/80">
              {current.displayname || current.name}
              {current.size ? <span className="text-white/50"> · {Math.max(1, Math.round(current.size))} КБ</span> : null}
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                close();
              }}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
              aria-label="Закрыть"
            >
              <X size={22} />
            </button>
          </div>

          <div className="relative flex flex-1 items-center justify-center px-2 pb-8 sm:px-14">
            {media.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  step(-1);
                }}
                className="absolute left-2 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/25 sm:left-4"
                aria-label="Предыдущее"
              >
                <ChevronLeft size={24} />
              </button>
            )}

            {current.kind === 'video' ? (
              <video
                key={current.path}
                src={fullSrc(current)}
                poster={mediaUrl(current.thumb)}
                controls
                autoPlay
                playsInline
                onClick={(e) => e.stopPropagation()}
                className="max-h-[82dvh] max-w-full rounded-lg bg-black shadow-2xl"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={fullSrc(current)}
                alt={current.displayname || current.name || ''}
                onClick={(e) => e.stopPropagation()}
                className={`max-h-[82dvh] max-w-full rounded-lg object-contain shadow-2xl ${current.kind === 'sticker' ? 'bg-white/5 p-6' : ''}`}
              />
            )}

            {media.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  step(1);
                }}
                className="absolute right-2 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/25 sm:right-4"
                aria-label="Следующее"
              >
                <ChevronRight size={24} />
              </button>
            )}
          </div>
          {media.length > 1 && lightbox !== null && (
            <div className="pb-4 text-center text-xs font-medium text-white/60">
              {(lightbox + 1).toLocaleString('ru-RU')} / {media.length.toLocaleString('ru-RU')}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
