import sanitizeHtml from 'sanitize-html';
import { DVACH_ORIGIN } from './config';

const ALLOWED_TAGS = [
  'p',
  'br',
  'a',
  'span',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'strike',
  'code',
  'pre',
  'blockquote',
  'ul',
  'ol',
  'li',
  'sub',
  'sup',
  'h1',
  'h2',
  'h3',
  'h4',
  'hr',
];

/** Ссылка на пост двача: /b/res/123.html#456 или /b/res/123.html */
const REPLY_HREF_RE = /^\/([a-z0-9]+)\/res\/(\d+)\.html(?:#(\d+))?\/?$/i;

function rewriteAnchor(attribs: Record<string, string>): {
  tagName: string;
  attribs: Record<string, string>;
} {
  const href = (attribs.href || '').trim();

  const reply = href.match(REPLY_HREF_RE);
  if (reply) {
    const [, board, thread, num] = reply;
    const target = `/${board}/res/${thread}${num ? `#p${num}` : ''}`;
    return { tagName: 'a', attribs: { href: target, class: 'post-ref' } };
  }

  if (href.startsWith('/')) {
    return {
      tagName: 'a',
      attribs: {
        href: `${DVACH_ORIGIN}${href}`,
        target: '_blank',
        rel: 'nofollow ugc noopener noreferrer',
        class: 'ext-link',
      },
    };
  }

  if (/^https?:\/\//i.test(href)) {
    return {
      tagName: 'a',
      attribs: {
        href,
        target: '_blank',
        rel: 'nofollow ugc noopener noreferrer',
        class: 'ext-link',
      },
    };
  }

  // Всё остальное (javascript:, data:, относительные ссылки без слэша и т.п.) — оставляем только текст
  return { tagName: 'span', attribs: {} };
}

/**
 * Очищает HTML комментария двача: убирает опасные теги/атрибуты,
 * переписывает внутренние ссылки на посты в маршруты приложения,
 * внешние ссылки открывает в новой вкладке.
 */
export function sanitizeComment(html: string): string {
  if (!html) return '';
  return sanitizeHtml(html, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: {
      a: ['href', 'target', 'rel', 'class'],
      span: ['class'],
    },
    allowedClasses: {
      a: ['post-ref', 'ext-link'],
      span: ['spoiler', 'unkfunc', 'u', 's'],
    },
    allowedSchemes: ['http', 'https'],
    allowProtocolRelative: false,
    disallowedTagsMode: 'discard',
    transformTags: {
      a: (_tagName, attribs) => rewriteAnchor(attribs),
    },
  });
}

/** Грубое превращение HTML в плоский текст (для поиска, метаданных и закладок). */
export function stripHtml(html: string): string {
  return (html || '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/(p|div|li|blockquote|h[1-6])>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#(?:x27|39);/gi, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex: string) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : '';
    })
    .replace(/&#(\d+);/g, (_m, dec: string) => {
      const code = parseInt(dec, 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : '';
    })
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Безопасный ли путь для проксирования медиа (защита от SSRF и обхода каталогов). */
export function isSafeMediaPath(p: string): boolean {
  if (!p || p.length > 600 || !p.startsWith('/')) return false;
  if (p.includes('..') || p.includes('//') || p.includes('\\') || /[\s"'<>]/.test(p)) return false;
  return /^\/(?:[a-z0-9_-]+\/(?:src|thumb|icon|emoji)\/|sticker|stickers|ololo|emoji|banners|static\/media\/)/i.test(p);
}
