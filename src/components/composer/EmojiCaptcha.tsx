'use client';

import { AlertCircle, CheckCircle2, Loader2, RotateCw, ShieldCheck } from 'lucide-react';
import type { CaptchaState } from '@/lib/client/useCaptcha';

interface EmojiCaptchaProps {
  state: CaptchaState;
  busy: boolean;
  onReload: () => void;
  onClick: (index: number) => void;
  /** Тёмная подложка (в модалке) */
  compact?: boolean;
}

function pngSrc(b64: string): string {
  return b64.startsWith('data:') ? b64 : `data:image/png;base64,${b64}`;
}

/** Эмодзи-капча Двача: картинка с зашифрованными значками и клавиатура из 8 иконок */
export function EmojiCaptcha({ state, busy, onReload, onClick, compact = false }: EmojiCaptchaProps) {
  return (
    <div className={`rounded-2xl border border-line bg-panel/50 ${compact ? 'p-3' : 'p-3 sm:p-4'}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[13px] font-semibold text-ink">
          <ShieldCheck size={15} className="text-accent" />
          Проверка на робота
        </div>
        {state.status !== 'loading' ? (
          <button
            type="button"
            onClick={onReload}
            disabled={busy}
            className="flex items-center gap-1 rounded-full px-2 py-1 text-[12px] font-medium text-dim transition hover:bg-white/10 hover:text-ink disabled:opacity-50"
          >
            <RotateCw size={13} className={busy ? 'animate-spin' : ''} />
            Обновить
          </button>
        ) : null}
      </div>

      {state.status === 'loading' ? (
        <div className="flex items-center gap-2 py-3 text-[13px] text-dim">
          <Loader2 size={16} className="animate-spin text-accent" />
          Загружаем капчу…
        </div>
      ) : null}

      {state.status === 'notrequired' ? (
        <p className="mt-2 flex items-center gap-2 text-[13px] text-dim">
          <ShieldCheck size={15} className="text-success" />
          На этой доске капча не требуется — можно отправлять.
        </p>
      ) : null}

      {state.status === 'error' ? (
        <div className="mt-2">
          <div className="flex items-start gap-2 text-[13px] leading-snug text-[#ff8a92]">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>{state.message}</span>
          </div>
          <button
            type="button"
            onClick={onReload}
            className="mt-2 rounded-full bg-white/10 px-3.5 py-1.5 text-[12px] font-semibold text-ink transition hover:bg-white/15"
          >
            Попробовать снова
          </button>
        </div>
      ) : null}

      {state.status === 'solved' ? (
        <div className="mt-2.5 flex items-center justify-between gap-3 rounded-xl border border-success/30 bg-success/10 px-3 py-2.5">
          <span className="flex items-center gap-2 text-[14px] font-semibold text-success">
            <CheckCircle2 size={18} />
            Капча пройдена
          </span>
          <button
            type="button"
            onClick={onReload}
            className="rounded-full px-2 py-1 text-[12px] font-medium text-dim transition hover:bg-white/10 hover:text-ink"
          >
            Заново
          </button>
        </div>
      ) : null}

      {state.status === 'ready' ? (
        <>
          <p className="mt-1.5 text-[12.5px] leading-snug text-dim">
            Нажимайте на значки внизу, которые видите на картинке. Порядок не важен — не все значки видны сразу.
          </p>

          <div className="mt-2.5 overflow-hidden rounded-xl border border-line bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={pngSrc(state.image)}
              alt="Картинка с зашифрованными значками"
              className="block h-auto w-full select-none"
              draggable={false}
            />
          </div>

          <div className="mt-2.5 grid grid-cols-8 gap-1.5 sm:gap-2">
            {state.keyboard.map((icon, index) => (
              <button
                key={index}
                type="button"
                disabled={busy}
                onClick={() => onClick(index)}
                aria-label={`Значок ${index + 1}`}
                className="flex aspect-square items-center justify-center rounded-lg bg-white p-1.5 transition hover:scale-[1.05] hover:bg-white/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-95 disabled:cursor-wait disabled:opacity-50"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={pngSrc(icon)}
                  alt=""
                  className="h-full w-full select-none object-contain"
                  draggable={false}
                />
              </button>
            ))}
          </div>

          {state.selected.length > 0 ? (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <span className="text-[12px] text-dim">Выбрано:</span>
              {state.selected.map((icon, index) => (
                <span
                  key={index}
                  className="flex h-7 w-7 items-center justify-center rounded-md bg-white p-1"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={pngSrc(icon)} alt="" className="h-full w-full object-contain" draggable={false} />
                </span>
              ))}
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
