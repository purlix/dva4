import { getBoards, getCatalogThreads, getIndexThreads } from './cache';
import { stripHtml } from './sanitize';
import type { FeedResponse, SortKey, ThreadDto } from '../types';

export interface FeedParams {
  sort: SortKey;
  sfw: boolean;
  /** Явно выбранные доски. Если пусто — общая лента по всем доскам */
  boards: string[];
  q: string;
  limit: number;
  offset: number;
}

function compareThreads(a: ThreadDto, b: ThreadDto, sort: SortKey): number {
  if (sort === 'new') {
    return b.timestamp - a.timestamp || b.num - a.num;
  }
  if (sort === 'discussed') {
    return b.postsCount - a.postsCount || b.lasthit - a.lasthit;
  }
  // hot — по последней активности
  return b.lasthit - a.lasthit || b.num - a.num;
}

export async function buildFeed(params: FeedParams): Promise<FeedResponse> {
  const { sort, sfw, limit, offset } = params;
  const boardsParam = params.boards.slice(0, 12);
  const q = params.q.trim().toLowerCase();
  const allBoards = await getBoards();
  const byId = new Map(allBoards.map((b) => [b.id, b]));

  let threads: ThreadDto[] = [];
  let singleBoard = false;

  if (boardsParam.length > 0) {
    const selected = boardsParam.map((id) => byId.get(id)).filter((b): b is NonNullable<typeof b> => !!b);
    if (selected.length === 0) {
      return { items: [], total: 0, offset, limit, hasMore: false, updatedAt: Date.now() };
    }
    if (selected.length === 1) {
      singleBoard = true;
      threads = await getCatalogThreads(selected[0]);
    } else {
      const lists = await Promise.all(selected.map((b) => getIndexThreads(b)));
      threads = lists.flat().filter((t) => !t.sticky);
    }
  } else {
    const targets = allBoards.filter((b) => b.inFeed && (!sfw || !b.nsfw));
    const lists = await Promise.all(targets.map((b) => getIndexThreads(b)));
    threads = lists.flat().filter((t) => !t.sticky);
  }

  if (q) {
    threads = threads.filter((t) => {
      if (t.board.includes(q)) return true;
      if (t.subject.toLowerCase().includes(q)) return true;
      if (t.boardName.toLowerCase().includes(q)) return true;
      const text = stripHtml(t.op.html).toLowerCase();
      return text.includes(q);
    });
  }

  const sorted = [...threads].sort((a, b) => {
    if (singleBoard) {
      const pinned = Number(!!b.sticky) - Number(!!a.sticky);
      if (pinned !== 0) return pinned;
    }
    return compareThreads(a, b, sort);
  });

  const total = sorted.length;
  const items = sorted.slice(offset, offset + limit);

  return {
    items,
    total,
    offset,
    limit,
    hasMore: offset + items.length < total,
    updatedAt: Date.now(),
  };
}
