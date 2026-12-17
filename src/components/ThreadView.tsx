'use client';

import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  Bookmark,
  ExternalLink,
  Link2,
  MessageCircle,
  Pin,
  RefreshCw,
  Reply,
  Share2,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AnonAvatar, BoardAvatar } from '@/components/Avatar';
import { PostForm, type PostSuccess, type ReplyTrigger } from '@/components/composer/PostForm';
import { MediaGrid } from '@/components/post/MediaGrid';
import { PostContent } from '@/components/post/PostContent';
import { useBookmarks } from '@/lib/client/bookmarks';
import {
  dvachThreadUrl,
  formatCount,
  fullDate,
  htmlToPlain,
  plural,
  timeAgo,
  truncateText,
} from '@/lib/client/format';
import { useToast } from '@/lib/client/toast';
import type { ThreadPageDto, ThreadResponse } from '@/lib/types';

interface ThreadViewProps {
  initialThread: ThreadPageDto;
}

/** Страница треда: ОП-пост, форма ответа и все ответы с подсветкой новых */
export function ThreadView({ initialThread }: ThreadViewProps) {
  const { toast } = useToast();
  const { isBookmarked, toggle } = useBookmarks();

  const [thread, setThread] = useState<ThreadPageDto>(initialThread);
  const [refreshing, setRefreshing] = useState(false);
  const [newCount, setNewCount] = useState(0);
  const [flashNums, setFlashNums] = useState<Set<number>>(new Set());
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyInitial, setReplyInitial] = useState('');
  const [replyTrigger, setReplyTrigger] = useState<ReplyTrigger | null>(null);

  const threadRef = useRef<ThreadPageDto>(initialThread);
  const pendingRef = useRef<ThreadPageDto | null>(null);
  const refreshingRef = useRef(false);
  const flashTimer = useRef<number | null>(null);

  useEffect(() => {
    setThread(initialThread);
    threadRef.current = initialThread;
  }, [initialThread]);

  useEffect(
    () => () => {
      if (flashTimer.current) window.clearTimeout(flashTimer.current);
    },
    [],
  );

  const markFlash = useCallback((nums: number[]) => {
    if (nums.length === 0) return;
    setFlashNums(new Set(nums));
    if (flashTimer.current) window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => {
      setFlashNums(new Set());
      flashTimer.current = null;
    }, 2800);
  }, []);

  const scrollToPost = useCallback(
    (num: number, withFlash = true) => {
      window.setTimeout(() => {
        const el = document.getElementById(`p-${num}`);
        if (!el) return;
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        if (withFlash) markFlash([num]);
      }, 90);
    },
    [markFlash],
  );

  const fetchLatest = useCallback(async (): Promise<ThreadPageDto> => {
    const res = await fetch(
      `/api/thread?board=${encodeURIComponent(initialThread.board)}&num=${initialThread.num}`,
      { cache: 'no-store' },
    );
    const data = (await res.json().catch(() => null)) as (ThreadResponse & { error?: string }) | null;
    if (!res.ok || !data || !data.thread) {
      throw new Error((data && data.error) || 'Не удалось обновить тред');
    }
    return data.thread;
  }, [initialThread.board, initialThread.num]);

  const applyThread = useCallback((next: ThreadPageDto) => {
    threadRef.current = next;
    setThread(next);
  }, []);

  const refresh = useCallback(
    async (focusNum?: number) => {
      if (refreshingRef.current) return;
      refreshingRef.current = true;
      setRefreshing(true);
      try {
        const latest = await fetchLatest();
        const prev = threadRef.current;
        const prevNums = new Set(prev.posts.map((p) => p.num));
        const fresh = latest.posts.filter((p) => !prevNums.has(p.num)).map((p) => p.num);
        applyThread(latest);
        pendingRef.current = null;
        setNewCount(0);
        if (fresh.length > 0) markFlash(fresh);
        if (focusNum) scrollToPost(focusNum);
      } catch {
        toast('Не удалось обновить тред. Попробуйте ещё раз.', 'error');
      } finally {
        setRefreshing(false);
        refreshingRef.current = false;
      }
    },
    [applyThread, fetchLatest, markFlash, scrollToPost, toast],
  );

  // Фоновый опрос новых ответов — не применяем автоматически, показываем кнопку
  useEffect(() => {
    let cancelled = false;
    const tick = async () => {
      if (document.visibilityState !== 'visible' || refreshingRef.current) return;
      try {
        const latest = await fetchLatest();
        if (cancelled) return;
        const prev = threadRef.current;
        const prevNums = new Set(prev.posts.map((p) => p.num));
        const freshCount = latest.posts.filter((p) => !prevNums.has(p.num)).length;
        if (freshCount > 0 || latest.postsCount > prev.postsCount) {
          pendingRef.current = latest;
          setNewCount(Math.max(freshCount, latest.postsCount - prev.postsCount, 1));
        }
      } catch {
        /* тихо игнорируем ошибки фонового опроса */
      }
    };
    const timer = window.setInterval(() => void tick(), 30_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [fetchLatest]);

  // Прокрутка к посту из хэша (#p123)
  useEffect(() => {
    const match = window.location.hash.match(/^#p(\d+)$/);
    if (!match) return;
    const num = Number(match[1]);
    const timer = window.setTimeout(() => scrollToPost(num), 300);
    return () => window.clearTimeout(timer);
  }, [scrollToPost]);

  const applyPending = useCallback(() => {
    const latest = pendingRef.current;
    pendingRef.current = null;
    setNewCount(0);
    if (!latest) {
      void refresh();
      return;
    }
    const prevNums = new Set(threadRef.current.posts.map((p) => p.num));
    const fresh = latest.posts.filter((p) => !prevNums.has(p.num)).map((p) => p.num);
    applyThread(latest);
    if (fresh.length > 0) {
      markFlash(fresh);
      scrollToPost(fresh[0], false);
    }
  }, [applyThread, markFlash, refresh, scrollToPost]);

  const startReply = useCallback(
    (num?: number) => {
      setReplyOpen(true);
      if (!replyOpen) setReplyInitial(num ? `>>${num}\n` : '');
      if (num) setReplyTrigger({ num, nonce: Date.now() });
      window.setTimeout(() => {
        document.getElementById('reply')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    },
    [replyOpen],
  );

  const onPosted = useCallback(
    (res: PostSuccess) => {
      setReplyOpen(false);
      setReplyInitial('');
      setReplyTrigger(null);
      void refresh(res.num ?? undefined);
      if (res.num) {
        window.setTimeout(() => {
          if (!document.getElementById(`p-${res.num}`)) void refresh(res.num ?? undefined);
        }, 1600);
      }
    },
    [refresh],
  );

  const marked = isBookmarked(thread.board, thread.num);
  const canReply = !thread.isClosed && thread.boardInfo.enablePosting !== false;
  const totalReplies = Math.max(0, thread.totalPosts - 1);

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
    const url = `${window.location.origin}/${thread.board}/res/${thread.num}`;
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
  }, [thread.board, thread.num, thread.subject, toast]);

  const copyPostLink = useCallback(
    async (num: number) => {
      const url = `${window.location.origin}/${thread.board}/res/${thread.num}#p${num}`;
      try {
        await navigator.clipboard.writeText(url);
        toast('Ссылка на пост скопирована');
      } catch {
        window.prompt('Скопируйте ссылку на пост:', url);
      }
    },
    [thread.board, thread.num, toast],
  );

  return (
    <div>
      <header className="sticky top-0 z-30 border-b border-line bg-bg/85 backdrop-blur-md">
        <div className="flex h-[53px] items-center gap-2.5 px-3">
          <Link
            href={`/${thread.board}`}
            aria-label={`К доске ${thread.boardName}`}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink transition hover:bg-white/10"
          >
            <ArrowLeft size={20} />
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[17px] font-extrabold leading-tight tracking-tight text-ink">Тред</h1>
            <p className="truncate text-[12px] leading-tight text-dim">
              /{thread.board}/ · {thread.boardName}
            </p>
          </div>
          <a
            href={dvachThreadUrl(thread.board, thread.num)}
            target="_blank"
            rel="noopener noreferrer nofollow"
            aria-label="Открыть тред на Дваче"
            title="Открыть на Дваче"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-dim transition hover:bg-white/10 hover:text-ink"
          >
            <ExternalLink size={18} />
          </a>
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={refreshing}
            aria-label="Обновить тред"
            title="Обновить"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-dim transition hover:bg-white/10 hover:text-ink disabled:opacity-60"
          >
            <RefreshCw size={18} className={refreshing ? 'animate-spin' : ''} />
          </button>
        </div>

        {/* Кнопка новых ответов: висит под шапкой, пока пользователь не применит их */}
        {newCount > 0 ? (
          <div className="pointer-events-none absolute inset-x-0 top-full flex justify-center pt-2">
            <button
              type="button"
              onClick={applyPending}
              className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-accent px-4 py-1.5 text-[13px] font-bold text-white shadow-[0_8px_22px_-8px_rgba(29,155,240,0.95)] transition hover:bg-accent-hover active:scale-[0.98]"
            >
              <ArrowDown size={15} />
              {newCount} {plural(newCount, 'новый ответ', 'новых ответа', 'новых ответов')}
            </button>
          </div>
        ) : null}
      </header>

      {/* ОП-пост */}
      <article className="border-b border-line px-4 pb-3.5 pt-4">
        <div className="flex items-start gap-3">
          <Link href={`/${thread.board}`} aria-label={`Доска ${thread.boardName}`} className="mt-0.5 shrink-0">
            <BoardAvatar board={thread.board} size={44} />
          </Link>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[15px] leading-tight">
              <Link href={`/${thread.board}`} className="truncate font-bold text-ink hover:underline">
                {thread.boardName}
              </Link>
              <span className="truncate text-dim">/{thread.board}/</span>
              {thread.boardNsfw ? (
                <span className="rounded border border-danger/40 bg-danger/10 px-1.5 py-0.5 text-[10px] font-bold uppercase leading-none tracking-wide text-[#ff6b75]">
                  18+
                </span>
              ) : null}
              {thread.op.sticky ? (
                <span className="inline-flex items-center gap-0.5 rounded-full bg-gold/10 px-1.5 py-0.5 text-[11px] font-semibold leading-none text-gold">
                  <Pin size={11} />
                  закреплён
                </span>
              ) : null}
              {thread.isClosed ? (
                <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[11px] font-medium leading-none text-dim">
                  закрыт
                </span>
              ) : null}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-1.5 text-[13px] leading-tight text-dim">
              <span className="font-medium text-ink/85">{thread.op.name || thread.boardInfo.defaultName || 'Аноним'}</span>
              {thread.op.trip ? <span className="text-[12px] text-unkfunc">!{thread.op.trip}</span> : null}
              <span>·</span>
              <time dateTime={new Date(thread.op.timestamp * 1000).toISOString()} title={fullDate(thread.op.timestamp)} suppressHydrationWarning>
                {fullDate(thread.op.timestamp)}
              </time>
            </div>
          </div>
        </div>

        <div className="post-html-lg mt-3">
          {thread.op.subject ? (
            <h2 className="mb-2 text-[22px] font-extrabold leading-tight tracking-tight text-ink">
              {thread.op.subject}
            </h2>
          ) : null}
          {thread.op.html ? <PostContent html={thread.op.html} board={thread.board} threadNum={thread.num} /> : null}
          {thread.op.files.length > 0 ? <MediaGrid files={thread.op.files} /> : null}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-dim">
          <span>
            {formatCount(thread.views)} {plural(thread.views, 'просмотр', 'просмотра', 'просмотров')}
          </span>
          <span>
            {formatCount(thread.totalPosts)} {plural(thread.totalPosts, 'пост', 'поста', 'постов')}
          </span>
          {thread.uniquePosters > 0 ? (
            <span>
              {formatCount(thread.uniquePosters)} {plural(thread.uniquePosters, 'аноним', 'анонима', 'анонимов')}
            </span>
          ) : null}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {canReply ? (
            <button
              type="button"
              onClick={() => startReply()}
              className="flex items-center gap-1.5 rounded-full bg-ink px-4 py-1.5 text-[13px] font-bold text-black transition hover:bg-white/90 active:scale-[0.98]"
            >
              <MessageCircle size={15} />
              Ответить
            </button>
          ) : null}
          <button
            type="button"
            onClick={onBookmark}
            aria-pressed={marked}
            className={`flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition ${
              marked
                ? 'border-accent/50 bg-accent/10 text-accent'
                : 'border-line text-dim hover:border-accent/50 hover:bg-accent/10 hover:text-accent'
            }`}
          >
            <Bookmark size={15} fill={marked ? 'currentColor' : 'none'} />
            {marked ? 'В закладках' : 'В закладки'}
          </button>
          <button
            type="button"
            onClick={() => void onShare()}
            className="flex items-center gap-1.5 rounded-full border border-line px-3.5 py-1.5 text-[13px] font-semibold text-dim transition hover:border-accent/50 hover:bg-accent/10 hover:text-accent"
          >
            <Share2 size={15} />
            Поделиться
          </button>
          <a
            href={dvachThreadUrl(thread.board, thread.num)}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="flex items-center gap-1.5 rounded-full border border-line px-3.5 py-1.5 text-[13px] font-semibold text-dim transition hover:border-accent/50 hover:bg-accent/10 hover:text-accent"
          >
            <ExternalLink size={15} />
            На Дваче
          </a>
        </div>
      </article>

      {/* Статусы */}
      {thread.isClosed ? (
        <div className="flex items-start gap-2 border-b border-line bg-gold/5 px-4 py-2.5 text-[13px] leading-snug text-gold">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          Тред закрыт — новые ответы не принимаются, но читать можно.
        </div>
      ) : null}
      {!thread.isClosed && thread.boardInfo.enablePosting === false ? (
        <div className="flex items-start gap-2 border-b border-line bg-gold/5 px-4 py-2.5 text-[13px] leading-snug text-gold">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          На доске /{thread.board}/ постинг отключён — можно только читать.
        </div>
      ) : null}
      {thread.truncated ? (
        <div className="flex items-start gap-2 border-b border-line bg-panel/40 px-4 py-2.5 text-[13px] leading-snug text-dim">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>
            Тред очень длинный: показаны первые и последние ответы (всего {formatCount(thread.totalPosts)}).{' '}
            <a
              href={dvachThreadUrl(thread.board, thread.num)}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="font-medium text-accent hover:underline"
            >
              Открыть на Дваче
            </a>
            .
          </span>
        </div>
      ) : null}

      {/* Форма ответа */}
      {canReply ? (
        <section id="reply" className="scroll-mt-[64px] border-b border-line">
          {!replyOpen ? (
            <button
              type="button"
              onClick={() => startReply()}
              className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-white/[0.02]"
            >
              <AnonAvatar num={3} size={40} />
              <span className="min-w-0 flex-1 truncate text-[15px] text-dim">Написать ответ…</span>
              <MessageCircle size={18} className="shrink-0 text-dim" />
            </button>
          ) : (
            <div className="px-4 py-4">
              <PostForm
                board={thread.boardInfo}
                thread={thread.num}
                initialComment={replyInitial}
                replyTrigger={replyTrigger}
                autoFocus
                onSuccess={onPosted}
                onCancel={() => {
                  setReplyOpen(false);
                  setReplyInitial('');
                  setReplyTrigger(null);
                }}
              />
            </div>
          )}
        </section>
      ) : null}

      {/* Заголовок ответов */}
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <h2 className="text-[17px] font-extrabold tracking-tight text-ink">
          Ответы <span className="font-semibold text-dim">{formatCount(totalReplies)}</span>
        </h2>
        {thread.posts.length > 0 ? (
          <span className="text-[12px] text-dim">
            показано {formatCount(thread.posts.length)}
          </span>
        ) : null}
      </div>

      {/* Ответы */}
      {thread.posts.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-14 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-panel text-dim">
            <MessageCircle size={26} />
          </div>
          <h3 className="mt-3.5 text-[18px] font-extrabold text-ink">Пока никто не ответил</h3>
          <p className="mt-1 max-w-sm text-[14px] leading-relaxed text-dim">
            {canReply ? 'Будьте первым — начните разговор.' : 'Тред закрыт, но вы можете прочитать его на Дваче.'}
          </p>
          {canReply ? (
            <button
              type="button"
              onClick={() => startReply()}
              className="mt-4 rounded-full bg-accent px-4 py-2 text-[14px] font-bold text-white transition hover:bg-accent-hover"
            >
              Ответить первым
            </button>
          ) : null}
        </div>
      ) : (
        thread.posts.map((post) => (
          <article
            key={post.num}
            id={`p-${post.num}`}
            className={`scroll-mt-[64px] border-b border-line px-4 py-3 transition-colors hover:bg-white/[0.015] ${
              flashNums.has(post.num) ? 'post-flash' : ''
            }`}
          >
            <div className="flex gap-3">
              <AnonAvatar num={post.num} size={40} className="mt-0.5" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[14px] leading-tight">
                  <span className="font-bold text-ink">
                    {post.name || thread.boardInfo.defaultName || 'Аноним'}
                  </span>
                  {post.trip ? <span className="text-[12.5px] text-unkfunc">!{post.trip}</span> : null}
                  <span className="text-dim">·</span>
                  <time
                    dateTime={new Date(post.timestamp * 1000).toISOString()}
                    title={fullDate(post.timestamp)}
                    className="text-dim"
                    suppressHydrationWarning
                  >
                    {timeAgo(post.timestamp)}
                  </time>
                  <a
                    href={`#p-${post.num}`}
                    title={`Ссылка на пост №${post.num}`}
                    className="ml-auto shrink-0 text-[11.5px] font-medium text-dim transition hover:text-accent"
                  >
                    №{post.num}
                  </a>
                </div>

                {post.html ? (
                  <PostContent html={post.html} board={thread.board} threadNum={thread.num} className="mt-1" />
                ) : null}
                {post.files.length > 0 ? <MediaGrid files={post.files} compact /> : null}

                <div className="-ml-2 mt-1.5 flex items-center gap-0.5 text-dim">
                  {canReply ? (
                    <button
                      type="button"
                      onClick={() => startReply(post.num)}
                      className="flex items-center gap-1.5 rounded-full px-2 py-1.5 text-[13px] font-medium transition hover:bg-accent/10 hover:text-accent"
                    >
                      <Reply size={15} />
                      Ответить
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => void copyPostLink(post.num)}
                    aria-label="Скопировать ссылку на пост"
                    title="Скопировать ссылку"
                    className="flex h-8 w-8 items-center justify-center rounded-full transition hover:bg-accent/10 hover:text-accent"
                  >
                    <Link2 size={15} />
                  </button>
                </div>
              </div>
            </div>
          </article>
        ))
      )}

      {thread.posts.length > 0 ? (
        <div className="px-4 py-5 text-center text-[13px] text-dim">
          {canReply ? (
            <button
              type="button"
              onClick={() => startReply()}
              className="rounded-full border border-line px-4 py-2 text-[13.5px] font-bold text-ink transition hover:bg-white/10"
            >
              Написать ответ
            </button>
          ) : (
            <span>Тред закрыт. Спасибо, что читаете.</span>
          )}
        </div>
      ) : null}
    </div>
  );
}
