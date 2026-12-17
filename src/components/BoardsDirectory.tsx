'use client';

import { Search, ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { BoardAvatar } from '@/components/Avatar';
import { Logo } from '@/components/Logo';
import { PageHeader } from '@/components/PageHeader';
import { Switch } from '@/components/Switch';
import { useSettings } from '@/lib/client/settings';
import { plural } from '@/lib/client/format';
import type { BoardDto } from '@/lib/types';

const CATEGORY_ORDER = [
  'Тематика',
  'Игры',
  'Японская культура',
  'Творчество',
  'Техника и софт',
  'Политика',
  'Разное',
  'Пользовательские',
  'Взрослым',
];

function categoryRank(cat: string): number {
  const i = CATEGORY_ORDER.indexOf(cat);
  return i === -1 ? CATEGORY_ORDER.length : i;
}

export function BoardsDirectory({ boards }: { boards: BoardDto[] }) {
  const { settings, setSfw } = useSettings();
  const [query, setQuery] = useState('');

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return boards.filter((b) => {
      if (!b.inFeed) return false;
      if (settings.sfw && b.nsfw) return false;
      if (!q) return true;
      return (
        b.id.includes(q) ||
        b.name.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q) ||
        b.infoOuter.toLowerCase().includes(q)
      );
    });
  }, [boards, query, settings.sfw]);

  const hiddenNsfw = useMemo(() => boards.filter((b) => b.inFeed && b.nsfw).length, [boards]);

  const groups = useMemo(() => {
    const map = new Map<string, BoardDto[]>();
    for (const b of visible) {
      const cat = b.category || 'Другое';
      const list = map.get(cat);
      if (list) list.push(b);
      else map.set(cat, [b]);
    }
    return Array.from(map.entries()).sort(([a], [b]) => categoryRank(a) - categoryRank(b));
  }, [visible]);

  const totalLabel = `${visible.length} ${plural(visible.length, 'доска', 'доски', 'досок')}`;

  return (
    <div>
      <PageHeader
        title="Доски"
        subtitle={totalLabel}
        mobileLogo={<Logo markOnly markSize={30} />}
        right={
          <Link
            href="/settings"
            aria-label="Настройки"
            title="Настройки"
            className="flex h-9 w-9 items-center justify-center rounded-full text-dim transition hover:bg-white/10 hover:text-ink"
          >
            <SlidersHorizontal size={18} />
          </Link>
        }
      />

      <div className="border-b border-line px-4 py-3">
        <div className="relative">
          <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-dim" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Найти доску по названию или тематике"
            aria-label="Поиск досок"
            className="w-full rounded-full border border-transparent bg-panel py-2.5 pl-10 pr-10 text-[14.5px] text-ink outline-none transition placeholder:text-dim focus:border-accent focus:bg-bg"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Очистить поиск"
              className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-dim transition hover:bg-white/10 hover:text-ink"
            >
              <X size={15} />
            </button>
          ) : null}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 border-b border-line bg-panel/30 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2 text-[13px] text-dim">
          <ShieldCheck size={16} className={settings.sfw ? 'text-success' : 'text-gold'} />
          <span className="truncate">
            {settings.sfw
              ? hiddenNsfw > 0
                ? `Только SFW · скрыто ${hiddenNsfw} ${plural(hiddenNsfw, 'доска', 'доски', 'досок')} 18+`
                : 'Только SFW'
              : 'Показаны все доски, включая 18+'}
          </span>
        </div>
        <label className="flex shrink-0 cursor-pointer items-center gap-2 text-[12.5px] font-medium text-dim">
          <span>Только SFW</span>
          <Switch checked={settings.sfw} onChange={setSfw} label="Скрывать доски 18+" />
        </label>
      </div>

      {groups.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-14 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-panel text-dim">
            <Search size={26} />
          </div>
          <h2 className="mt-3.5 text-[18px] font-extrabold text-ink">Ничего не нашлось</h2>
          <p className="mt-1 max-w-sm text-[14px] leading-relaxed text-dim">
            Попробуйте другое название — например, «аниме», «игры» или «новости».
          </p>
          <button
            type="button"
            onClick={() => setQuery('')}
            className="mt-4 rounded-full border border-line px-4 py-2 text-[14px] font-bold text-ink transition hover:bg-white/10"
          >
            Сбросить поиск
          </button>
        </div>
      ) : (
        groups.map(([category, list]) => (
          <section key={category} className="border-b border-line px-4 py-4">
            <div className="mb-2.5 flex items-center gap-2">
              <h2 className="text-[17px] font-extrabold tracking-tight text-ink">{category}</h2>
              <span className="rounded-full bg-panel px-2 py-0.5 text-[11px] font-semibold text-dim">{list.length}</span>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {list.map((b) => (
                <Link
                  key={b.id}
                  href={`/${b.id}`}
                  className="group flex items-start gap-2.5 rounded-2xl border border-line bg-panel/40 p-3 transition hover:border-accent/50 hover:bg-panel"
                >
                  <BoardAvatar board={b.id} size={40} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="shrink-0 text-[14.5px] font-extrabold text-ink">/{b.id}/</span>
                      <span className="truncate text-[13px] text-dim">{b.name}</span>
                      {b.nsfw ? (
                        <span className="ml-auto shrink-0 rounded border border-danger/40 bg-danger/10 px-1 py-0.5 text-[9px] font-bold uppercase leading-none text-[#ff6b75]">
                          18+
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[12.5px] leading-snug text-dim">
                      {b.infoOuter || 'Треды и обсуждения'}
                    </p>
                    {!b.enablePosting ? (
                      <span className="mt-1 inline-block text-[10.5px] font-medium text-gold">только чтение</span>
                    ) : null}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
