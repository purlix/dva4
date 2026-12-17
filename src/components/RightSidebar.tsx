'use client';

import { Search } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { BoardAvatar } from '@/components/Avatar';
import { useSettings } from '@/lib/client/settings';
import type { BoardDto, BoardsResponse } from '@/lib/types';

const CURATED = ['b', 'a', 'vg', 'gd', 'ai', 'soc', 'news', 'mu', 'sci', 'hw', 'mov', 'fi'];

const FALLBACK_NAMES: Record<string, string> = {
  b: 'Бред',
  a: 'Аниме',
  vg: 'Video Games General',
  gd: 'Рисование',
  ai: 'Искусственный интеллект',
  soc: 'Общение',
  news: 'Новости',
  mu: 'Музыка',
  sci: 'Наука',
  hw: 'Железо',
  mov: 'Кино',
  fi: 'Финансы',
};

let boardsCache: BoardDto[] | null = null;

export function RightSidebar() {
  const router = useRouter();
  const { settings } = useSettings();
  const [boards, setBoards] = useState<BoardDto[]>(boardsCache || []);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (boardsCache) return;
    let cancelled = false;
    fetch('/api/boards', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: BoardsResponse | null) => {
        if (!cancelled && data && Array.isArray(data.boards)) {
          boardsCache = data.boards;
          setBoards(data.boards);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const popular = useMemo(() => {
    const byId = new Map(boards.map((b) => [b.id, b]));
    return CURATED.map((id) => byId.get(id))
      .filter((b): b is BoardDto => !!b && b.inFeed && (!settings.sfw || !b.nsfw))
      .slice(0, 9);
  }, [boards, settings.sfw]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    router.push(q ? `/?q=${encodeURIComponent(q)}` : '/');
  };

  return (
    <aside className="sticky top-0 hidden h-dvh w-[350px] shrink-0 flex-col gap-4 overflow-y-auto px-5 py-3 no-scrollbar xl:flex">
      <form onSubmit={submit} role="search" className="relative">
        <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-dim" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Поиск по ленте"
          aria-label="Поиск по ленте"
          className="w-full rounded-full border border-transparent bg-panel py-2.5 pl-11 pr-4 text-[15px] text-ink outline-none transition placeholder:text-dim focus:border-accent focus:bg-bg"
        />
      </form>

      <section className="rounded-2xl border border-line bg-panel/60 p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-[19px] font-extrabold tracking-tight text-ink">Популярные доски</h2>
          <Link href="/boards" className="text-[13px] font-medium text-accent hover:underline">
            Все
          </Link>
        </div>
        <ul className="mt-2">
          {(popular.length > 0 ? popular : CURATED.slice(0, 7).map((id) => ({ id, name: FALLBACK_NAMES[id] || id }))).map(
            (b) => (
              <li key={b.id}>
                <Link
                  href={`/${b.id}`}
                  className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-2 transition hover:bg-white/5"
                >
                  <BoardAvatar board={b.id} size={32} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-bold leading-tight text-ink">{b.name}</span>
                    <span className="block truncate text-[12px] leading-tight text-dim">/{b.id}/</span>
                  </span>
                </Link>
              </li>
            ),
          )}
        </ul>
      </section>

      <footer className="flex flex-wrap gap-x-3 gap-y-1 px-1 pb-4 text-[12px] text-dim">
        <Link href="/boards" className="hover:text-ink hover:underline">
          Все доски
        </Link>
        <Link href="/bookmarks" className="hover:text-ink hover:underline">
          Закладки
        </Link>
        <Link href="/settings" className="hover:text-ink hover:underline">
          Настройки
        </Link>
        <a
          href="https://2ch.org"
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="hover:text-ink hover:underline"
        >
          2ch.org
        </a>
        <span className="w-full pt-1 text-dim/80">dva4 — неофициальный клиент. Данные принадлежат Двачу.</span>
      </footer>
    </aside>
  );
}
