import { DVACH_ORIGIN, DVACH_UA } from './config';
import type { CaptchaChallenge, CaptchaNewResponse, CaptchaStepResponse } from '../types';

export class UpstreamError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = 'UpstreamError';
    this.status = status;
  }
}

export interface RawBoard {
  id: string;
  name: string;
  category: string;
  info?: string;
  info_outer?: string;
  threads_per_page?: number;
  bump_limit?: number;
  max_pages?: number;
  default_name?: string;
  enable_names?: boolean;
  enable_trips?: boolean;
  enable_subject?: boolean;
  enable_sage?: boolean;
  enable_icons?: boolean;
  enable_flags?: boolean;
  enable_dices?: boolean;
  enable_shield?: boolean;
  enable_thread_tags?: boolean;
  enable_posting?: boolean;
  enable_likes?: boolean;
  enable_oekaki?: boolean;
  file_types?: string[];
  max_comment?: number;
  max_files_size?: number;
  tags?: string[];
}

export interface RawFile {
  name?: string;
  fullname?: string;
  displayname?: string;
  path?: string;
  thumbnail?: string;
  md5?: string;
  type?: number;
  size?: number;
  width?: number;
  height?: number;
  tn_width?: number;
  tn_height?: number;
  duration?: string;
  duration_secs?: number;
  nsfw?: number;
  pack?: string;
  sticker?: string;
}

export interface RawPost {
  num: number;
  parent?: number;
  board?: string;
  timestamp?: number;
  lasthit?: number;
  date?: string;
  email?: string;
  subject?: string;
  comment?: string;
  files?: RawFile[];
  views?: number;
  sticky?: number;
  endless?: number;
  closed?: number;
  banned?: number;
  op?: number;
  name?: string;
  trip?: string;
  tags?: string;
  likes?: number;
  dislikes?: number;
  posts_count?: number;
  files_count?: number;
}

export interface RawThreadListItem {
  thread_num?: number;
  files_count?: number;
  posts_count?: number;
  posts?: RawPost[];
}

export interface RawIndexResponse {
  threads?: RawThreadListItem[];
  board?: { id?: string };
}

export interface RawCatalogResponse {
  threads?: RawPost[];
}

export interface RawThreadResponse {
  posts_count?: number;
  unique_posters?: number;
  is_closed?: number;
  title?: string;
  threads?: Array<{ posts?: RawPost[] }>;
  board?: { id?: string };
}

export interface RawCaptchaIdResponse {
  result?: number;
  type?: string;
  id?: string;
  input?: string;
  challenge?: CaptchaChallenge;
  error?: { code?: number; message?: string };
}

export interface RawPostingResponse {
  result?: number;
  num?: number;
  thread?: number;
  error?: { code?: number; message?: string };
}

async function upstreamFetch(path: string, init: RequestInit & { timeoutMs?: number } = {}): Promise<Response> {
  const { timeoutMs = 10_000, headers, ...rest } = init;
  const url = path.startsWith('http') ? path : `${DVACH_ORIGIN}${path}`;
  try {
    return await fetch(url, {
      ...rest,
      cache: 'no-store',
      headers: {
        'User-Agent': DVACH_UA,
        Accept: 'application/json, text/plain, */*',
        ...(headers || {}),
      },
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    throw new UpstreamError(`Двач не отвечает: ${msg}`);
  }
}

async function fetchJson<T>(path: string, init: RequestInit & { timeoutMs?: number } = {}): Promise<T> {
  const res = await upstreamFetch(path, init);
  const text = await res.text();
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new UpstreamError(`Некорректный ответ сервера (${res.status})`, res.status);
  }
}

export async function fetchBoardsRaw(): Promise<RawBoard[]> {
  const data = await fetchJson<RawBoard[]>('/api/mobile/v2/boards', { timeoutMs: 15_000 });
  if (!Array.isArray(data)) throw new UpstreamError('Список досок пуст');
  return data;
}

export async function fetchBoardIndexRaw(board: string): Promise<RawIndexResponse> {
  return fetchJson<RawIndexResponse>(`/${encodeURIComponent(board)}/index.json`, { timeoutMs: 12_000 });
}

export async function fetchBoardCatalogRaw(board: string): Promise<RawCatalogResponse> {
  return fetchJson<RawCatalogResponse>(`/${encodeURIComponent(board)}/catalog.json`, { timeoutMs: 15_000 });
}

export async function fetchThreadRaw(board: string, num: number): Promise<RawThreadResponse> {
  return fetchJson<RawThreadResponse>(`/${encodeURIComponent(board)}/res/${num}.json`, { timeoutMs: 20_000 });
}

/* ---------- Капча и постинг ---------- */

export async function captchaRequestId(board: string, thread: number): Promise<RawCaptchaIdResponse> {
  const qs = new URLSearchParams();
  if (board) qs.set('board', board);
  if (thread > 0) qs.set('thread', String(thread));
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return fetchJson<RawCaptchaIdResponse>(`/api/captcha/emoji/id${suffix}`, {
    timeoutMs: 12_000,
    headers: { Referer: `${DVACH_ORIGIN}/` },
  });
}

export async function captchaShow(id: string): Promise<CaptchaStepResponse> {
  return fetchJson<CaptchaStepResponse>(`/api/captcha/emoji/show?id=${encodeURIComponent(id)}`, {
    timeoutMs: 12_000,
    headers: { Referer: `${DVACH_ORIGIN}/` },
  });
}

export async function captchaClick(tokenId: string, emojiNumber: number): Promise<CaptchaStepResponse> {
  return fetchJson<CaptchaStepResponse>('/api/captcha/emoji/click', {
    method: 'POST',
    timeoutMs: 12_000,
    headers: {
      'Content-Type': 'application/json',
      Origin: DVACH_ORIGIN,
      Referer: `${DVACH_ORIGIN}/`,
    },
    body: JSON.stringify({ captchaTokenID: tokenId, emojiNumber }),
  });
}

export async function postToDvach(form: FormData, board: string, thread: number): Promise<RawPostingResponse> {
  const referer = thread > 0 ? `${DVACH_ORIGIN}/${board}/res/${thread}.html` : `${DVACH_ORIGIN}/${board}/`;
  const res = await upstreamFetch('/user/posting?nc=1', {
    method: 'POST',
    timeoutMs: 60_000,
    headers: {
      Referer: referer,
      Origin: DVACH_ORIGIN,
      Accept: 'application/json, text/javascript, */*; q=0.01',
    },
    body: form,
  });
  const text = await res.text();
  try {
    return JSON.parse(text) as RawPostingResponse;
  } catch {
    throw new UpstreamError(`Сервер постинга вернул не JSON (${res.status})`, res.status);
  }
}

export type { CaptchaNewResponse };
