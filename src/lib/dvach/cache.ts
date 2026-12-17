import { CACHE_TTL } from './config';
import {
  fetchBoardCatalogRaw,
  fetchBoardIndexRaw,
  fetchBoardsRaw,
  fetchThreadRaw,
  UpstreamError,
} from './client';
import { normalizeBoards } from './boards';
import {
  normalizeCatalogThreads,
  normalizeIndexThreads,
  normalizeThreadPosts,
  threadTitle,
} from './normalize';
import type { BoardDto, ThreadDto, ThreadPageDto } from '../types';

export class NotFoundError extends Error {
  constructor(message = 'Не найдено') {
    super(message);
    this.name = 'NotFoundError';
  }
}

interface CacheEntry<T> {
  data: T;
  ts: number;
}

interface CacheState {
  boards?: CacheEntry<BoardDto[]>;
  index: Map<string, CacheEntry<ThreadDto[]>>;
  catalog: Map<string, CacheEntry<ThreadDto[]>>;
  inflightIndex: Map<string, Promise<ThreadDto[]>>;
  inflightCatalog: Map<string, Promise<ThreadDto[]>>;
}

const g = globalThis as unknown as { __dva4Cache?: CacheState };

function cacheState(): CacheState {
  if (!g.__dva4Cache) {
    g.__dva4Cache = {
      index: new Map(),
      catalog: new Map(),
      inflightIndex: new Map(),
      inflightCatalog: new Map(),
    };
  }
  return g.__dva4Cache;
}

/* Мягкий семафор, чтобы не долбить двач сотней одновременных запросов */
const MAX_CONCURRENT = 10;
let available = MAX_CONCURRENT;
const waiters: Array<() => void> = [];

async function acquire(): Promise<void> {
  if (available > 0) {
    available -= 1;
    return;
  }
  await new Promise<void>((resolve) => waiters.push(resolve));
}

function release(): void {
  const next = waiters.shift();
  if (next) next();
  else available += 1;
}

export async function withUpstreamLimit<T>(fn: () => Promise<T>): Promise<T> {
  await acquire();
  try {
    return await fn();
  } finally {
    release();
  }
}

export async function getBoards(): Promise<BoardDto[]> {
  const s = cacheState();
  if (s.boards && Date.now() - s.boards.ts < CACHE_TTL.boards) return s.boards.data;
  try {
    const raw = await fetchBoardsRaw();
    const data = normalizeBoards(raw);
    if (!data.length) throw new UpstreamError('Пустой список досок');
    s.boards = { data, ts: Date.now() };
    return data;
  } catch (e) {
    if (s.boards) return s.boards.data;
    throw e;
  }
}

function staleBoard(id: string): BoardDto {
  return {
    id,
    name: id,
    category: '',
    infoOuter: '',
    nsfw: false,
    inFeed: true,
    enablePosting: true,
    enableSubject: false,
    enableNames: false,
    enableSage: true,
    enableThreadTags: false,
    enableOekaki: false,
    enableLikes: false,
    defaultName: 'Аноним',
    maxComment: 15000,
    maxFilesSize: 40960,
    threadsPerPage: 20,
    maxPages: 10,
    fileTypes: [],
    tags: [],
    requireTags: false,
    requireSubject: false,
  };
}

/** Активные треды первой страницы доски (index.json). Кэшируются на CACHE_TTL.index */
export async function getIndexThreads(board: BoardDto): Promise<ThreadDto[]> {
  const s = cacheState();
  const entry = s.index.get(board.id);
  if (entry && Date.now() - entry.ts < CACHE_TTL.index) return entry.data;

  const inflight = s.inflightIndex.get(board.id);
  if (inflight) return inflight;

  const promise = (async () => {
    try {
      const raw = await withUpstreamLimit(() => fetchBoardIndexRaw(board.id));
      const threads = normalizeIndexThreads(board, raw);
      s.index.set(board.id, { data: threads, ts: Date.now() });
      return threads;
    } catch {
      // Отдаём устаревший кэш, если он есть, иначе — пусто (доска может быть закрыта/недоступна)
      return entry ? entry.data : [];
    } finally {
      s.inflightIndex.delete(board.id);
    }
  })();

  s.inflightIndex.set(board.id, promise);
  return promise;
}

/** Все треды доски из catalog.json (для страницы конкретной доски) */
export async function getCatalogThreads(board: BoardDto): Promise<ThreadDto[]> {
  const s = cacheState();
  const entry = s.catalog.get(board.id);
  if (entry && Date.now() - entry.ts < CACHE_TTL.catalog) return entry.data;

  const inflight = s.inflightCatalog.get(board.id);
  if (inflight) return inflight;

  const promise = (async () => {
    try {
      const raw = await withUpstreamLimit(() => fetchBoardCatalogRaw(board.id));
      const threads = normalizeCatalogThreads(board, raw);
      if (threads.length) {
        s.catalog.set(board.id, { data: threads, ts: Date.now() });
        return threads;
      }
      if (entry) return entry.data;
      // Каталог бывает пустым/недоступным — пробуем обычный index.json
      const fallback = await getIndexThreads(board);
      return fallback;
    } catch {
      if (entry) return entry.data;
      return getIndexThreads(board);
    } finally {
      s.inflightCatalog.delete(board.id);
    }
  })();

  s.inflightCatalog.set(board.id, promise);
  return promise;
}

/** Полный тред для страницы треда */
export async function getThreadPage(boardId: string, num: number): Promise<ThreadPageDto> {
  if (!/^[a-z0-9]+$/.test(boardId) || !Number.isInteger(num) || num <= 0) {
    throw new NotFoundError('Некорректный адрес треда');
  }
  const boards = await getBoards();
  const board = boards.find((b) => b.id === boardId) ?? (await resolveBoardFromCatalog(boardId));
  if (!board) throw new NotFoundError('Доска не найдена');

  const raw = await fetchThreadRaw(board.id, num);
  const norm = normalizeThreadPosts(board, raw);
  if (!norm) throw new NotFoundError('Тред не найден или был удалён');

  const { op, replies, totalPosts, truncated, isClosed, uniquePosters } = norm;
  const lastReply = replies[replies.length - 1];

  return {
    board: board.id,
    boardName: board.name,
    boardNsfw: board.nsfw,
    num: op.num,
    subject: threadTitle(op),
    op,
    postsCount: Math.max(totalPosts, replies.length + 1),
    lastPosts: replies.slice(-2),
    timestamp: op.timestamp,
    lasthit: Math.max(op.timestamp, lastReply?.timestamp || 0),
    views: op.views || 0,
    sticky: !!op.sticky,
    filesCount: op.files.length,
    boardInfo: board,
    posts: replies,
    uniquePosters: uniquePosters || 0,
    isClosed,
    totalPosts: Math.max(totalPosts, replies.length + 1),
    truncated,
  };
}

async function resolveBoardFromCatalog(boardId: string): Promise<BoardDto | null> {
  if (!/^[a-z0-9]+$/.test(boardId)) return null;
  // Доска могла быть новой и не попасть в закэшированный список — пробуем прямой запрос index.json
  try {
    const raw = await fetchBoardIndexRaw(boardId);
    if (raw && Array.isArray(raw.threads)) {
      return { ...staleBoard(boardId), inFeed: true };
    }
  } catch {
    /* ignore */
  }
  return null;
}
