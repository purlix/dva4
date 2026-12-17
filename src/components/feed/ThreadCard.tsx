'use client';

import { ArrowRight, Bookmark, Eye, MessageCircle, Pin, Share2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useMemo, type MouseEvent } from 'react';
import { AnonAvatar, BoardAvatar } from '@/components/Avatar';
import { MediaGrid } from '@/components/post/MediaGrid';
import { PostContent } from '@/components/post/PostContent';
import { useBookmarks } from '@/lib/client/bookmarks';
import {
  formatCount,
  fullDate,
  htmlToPlain,
  mediaUrl,
  timeAgo,
  truncateText,
} from '@/lib/client/format';
import { useToast } from '@/lib/client/toast';
import type { ThreadDto } from '@/lib/types';

interface ThreadCardProps {
  thread: ThreadDto;
}

/** Тред в ленте в виде «твита»: ОП-пост, медиа, превью последних ответов и действия */
export function ThreadCard({ thread }: ThreadCardProps) {
  const router = useRouter();
  const { toast } = useToast();
  const { isBookmarked, toggle } = useBookmarks();
  const marked = isBookmarked(thread.board, thread.num);
  const href = `/${thread.board}/res/${thread.num}`;
  const replies = Math.max(0, thread.postsCount - 1);

  const previews = useMemo(() => thread.lastPosts.slice(-2), [thread.lastPosts]);

  const previewAvatar = (num: number, thumb: string | undefined) => {
    if (thumb) {
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={mediaUrl(thumb)}
          alt=""
          loading="lazy"
          className="h-7 w-7 shrink-0 rounded-full object-cover"
          draggable={false}
        />
      );
    }
    return <AnonAvatar num={num} size={28} className="shrink-0" />;
  };

  const onBookmark = useCallback(() => {
    const added = toggle({
      board: thread.board,
      num: thread.num,
      subject: thread.subject,
      excerpt: truncateText(htmlToPlain(thread.op.html), 160),
      postsCount: thread.postsCount,
    });
    toast(added ? 'Тред добавлен в закладки' : 'Тред убран из закладок');
  }, [thread, toast, toggle]);

  const onShare = useCallback(async () => {
    const url = `${window.location.origin}${href}`;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: thread.subject, url });
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      toast('Ссылка на тред скопирована');
    } catch {
      window.prompt('Скопируйте ссылку на тред:', url);
    }
  }, [href, thread.subject, toast]);

  const onPreviewClick = useCallback(
    (num: number) => (e: MouseEvent<HTMLDivElement>) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('a, button, .spoiler')) return;
      router.push(`${href}#p${num}`);
    },
    [href, router],
  );

  return (
    <article className="flex gap-3 border-b border-line px-4 py-3.5 transition-colors hover:bg-white/[0.02]">
      <Link href={`/${thread.board}`} aria-label={`Доска ${thread.boardName}`} className="mt-0.5 h-fit shrink-0">
        <BoardAvatar board={thread.board} size={40} />
      </Link>

      <div className="min-w-0 flex-1">
        {/* Шапка */}
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[15px] leading-tight">
          <Link href={`/${thread.board}`} className="truncate font-bold text-ink hover:underline">
            {thread.boardName}
          </Link>
          <span className="truncate text-dim">/{thread.board}/</span>
          <span className="text-dim">·</span>
          <Link
            href={href}
            title={`Последняя активность: ${fullDate(thread.lasthit)}`}
            className="text-dim transition hover:text-accent hover:underline"
          >
            <time dateTime={new Date(thread.lasthit * 1000).toISOString()} suppressHydrationWarning>
              {timeAgo(thread.lasthit)}
            </time>
          </Link>
          {thread.sticky ? (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-gold/10 px-1.5 py-0.5 text-[11px] font-semibold leading-none text-gold">
              <Pin size={11} />
              закреплён
            </span>
          ) : null}
          {thread.boardNsfw ? (
            <span className="rounded border border-danger/40 bg-danger/10 px-1.5 py-0.5 text-[10px] font-bold uppercase leading-none tracking-wide text-[#ff6b75]">
              18+
            </span>
          ) : null}
          {thread.op.closed ? (
            <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[11px] font-medium leading-none text-dim">
              закрыт
            </span>
          ) : null}
        </div>

        {/* Заголовок треда */}
        {thread.op.subject ? (
          <Link
            href={href}
            className="mt-1 block text-[16px] font-bold leading-snug text-ink transition hover:text-accent"
          >
            {thread.op.subject}
          </Link>
        ) : null}

        {/* Текст ОП-поста */}
        {thread.op.html ? (
          <PostContent
            html={thread.op.html}
            board={thread.board}
            threadNum={thread.num}
            clampLines={6}
            className="mt-1"
          />
        ) : !thread.op.subject ? (
          <Link href={href} className="mt-1 block text-[15px] italic text-dim hover:text-ink">
            Тред без текста — откройте, чтобы посмотреть
          </Link>
        ) : null}

        {/* Медиа */}
        {thread.op.files.length > 0 ? <MediaGrid files={thread.op.files} /> : null}

        {/* Превью последних ответов */}
        {previews.length > 0 ? (
          <div className="mt-3 overflow-hidden rounded-2xl border border-line bg-panel/40">
            {previews.map((p, index) => (
              <div
                key={p.num}
                onClick={onPreviewClick(p.num)}
                className={`flex cursor-pointer gap-2.5 p-3 transition hover:bg-white/[0.03] ${
                  index > 0 ? 'border-t border-line/70' : ''
                }`}
              >
                {previewAvatar(p.num, p.files[0]?.thumb)}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-1.5 text-[13px] leading-tight">
                    <span className="font-semibold text-ink">{p.name || 'Аноним'}</span>
                    {p.trip ? <span className="text-[12px] text-unkfunc">!{p.trip}</span> : null}
                    <span className="text-dim" suppressHydrationWarning>· {timeAgo(p.timestamp)}</span>
                  </div>
                  <PostContent
                    html={p.html}
                    board={thread.board}
                    threadNum={thread.num}
                    clampLines={2}
                    className="mt-1 text-[14px]"
                  />
                </div>
              </div>
            ))}
            <Link
              href={href}
              className="flex items-center justify-center gap-1.5 border-t border-line/70 py-2.5 text-[13px] font-semibold text-accent transition hover:bg-accent/10"
            >
              Смотреть все ответы ({formatCount(replies)})
              <ArrowRight size={14} />
            </Link>
          </div>
        ) : null}

        {/* Действия */}
        <div className="mt-2 flex max-w-[440px] items-center justify-between text-dim">
          <Link
            href={href}
            aria-label={`Открыть тред и ответить (${replies})`}
            title="Ответы"
            className="group flex items-center gap-1.5 rounded-full py-1.5 pl-2 pr-2.5 text-[13px] font-medium transition hover:bg-accent/10 hover:text-accent"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full transition group-hover:bg-accent/15">
              <MessageCircle size={18} />
            </span>
            {formatCount(replies)}
          </Link>

          <span
            className="flex items-center gap-1.5 py-1.5 pl-2 pr-2.5 text-[13px] font-medium"
            title="Просмотры треда"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full">
              <Eye size={18} />
            </span>
            {formatCount(thread.views)}
          </span>

          <button
            type="button"
            onClick={onBookmark}
            aria-pressed={marked}
            aria-label={marked ? 'Убрать из закладок' : 'Добавить в закладки'}
            title={marked ? 'Убрать из закладок' : 'В закладки'}
            className={`group flex items-center gap-1.5 rounded-full py-1.5 pl-2 pr-2.5 text-[13px] font-medium transition hover:bg-accent/10 hover:text-accent ${
              marked ? 'text-accent' : ''
            }`}
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full transition group-hover:bg-accent/15">
              <Bookmark size={18} fill={marked ? 'currentColor' : 'none'} />
            </span>
            {marked ? 'В закладках' : ''}
          </button>

          <button
            type="button"
            onClick={() => void onShare()}
            aria-label="Поделиться тредом"
            title="Поделиться"
            className="group flex items-center gap-1.5 rounded-full py-1.5 pl-2 pr-2.5 text-[13px] font-medium transition hover:bg-accent/10 hover:text-accent"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full transition group-hover:bg-accent/15">
              <Share2 size={17} />
            </span>
          </button>
        </div>
      </div>
    </article>
  );
}
