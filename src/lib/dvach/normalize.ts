import type { BoardDto, FileDto, FileKind, PostDto, ThreadDto } from '../types';
import type { RawCatalogResponse, RawFile, RawIndexResponse, RawPost, RawThreadResponse } from './client';
import { sanitizeComment, stripHtml } from './sanitize';

const IMAGE_TYPES = new Set([1, 2, 3, 4, 5, 9, 100]);
const VIDEO_TYPES = new Set([6, 10]);

export function normalizeFile(raw: RawFile): FileDto {
  const type = typeof raw.type === 'number' ? raw.type : 0;
  let kind: FileKind = 'other';
  if (type === 100) kind = 'sticker';
  else if (VIDEO_TYPES.has(type)) kind = 'video';
  else if (IMAGE_TYPES.has(type)) kind = 'image';

  return {
    kind,
    path: typeof raw.path === 'string' ? raw.path : '',
    thumb: typeof raw.thumbnail === 'string' ? raw.thumbnail : '',
    width: Number(raw.width) || 0,
    height: Number(raw.height) || 0,
    size: Number(raw.size) || 0,
    name: raw.name || raw.fullname || '',
    displayname: raw.displayname || undefined,
    duration: raw.duration || undefined,
    type,
  };
}

export function normalizePost(raw: RawPost, fallbackBoard: string, opts: { isOp?: boolean } = {}): PostDto {
  const files = Array.isArray(raw.files) ? raw.files.filter((f) => f && (f.path || f.thumbnail)).map(normalizeFile) : [];
  return {
    num: Number(raw.num) || 0,
    parent: Number(raw.parent) || 0,
    board: raw.board || fallbackBoard,
    timestamp: Number(raw.timestamp) || 0,
    date: raw.date || '',
    name: raw.name ? stripHtml(raw.name) || undefined : undefined,
    trip: raw.trip ? stripHtml(raw.trip) || undefined : undefined,
    subject: raw.subject ? stripHtml(raw.subject) || undefined : undefined,
    html: sanitizeComment(raw.comment || ''),
    files,
    views: typeof raw.views === 'number' ? raw.views : undefined,
    sticky: !!raw.sticky,
    closed: !!raw.closed,
    banned: !!raw.banned,
    isOp: opts.isOp,
  };
}

function threadTitle(op: PostDto): string {
  if (op.subject) return op.subject;
  const text = stripHtml(op.html);
  if (!text) return `Тред #${op.num}`;
  return text.length > 90 ? `${text.slice(0, 90).trimEnd()}…` : text;
}

/** Нормализация ответа /{board}/index.json — активные треды первой страницы (ОП + последние ответы) */
export function normalizeIndexThreads(board: BoardDto, raw: RawIndexResponse): ThreadDto[] {
  const list = Array.isArray(raw.threads) ? raw.threads : [];
  const out: ThreadDto[] = [];
  for (const item of list) {
    const posts = Array.isArray(item.posts) ? item.posts : [];
    if (!posts.length) continue;
    const rawOp = posts[0];
    if (!rawOp || !rawOp.num) continue;
    const op = normalizePost(rawOp, board.id, { isOp: true });
    const replies = posts.slice(1).map((p) => normalizePost(p, board.id));
    const lastPosts = replies.slice(-2);
    const timestamps = posts.map((p) => Number(p.lasthit) || Number(p.timestamp) || 0);
    const lasthit = Math.max(...timestamps, op.timestamp);
    out.push({
      board: board.id,
      boardName: board.name,
      boardNsfw: board.nsfw,
      num: op.num,
      subject: threadTitle(op),
      op,
      postsCount: Math.max(Number(item.posts_count) || 0, posts.length),
      lastPosts,
      timestamp: op.timestamp,
      lasthit,
      views: op.views || 0,
      sticky: !!op.sticky,
      filesCount: Number(item.files_count) || 0,
    });
  }
  return out;
}

/** Нормализация ответа /{board}/catalog.json — все треды доски (только ОП-посты) */
export function normalizeCatalogThreads(board: BoardDto, raw: RawCatalogResponse): ThreadDto[] {
  const list = Array.isArray(raw.threads) ? raw.threads : [];
  const out: ThreadDto[] = [];
  const seen = new Set<number>();
  for (const rawOp of list) {
    if (!rawOp || !rawOp.num || seen.has(rawOp.num)) continue;
    seen.add(rawOp.num);
    const op = normalizePost(rawOp, board.id, { isOp: true });
    out.push({
      board: board.id,
      boardName: board.name,
      boardNsfw: board.nsfw,
      num: op.num,
      subject: threadTitle(op),
      op,
      postsCount: Math.max(Number(rawOp.posts_count) || 1, 1),
      lastPosts: [],
      timestamp: op.timestamp,
      lasthit: Number(rawOp.lasthit) || op.timestamp,
      views: op.views || 0,
      sticky: !!op.sticky,
      filesCount: Number(rawOp.files_count) || 0,
    });
  }
  return out;
}

export interface NormalizedThreadPosts {
  op: PostDto;
  replies: PostDto[];
  totalPosts: number;
  truncated: boolean;
  isClosed: boolean;
  uniquePosters: number;
}

const MAX_REPLIES = 400;
const HEAD_KEEP = 180;

/** Нормализация полного треда /{board}/res/{num}.json */
export function normalizeThreadPosts(board: BoardDto, raw: RawThreadResponse): NormalizedThreadPosts | null {
  const posts = Array.isArray(raw.threads) && Array.isArray(raw.threads[0]?.posts) ? raw.threads[0].posts! : [];
  if (!posts.length || !posts[0]?.num) return null;

  const op = normalizePost(posts[0], board.id, { isOp: true });
  let replies = posts.slice(1).map((p) => normalizePost(p, board.id));
  const arrived = posts.length;
  const totalPosts = Math.max(Number(raw.posts_count) || arrived, arrived);

  let truncated = false;
  if (replies.length > MAX_REPLIES) {
    truncated = true;
    replies = [...replies.slice(0, HEAD_KEEP), ...replies.slice(-(MAX_REPLIES - HEAD_KEEP))];
  }

  return {
    op,
    replies,
    totalPosts,
    truncated,
    isClosed: !!raw.is_closed || !!op.closed,
    uniquePosters: Number(raw.unique_posters) || 0,
  };
}

export { threadTitle };
