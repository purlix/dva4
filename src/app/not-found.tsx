import { Inbox } from 'lucide-react';
import Link from 'next/link';
import { PageHeader } from '@/components/PageHeader';

export default function NotFound() {
  return (
    <div>
      <PageHeader title="Страница не найдена" />
      <div className="flex flex-col items-center px-6 py-20 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-panel text-dim">
          <Inbox size={30} />
        </div>
        <h1 className="mt-4 text-[24px] font-extrabold tracking-tight text-ink">404 — здесь пусто</h1>
        <p className="mt-1.5 max-w-sm text-[14.5px] leading-relaxed text-dim">
          Такой страницы нет. Возможно, тред утонул, доска переехала или в ссылке опечатка.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <Link
            href="/"
            className="rounded-full bg-ink px-5 py-2.5 text-[14px] font-bold text-black transition hover:bg-white/90"
          >
            На главную
          </Link>
          <Link
            href="/boards"
            className="rounded-full border border-line px-5 py-2.5 text-[14px] font-bold text-ink transition hover:bg-white/10"
          >
            Все доски
          </Link>
        </div>
      </div>
    </div>
  );
}
