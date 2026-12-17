import { CloudOff } from 'lucide-react';
import Link from 'next/link';

interface LoadErrorProps {
  title: string;
  text: string;
  retryHref: string;
}

/** Дружелюбный экран ошибки загрузки с сервера */
export function LoadError({ title, text, retryHref }: LoadErrorProps) {
  return (
    <div className="flex min-h-[60dvh] flex-col items-center justify-center px-6 py-16 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-panel text-dim">
        <CloudOff size={30} />
      </div>
      <h2 className="mt-4 text-xl font-extrabold text-ink">{title}</h2>
      <p className="mt-1.5 max-w-sm text-[15px] leading-relaxed text-dim">{text}</p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        <Link
          href={retryHref}
          className="rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-black transition hover:bg-white/90"
        >
          Попробовать снова
        </Link>
        <Link
          href="/"
          className="rounded-full border border-line px-5 py-2.5 text-sm font-bold text-ink transition hover:bg-white/10"
        >
          На главную
        </Link>
      </div>
    </div>
  );
}
