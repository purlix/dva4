'use client';

import { ChevronDown, CloudOff, Loader2, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { BoardAvatar } from '@/components/Avatar';
import { PostForm, type PostSuccess } from '@/components/composer/PostForm';
import { useSettings } from '@/lib/client/settings';
import type { BoardDto, BoardsResponse } from '@/lib/types';

interface NewThreadModalProps {
  open: boolean;
  initialBoard?: string;
  onClose: () => void;
}

let boardsCache: BoardDto[] | null = null;

/** Модальное окно создания нового треда (X-style composer) */
export function NewThreadModal({ open, initialBoard, onClose }: NewThreadModalProps) {
  const router = useRouter();
  const { settings } = useSettings();
  const [boards, setBoards] = useState<BoardDto[] | null>(boardsCache);
  const [boardId, setBoardId] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  // Загрузка списка досок при открытии
  useEffect(() => {
    if (!open) return;
    setFailed(false);
    if (boardsCache) {
      setBoards(boardsCache);
      return;
    }
    let cancelled = false;
    setBoards(null);
    fetch('/api/boards', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: BoardsResponse | null) => {
        if (cancelled) return;
        if (data && Array.isArray(data.boards) && data.boards.length > 0) {
          boardsCache = data.boards;
          setBoards(data.boards);
        } else {
          setFailed(true);
        }
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  // Блокировка прокрутки и закрытие по Escape
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  const availableBoards = useMemo(() => {
    if (!boards) return [];
    return boards.filter((b) => {
      if (!b.enablePosting || !b.inFeed) return false;
      if (b.id === initialBoard) return true;
      return !settings.sfw || !b.nsfw;
    });
  }, [boards, settings.sfw, initialBoard]);

  // Выбор доски по умолчанию
  useEffect(() => {
    if (!open) {
      setBoardId(null);
      return;
    }
    if (!boards || availableBoards.length === 0) return;
    setBoardId((prev) => {
      if (prev && availableBoards.some((b) => b.id === prev)) return prev;
      if (initialBoard && availableBoards.some((b) => b.id === initialBoard)) return initialBoard;
      if (availableBoards.some((b) => b.id === 'b')) return 'b';
      return availableBoards[0].id;
    });
  }, [open, boards, availableBoards, initialBoard]);

  const grouped = useMemo(() => {
    const map = new Map<string, BoardDto[]>();
    for (const b of availableBoards) {
      const cat = b.category || 'Другое';
      const list = map.get(cat);
      if (list) list.push(b);
      else map.set(cat, [b]);
    }
    return Array.from(map.entries());
  }, [availableBoards]);

  const board = useMemo(
    () => (boardId ? availableBoards.find((b) => b.id === boardId) ?? null : null),
    [availableBoards, boardId],
  );

  const handleSuccess = useCallback(
    (res: PostSuccess) => {
      const currentBoard = boardId || 'b';
      const target = res.thread ? `/${currentBoard}/res/${res.thread}` : `/${currentBoard}`;
      onClose();
      router.push(target);
      router.refresh();
    },
    [boardId, onClose, router],
  );

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-stretch justify-center overflow-y-auto bg-black/70 backdrop-blur-sm sm:items-center sm:p-4"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-thread-title"
        className="modal-in relative flex min-h-dvh w-full flex-col bg-bg shadow-2xl sm:min-h-0 sm:max-h-[92dvh] sm:max-w-[600px] sm:rounded-2xl sm:border sm:border-line"
      >
        <div className="flex h-[53px] shrink-0 items-center gap-3 border-b border-line px-2">
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="flex h-9 w-9 items-center justify-center rounded-full text-ink transition hover:bg-white/10"
          >
            <X size={20} />
          </button>
          <h2 id="new-thread-title" className="text-[17px] font-extrabold tracking-tight text-ink">
            Новый тред
          </h2>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
          {!boards && !failed ? (
            <div className="flex items-center justify-center gap-2 py-16 text-[14px] text-dim">
              <Loader2 size={18} className="animate-spin text-accent" />
              Загружаем доски…
            </div>
          ) : null}

          {failed ? (
            <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
              <CloudOff size={28} className="text-dim" />
              <p className="text-[15px] font-semibold text-ink">Не удалось загрузить список досок</p>
              <p className="text-[13px] text-dim">Проверьте соединение и попробуйте открыть окно ещё раз.</p>
            </div>
          ) : null}

          {boards && availableBoards.length === 0 ? (
            <div className="py-16 text-center text-[14px] text-dim">Нет доступных досок для создания треда.</div>
          ) : null}

          {boards && availableBoards.length > 0 ? (
            <div className="space-y-3">
              <div>
                <label htmlFor="new-thread-board" className="mb-1.5 block text-[12px] font-semibold uppercase tracking-wide text-dim">
                  Доска
                </label>
                <div className="relative flex items-center">
                  {board ? (
                    <span className="pointer-events-none absolute left-3">
                      <BoardAvatar board={board.id} size={26} />
                    </span>
                  ) : null}
                  <select
                    id="new-thread-board"
                    value={boardId || ''}
                    onChange={(e) => setBoardId(e.target.value)}
                    className="w-full appearance-none rounded-xl border border-line bg-panel/50 py-2.5 pl-11 pr-9 text-[15px] font-semibold text-ink outline-none transition focus:border-accent"
                  >
                    {grouped.map(([cat, list]) => (
                      <optgroup key={cat} label={cat}>
                        {list.map((b) => (
                          <option key={b.id} value={b.id}>
                            /{b.id}/ — {b.name}
                            {b.nsfw ? ' (18+)' : ''}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                  <ChevronDown size={18} className="pointer-events-none absolute right-3 text-dim" />
                </div>
                {board ? (
                  <p className="mt-1.5 text-[12.5px] leading-snug text-dim">
                    <span className="font-medium text-ink/80">{board.category || 'Другое'}</span>
                    {board.infoOuter ? ` · ${board.infoOuter}` : ''}
                    {board.nsfw ? ' · доска 18+' : ''}
                  </p>
                ) : null}
              </div>

              {board ? (
                <PostForm key={board.id} board={board} thread={0} onSuccess={handleSuccess} />
              ) : (
                <div className="flex items-center gap-2 py-8 text-[14px] text-dim">
                  <Loader2 size={16} className="animate-spin" />
                  Выбираем доску…
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
