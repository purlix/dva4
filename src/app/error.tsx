'use client';

import { AlertCircle, RefreshCw } from 'lucide-react';
import Link from 'next/link';

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="flex min-h-[70dvh] flex-col items-center justify-center px-6 py-16 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-danger/10 text-danger">
        <AlertCircle size={30} />
      </div>
      <h1 className="mt-4 text-[22px] font-extrabold tracking-tight text-ink">Что-то пошло не так</h1>
      <p className="mt-1.5 max-w-sm text-[14.5px] leading-relaxed text-dim">
        Мы не смогли показать эту страницу. Попробуйте обновить — иногда Двачу просто нужно немного времени.
      </p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={reset}
          className="flex items-center gap-1.5 rounded-full bg-ink px-5 py-2.5 text-[14px] font-bold text-black transition hover:bg-white/90"
        >
          <RefreshCw size={16} />
          Попробовать снова
        </button>
        <Link
          href="/"
          className="rounded-full border border-line px-5 py-2.5 text-[14px] font-bold text-ink transition hover:bg-white/10"
        >
          На главную
        </Link>
      </div>
    </div>
  );
}
