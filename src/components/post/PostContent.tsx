'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';

interface PostContentProps {
  html: string;
  board: string;
  threadNum: number;
  /** Ограничить количество строк с кнопкой «Показать полностью» */
  clampLines?: number;
  className?: string;
  /** Вызывается при клике по ссылке-ответу на пост в этом же треде */
  onRefClick?: (num: number) => void;
}

function flashPostElement(el: HTMLElement) {
  el.classList.remove('post-flash');
  // перезапуск анимации
  void el.offsetWidth;
  el.classList.add('post-flash');
  window.setTimeout(() => el.classList.remove('post-flash'), 2400);
}

/**
 * Рендерит очищенный HTML комментария двача.
 * Обрабатывает спойлеры, клики по ссылкам-ответам (>>123) и сворачивание длинных постов.
 */
export function PostContent({ html, board, threadNum, clampLines, className = '', onRefClick }: PostContentProps) {
  const router = useRouter();
  const pathname = usePathname();
  const contentRef = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [overflowing, setOverflowing] = useState(false);

  useEffect(() => {
    setExpanded(false);
  }, [html]);

  useEffect(() => {
    if (!clampLines) {
      setOverflowing(false);
      return;
    }
    if (expanded) return;
    const el = contentRef.current;
    if (!el) return;
    const measure = () => {
      setOverflowing(el.scrollHeight > el.clientHeight + 6);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [html, clampLines, expanded]);

  const handleClick = useCallback(
    (e: MouseEvent<HTMLDivElement>) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      const spoiler = target.closest('.spoiler') as HTMLElement | null;
      if (spoiler && contentRef.current?.contains(spoiler)) {
        e.preventDefault();
        spoiler.classList.toggle('spoiler-open');
        return;
      }

      const link = target.closest('a.post-ref') as HTMLAnchorElement | null;
      if (link && contentRef.current?.contains(link)) {
        e.preventDefault();
        const href = link.getAttribute('href') || '';
        const m = href.match(/^\/([a-z0-9]+)\/res\/(\d+)(?:#p(\d+))?/i);
        if (!m) return;
        const [, b, t, p] = m;
        const targetNum = p ? Number(p) : null;

        // Переход внутри текущего треда — скроллим и подсвечиваем пост
        if (targetNum && pathname === `/${b}/res/${t}`) {
          if (onRefClick) {
            onRefClick(targetNum);
            return;
          }
          const el = document.getElementById(`p-${targetNum}`);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            flashPostElement(el);
            return;
          }
        }
        router.push(href);
      }
    },
    [onRefClick, pathname, router],
  );

  const clamped = !!clampLines && !expanded;

  return (
    <div className={className}>
      <div
        ref={contentRef}
        onClick={handleClick}
        className={`post-html ${clamped ? 'post-clamped' : ''}`}
        style={
          clamped
            ? {
                display: '-webkit-box',
                WebkitBoxOrient: 'vertical',
                WebkitLineClamp: clampLines,
                overflow: 'hidden',
              }
            : undefined
        }
        // html приходит с сервера уже очищенным (sanitize-html) и с переписанными ссылками
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {clampLines && overflowing && !expanded && (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="mt-1.5 rounded text-[15px] font-medium text-accent hover:underline"
        >
          Показать полностью
        </button>
      )}
      {clampLines && expanded && overflowing && (
        <button
          type="button"
          onClick={() => setExpanded(false)}
          className="mt-1.5 rounded text-[15px] font-medium text-dim hover:text-accent hover:underline"
        >
          Свернуть
        </button>
      )}
      {/* board и threadNum используются для маршрутизации ссылок */}
      <span className="hidden" data-board={board} data-thread={threadNum} />
    </div>
  );
}
