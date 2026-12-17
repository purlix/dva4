'use client';

import { Bookmark, Info, MessageCircle, Trash2, X } from 'lucide-react';
import Link from 'next/link';
import { BoardAvatar } from '@/components/Avatar';
import { FeedSkeleton } from '@/components/feed/FeedList';
import { Logo } from '@/components/Logo';
import { PageHeader } from '@/components/PageHeader';
import { useBookmarks } from '@/lib/client/bookmarks';
import { formatCount, plural, timeAgo } from '@/lib/client/format';
import { useToast } from '@/lib/client/toast';

function savedLabel(savedAt: number): string {
  const ago = timeAgo(savedAt / 1000);
  if (!ago) return 'сохранено';
  if (ago === 'только что') return 'сохранено только что';
  return `сохранено ${ago} назад`;
}

export function BookmarksView() {
  const { items, loaded, remove, clear } = useBookmarks();
  const { toast } = useToast();

  const clearAll = () => {
    if (items.length === 0) return;
    if (window.confirm('Удалить все закладки? Это действие нельзя отменить.')) {
      clear();
      toast('Все закладки удалены');
    }
  };

  return (
    <div>
      <PageHeader
        title="Закладки"
        subtitle={loaded ? `${items.length} ${plural(items.length, 'тред', 'треда', 'тредов')}` : 'Локальные закладки'}
        mobileLogo={<Logo markOnly markSize={30} />}
        right={
          items.length > 0 ? (
            <button
              type="button"
              onClick={clearAll}
              aria-label="Очистить закладки"
              title="Очистить все закладки"
              className="flex h-9 w-9 items-center justify-center rounded-full text-dim transition hover:bg-danger/10 hover:text-danger"
            >
              <Trash2 size={18} />
            </button>
          ) : null
        }
      />

      {!loaded ? <FeedSkeleton count={3} /> : null}

      {loaded && items.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-panel text-dim">
            <Bookmark size={27} />
          </div>
          <h2 className="mt-3.5 text-[18px] font-extrabold text-ink">Пока нет закладок</h2>
          <p className="mt-1 max-w-sm text-[14px] leading-relaxed text-dim">
            Нажимайте на иконку закладки в ленте или в треде — сохранённые треды появятся здесь.
          </p>
          <Link
            href="/"
            className="mt-4 rounded-full bg-accent px-4 py-2 text-[14px] font-bold text-white transition hover:bg-accent-hover"
          >
            Смотреть ленту
          </Link>
        </div>
      ) : null}

      {loaded && items.length > 0 ? (
        <>
          <div className="flex items-center gap-1.5 border-b border-line bg-panel/25 px-4 py-2.5 text-[12px] text-dim">
            <Info size={14} className="shrink-0" />
            Закладки хранятся только в этом браузере и не синхронизируются.
          </div>

          {items.map((item) => (
            <article
              key={`${item.board}-${item.num}`}
              className="flex gap-3 border-b border-line px-4 py-3.5 transition-colors hover:bg-white/[0.02]"
            >
              <Link href={`/${item.board}`} aria-label={`Доска /${item.board}/`} className="mt-0.5 shrink-0">
                <BoardAvatar board={item.board} size={40} />
              </Link>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-[13px] leading-tight">
                  <Link href={`/${item.board}`} className="font-bold text-ink hover:underline">
                    /{item.board}/
                  </Link>
                  <span className="text-dim">·</span>
                  <span className="truncate text-dim">{savedLabel(item.savedAt)}</span>
                  <button
                    type="button"
                    onClick={() => {
                      remove(item.board, item.num);
                      toast('Тред убран из закладок');
                    }}
                    aria-label="Убрать из закладок"
                    title="Убрать из закладок"
                    className="ml-auto flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-dim transition hover:bg-white/10 hover:text-ink"
                  >
                    <X size={15} />
                  </button>
                </div>

                <Link
                  href={`/${item.board}/res/${item.num}`}
                  className="mt-1 block text-[15px] font-bold leading-snug text-ink transition hover:text-accent"
                >
                  {item.subject || `Тред #${item.num}`}
                </Link>

                {item.excerpt ? (
                  <p className="mt-1 line-clamp-2 text-[13.5px] leading-snug text-dim">{item.excerpt}</p>
                ) : null}

                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[12px] text-dim">
                  <span className="flex items-center gap-1">
                    <MessageCircle size={13} />
                    {formatCount(Math.max(0, (item.postsCount || 1) - 1))}{' '}
                    {plural(Math.max(0, (item.postsCount || 1) - 1), 'ответ', 'ответа', 'ответов')}
                  </span>
                  <span>·</span>
                  <Link href={`/${item.board}/res/${item.num}`} className="font-medium text-accent hover:underline">
                    Открыть тред
                  </Link>
                </div>
              </div>
            </article>
          ))}

          <div className="px-4 py-5 text-center">
            <button
              type="button"
              onClick={clearAll}
              className="rounded-full border border-line px-4 py-2 text-[13px] font-bold text-dim transition hover:border-danger/40 hover:bg-danger/10 hover:text-danger"
            >
              Очистить все закладки
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}
