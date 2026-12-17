export type SortKey = 'hot' | 'new' | 'discussed';

export interface BoardDto {
  id: string;
  name: string;
  category: string;
  infoOuter: string;
  /** Доска для взрослых (18+) — скрывается SFW-фильтром */
  nsfw: boolean;
  /** Участвует в агрегированной ленте */
  inFeed: boolean;
  enablePosting: boolean;
  enableSubject: boolean;
  enableNames: boolean;
  enableSage: boolean;
  enableThreadTags: boolean;
  enableOekaki: boolean;
  enableLikes: boolean;
  defaultName: string;
  maxComment: number;
  /** КБ */
  maxFilesSize: number;
  threadsPerPage: number;
  maxPages: number;
  fileTypes: string[];
  tags: string[];
  /** На vg/tv теги обязательны */
  requireTags: boolean;
  /** На news обязательна тема */
  requireSubject: boolean;
}

export type FileKind = 'image' | 'video' | 'sticker' | 'other';

export interface FileDto {
  kind: FileKind;
  /** Путь на дваче (например /b/src/123/abc.jpg) или абсолютный URL */
  path: string;
  /** Путь к превью (или пустая строка) */
  thumb: string;
  width: number;
  height: number;
  /** КБ */
  size: number;
  name: string;
  displayname?: string;
  duration?: string;
  type: number;
}

export interface PostDto {
  num: number;
  parent: number;
  board: string;
  timestamp: number;
  date: string;
  name?: string;
  trip?: string;
  subject?: string;
  html: string;
  files: FileDto[];
  views?: number;
  sticky?: boolean;
  closed?: boolean;
  banned?: boolean;
  isOp?: boolean;
}

export interface ThreadDto {
  board: string;
  boardName: string;
  boardNsfw: boolean;
  num: number;
  subject: string;
  op: PostDto;
  /** Всего постов в треде, включая ОП */
  postsCount: number;
  /** Последние ответы (для превью в ленте) */
  lastPosts: PostDto[];
  timestamp: number;
  lasthit: number;
  views: number;
  sticky: boolean;
  filesCount: number;
}

export interface ThreadPageDto extends ThreadDto {
  boardInfo: BoardDto;
  /** Ответы (без ОП) */
  posts: PostDto[];
  uniquePosters: number;
  isClosed: boolean;
  /** Всего постов на сервере (может быть больше, чем пришло) */
  totalPosts: number;
  /** Тред оказался слишком длинным и показан не целиком */
  truncated: boolean;
}

export interface FeedResponse {
  items: ThreadDto[];
  total: number;
  offset: number;
  limit: number;
  hasMore: boolean;
  updatedAt: number;
}

export interface BoardsResponse {
  boards: BoardDto[];
}

export interface ThreadResponse {
  thread: ThreadPageDto;
}

export interface ApiErrorBody {
  error: string;
  code?: string;
}

export interface CaptchaNewResponse {
  ok: boolean;
  /** 1 — капча требуется, 2 — пасскод (не требуется), 3 — капча отключена, и т.п. */
  result?: number;
  id?: string;
  image?: string;
  keyboard?: string[];
  challenge?: CaptchaChallenge;
  error?: string;
}

export interface CaptchaChallenge {
  hash: string;
  limit: number;
  template: string;
}

export interface CaptchaStepResponse {
  ok?: boolean;
  image?: string;
  keyboard?: string[];
  success?: string;
  error?: string;
}

export interface PostApiResponse {
  result: number;
  num?: number | null;
  thread?: number | null;
  error?: { code: number; message: string };
  message?: string;
}
