'use client';

import { AlertCircle, ArrowUp, Inbox, Loader2 } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { ThreadCard } from '@/components/feed/ThreadCard';
import { plural } from '@/lib/client/format';
import { useFeed } from '@/lib/client/useFeed';
import type { SortKey } from '@/lib/types';

interface FeedListProps {
  sort: SortKey;
  sfw: boolean;
  boards?: string[];
  q?: string;
  limit?: number;
  /** Увеличьте значение, чтобы вручную обновить ленту */
  refreshSignal?: number;
  emptyTitle?: string;
  emptyText?: string;
  emptyAction?: ReactNode;
}

/** Скелетон ленты на время загрузки */
export function FeedSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex animate-pulse gap-3 border-b border-line px-4 py-4">
          <div className="h-10 w-10 shrink-0 rounded-full bg-panel" />
          <div className="min-w-0 flex-1 space-y-2.5">
            <div className="flex items-center gap-2">
              <div className="h-3.5 w-24 rounded-full bg-panel" />
              <div className="h-3.5 w-14 rounded-full bg-panel/70" />
              <div className="h-3.5 w-10 rounded-full bg-panel/70" />
            </div>
            <div className="h-4 w-[92%] rounded-full bg-panel" />
            <div className="h-4 w-[78%] rounded-full bg-panel" />
            {i % 2 === 0 ? <div className="h-4 w-[55%] rounded-full bg-panel" /> : null}
            {i % 2 === 0 ? (
              <div className="mt-1 h-44 w-full rounded-2xl border border-line bg-panel/70" />
            ) : (
              <div className="mt-2 h-16 w-full rounded-2xl border border-line bg-panel/40" />
            )}
            <div className="flex max-w-[400px] justify-between pt-1">
              <div className="h-3.5 w-10 rounded-full bg-panel" />
              <div className="h-3.5 w-10 rounded-full bg-panel" />
              <div className="h-3.5 w-6 rounded-full bg-panel" />
              <div className="h-3.5 w-6 rounded-full bg-panel" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/** Лента тредов с подгрузкой, обновлением и обработкой состояний */
export function FeedList({
  sort,
  sfw,
  boards,
  q = '',
  limit = 24,
  refreshSignal = 0,
  emptyTitle = 'Здесь пока пусто',
  emptyText = 'Попробуйте заглянуть чуть позже или обновить ленту.',
  emptyAction,
}: FeedListProps) {
  const feed = useFeed({ sort, sfw, boards, q, limit });
  const { refresh } = feed;

  useEffect(() => {
    if (refreshSignal > 0) void refresh();
  }, [refreshSignal, refresh]);

  return (
    <div aria-busy={feed.loading || feed.refreshing}>
      {feed.refreshing ? (
        <div className="h-0.5 w-full overflow-hidden bg-accent/15" aria-hidden="true">
          <div className="h-full w-1/3 animate-pulse rounded-full bg-accent" />
        </div>
      ) : null}

      {feed.newCount > 0 ? (
        <div className="flex justify-center border-b border-line bg-bg/60 py-2.5">
          <button
            type="button"
            onClick={feed.applyNew}
            className="flex items-center gap-1.5 rounded-full bg-accent px-4 py-1.5 text-[13px] font-bold text-white shadow-[0_8px_20px_-8px_rgba(29,155,240,0.9)] transition hover:bg-accent-hover active:scale-[0.98]"
          >
            <ArrowUp size={15} />
            {feed.newCount} {plural(feed.newCount, 'новый тред', 'новых треда', 'новых тредов')}
          </button>
        </div>
      ) : null}

      {feed.loading ? <FeedSkeleton count={5} /> : null}

      {!feed.loading && feed.error ? (
        <div className="flex flex-col items-center px-6 py-14 text-center" role="alert">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-danger/10 text-danger">
            <AlertCircle size={28} />
          </div>
          <h3 className="mt-3.5 text-[18px] font-extrabold text-ink">Лента не загрузилась</h3>
          <p className="mt-1 max-w-sm text-[14px] leading-relaxed text-dim">{feed.error}</p>
          <button
            type="button"
            onClick={feed.retry}
            className="mt-4 rounded-full bg-ink px-5 py-2.5 text-[14px] font-bold text-black transition hover:bg-white/90"
          >
            Попробовать снова
          </button>
        </div>
      ) : null}

      {!feed.loading && !feed.error && feed.items.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-14 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-panel text-dim">
            <Inbox size={28} />
          </div>
          <h3 className="mt-3.5 text-[18px] font-extrabold text-ink">{emptyTitle}</h3>
          <p className="mt-1 max-w-sm text-[14px] leading-relaxed text-dim">{emptyText}</p>
          {emptyAction ? <div className="mt-4">{emptyAction}</div> : null}
        </div>
      ) : null}

      {!feed.loading && !feed.error
        ? feed.items.map((thread) => <ThreadCard key={`${thread.board}-${thread.num}`} thread={thread} />)
        : null}

      {!feed.loading && !feed.error && feed.items.length > 0 ? (
        <div className="px-4 py-5 text-center">
          {feed.hasMore ? (
            <button
              type="button"
              onClick={feed.loadMore}
              disabled={feed.loadingMore}
              className="inline-flex items-center justify-center gap-2 rounded-full border border-line px-5 py-2.5 text-[14px] font-bold text-ink transition hover:bg-white/10 disabled:opacity-60"
            >
              {feed.loadingMore ? <Loader2 size={16} className="animate-spin" /> : null}
              {feed.loadingMore ? 'Загружаем…' : 'Показать ещё'}
            </button>
          ) : (
            <p className="text-[13px] text-dim">
              Вы дошли до конца ленты{feed.total > 0 ? ` · всего ${feed.total.toLocaleString('ru-RU')}` : ''}
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}
