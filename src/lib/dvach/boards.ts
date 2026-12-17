import type { BoardDto } from '../types';
import type { RawBoard } from './client';

/** Доски, которые не показываем в общей ленте и списке досок */
const HIDDEN_BOARDS = new Set(['test', 'dev', 'asylum']);

/** Доски для взрослых вне категории «Взрослым» */
const EXTRA_NSFW = new Set(['r34', 'hg', 'guro']);

const NSFW_RE = /18\s*\+|взросл|nsfw|хентай|hentai|porn|fap|секс/i;

export function isNsfwBoard(raw: Pick<RawBoard, 'id' | 'name' | 'category' | 'info_outer' | 'info'>): boolean {
  if (EXTRA_NSFW.has(raw.id)) return true;
  const haystack = `${raw.category || ''} ${raw.name || ''} ${raw.info_outer || ''}`;
  return NSFW_RE.test(haystack);
}

export function normalizeBoard(raw: RawBoard): BoardDto {
  const id = String(raw.id || '').toLowerCase();
  return {
    id,
    name: raw.name || id,
    category: raw.category || '',
    infoOuter: raw.info_outer || '',
    nsfw: isNsfwBoard(raw),
    inFeed: !HIDDEN_BOARDS.has(id),
    enablePosting: raw.enable_posting !== false,
    enableSubject: !!raw.enable_subject,
    enableNames: !!raw.enable_names,
    enableSage: !!raw.enable_sage,
    enableThreadTags: !!raw.enable_thread_tags,
    enableOekaki: !!raw.enable_oekaki,
    enableLikes: !!raw.enable_likes,
    defaultName: raw.default_name || 'Аноним',
    maxComment: raw.max_comment || 15000,
    maxFilesSize: raw.max_files_size || 40960,
    threadsPerPage: raw.threads_per_page || 20,
    maxPages: raw.max_pages || 10,
    fileTypes: Array.isArray(raw.file_types) ? raw.file_types : [],
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    requireTags: id === 'vg' || id === 'tv',
    requireSubject: id === 'news',
  };
}

export function normalizeBoards(raw: RawBoard[]): BoardDto[] {
  const seen = new Set<string>();
  const out: BoardDto[] = [];
  for (const b of raw) {
    if (!b || typeof b.id !== 'string') continue;
    const board = normalizeBoard(b);
    if (!/^[a-z0-9]+$/.test(board.id) || seen.has(board.id)) continue;
    seen.add(board.id);
    out.push(board);
  }
  return out;
}

export const CATEGORY_ADULT = 'Взрослым';
