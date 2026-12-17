'use client';

import { AlertCircle, ArrowLeft, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { AnonAvatar, BoardAvatar } from '@/components/Avatar';
import { FeedList } from '@/components/feed/FeedList';
import { useComposer } from '@/lib/client/composer';
import type { BoardDto, SortKey } from '@/lib/types';

const TABS: Array<{ key: SortKey; label: string }> = [
  { key: 'hot', label: 'Актуальное' },
  { key: 'new', label: 'Новое' },
  { key: 'discussed', label: 'Обсуждаемое' },
];

/** Страница конкретной доски: шапка, описание, вкладки сортировки и лента тредов */
export function BoardView({ board }: { board: BoardDto }) {
  const { openComposer } = useComposer();
  const [sort, setSort] = useState<SortKey>('hot');
  const [refreshSignal, setRefreshSignal] = useState(0);
  const canPost = board.enablePosting !== false;

  return (
    <div>
      <header className="sticky top-0 z-30 border-b border-line bg-bg/85 backdrop-blur-md">
        <div className="flex h-[53px] items-center gap-2.5 px-3">
          <Link
            href="/boards"
            aria-label="К списку досок"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink transition hover:bg-white/10"
          >
            <ArrowLeft size={20} />
          </Link>
          <BoardAvatar board={board.id} size={34} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <h1 className="truncate text-[17px] font-extrabold leading-tight tracking-tight text-ink">
                {board.name}
              </h1>
              {board.nsfw ? (
                <span className="shrink-0 rounded border border-danger/40 bg-danger/10 px-1.5 py-0.5 text-[10px] font-bold uppercase leading-none tracking-wide text-[#ff6b75]">
                  18+
                </span>
              ) : null}
            </div>
            <p className="truncate text-[12px] leading-tight text-dim">
              /{board.id}/ · {board.category || 'Другое'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setRefreshSignal((v) => v + 1)}
            aria-label="Обновить ленту доски"
            title="Обновить"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-dim transition hover:bg-white/10 hover:text-ink"
          >
            <RefreshCw size={18} />
          </button>
        </div>

        <div className="flex border-t border-line">
          {TABS.map((tab) => {
            const active = tab.key === sort;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSort(tab.key)}
                aria-current={active ? 'page' : undefined}
                className={`relative flex-1 py-3.5 text-[14.5px] transition hover:bg-white/5 ${
                  active ? 'font-extrabold text-ink' : 'font-medium text-dim'
                }`}
              >
                {tab.label}
                {active ? (
                  <span className="absolute inset-x-0 bottom-0 mx-auto h-1 w-14 rounded-full bg-accent" />
                ) : null}
              </button>
            );
          })}
        </div>
      </header>

      {board.infoOuter ? (
        <div className="border-b border-line px-4 py-3 text-[14px] leading-snug text-dim">{board.infoOuter}</div>
      ) : null}

      {board.nsfw ? (
        <div className="flex items-start gap-2 border-b border-line bg-danger/5 px-4 py-2.5 text-[13px] leading-snug text-[#ff8a92]">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          Доска для взрослых (18+). Контент предназначен только для совершеннолетних.
        </div>
      ) : null}

      <div className="flex items-center gap-3 border-b border-line px-4 py-3">
        <AnonAvatar num={2} size={40} />
        {canPost ? (
          <>
            <button
              type="button"
              onClick={() => openComposer(board.id)}
              className="min-w-0 flex-1 truncate text-left text-[15.5px] text-dim transition hover:text-ink"
            >
              Создать тред на /{board.id}/…
            </button>
            <button
              type="button"
              onClick={() => openComposer(board.id)}
              className="shrink-0 rounded-full bg-ink px-4 py-1.5 text-[13px] font-bold text-black transition hover:bg-white/90 active:scale-[0.98]"
            >
              Создать
            </button>
          </>
        ) : (
          <p className="min-w-0 flex-1 text-[14px] text-dim">
            На этой доске постинг отключён — доступно только чтение.
          </p>
        )}
      </div>

      <FeedList
        sort={sort}
        sfw={true}
        boards={[board.id]}
        limit={30}
        refreshSignal={refreshSignal}
        emptyTitle={`На /${board.id}/ пока нет тредов`}
        emptyText={
          canPost
            ? 'Загляните чуть позже или создайте первый тред — вдруг именно вас здесь ждут.'
            : 'Загляните чуть позже — треды могли уйти в архив.'
        }
        emptyAction={
          canPost ? (
            <button
              type="button"
              onClick={() => openComposer(board.id)}
              className="rounded-full bg-accent px-4 py-2 text-[14px] font-bold text-white transition hover:bg-accent-hover"
            >
              Создать тред
            </button>
          ) : undefined
        }
      />
    </div>
  );
}
