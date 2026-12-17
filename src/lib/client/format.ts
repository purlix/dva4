/** Форматирование дат, чисел и прочих мелочей для интерфейса */

export function timeAgo(tsSeconds: number, nowMs: number = Date.now()): string {
  if (!tsSeconds) return '';
  const diff = Math.max(0, Math.floor(nowMs / 1000 - tsSeconds));
  if (diff < 60) return 'только что';
  if (diff < 3600) return `${Math.floor(diff / 60)} мин`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} ч`;
  if (diff < 172800) return 'вчера';
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)} дн`;
  const d = new Date(tsSeconds * 1000);
  const now = new Date(nowMs);
  const sameYear = d.getFullYear() === now.getFullYear();
  try {
    return d.toLocaleDateString('ru-RU', sameYear ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return d.toLocaleDateString();
  }
}

export function formatCount(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return '0';
  if (n >= 1_000_000) {
    const v = n / 1_000_000;
    const s = v >= 100 ? String(Math.round(v)) : v.toFixed(1).replace('.', ',').replace(',0', '');
    return `${s} млн`;
  }
  if (n >= 10_000) {
    const v = n / 1000;
    const s = v >= 100 ? String(Math.round(v)) : v.toFixed(1).replace('.', ',').replace(',0', '');
    return `${s} тыс.`;
  }
  return String(n);
}

export function plural(n: number, one: string, few: string, many: string): string {
  const abs = Math.abs(n) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return many;
  if (last > 1 && last < 5) return few;
  if (last === 1) return one;
  return many;
}

export function repliesLabel(n: number): string {
  return `${formatCount(n)} ${plural(n, 'ответ', 'ответа', 'ответов')}`;
}

/** Медиа-URL: относительные пути двача идут через наш прокси /api/media */
export function mediaUrl(path: string | null | undefined): string {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) return path;
  if (path.startsWith('/api/media') || path.startsWith('/')) {
    if (path.startsWith('/api/media')) return path;
    return `/api/media?p=${encodeURIComponent(path)}`;
  }
  return path;
}

export function hashHue(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h % 360;
}

/** Градиент аватара доски */
export function boardGradient(boardId: string): string {
  const hue = hashHue(boardId);
  const hue2 = (hue + 42) % 360;
  return `linear-gradient(135deg, hsl(${hue} 72% 46%), hsl(${hue2} 78% 36%))`;
}

/** Градиент аватара анонима (по номеру поста) */
export function anonGradient(num: number): string {
  const hue = (num * 47 + 210) % 360;
  const hue2 = (hue + 48) % 360;
  return `linear-gradient(135deg, hsl(${hue} 55% 42%), hsl(${hue2} 60% 30%))`;
}

export function boardAvatarText(boardId: string): string {
  return boardId.length <= 2 ? boardId : boardId.slice(0, 2);
}

/** Базовый адрес Двача для внешних ссылок в браузере */
export const PUBLIC_DVACH_ORIGIN = 'https://2ch.org';

export function dvachThreadUrl(board: string, num: number): string {
  return `${PUBLIC_DVACH_ORIGIN}/${board}/res/${num}.html`;
}

/** Полная дата и время поста: «16 дек. 2026 г., 14:32» */
export function fullDate(tsSeconds: number): string {
  if (!tsSeconds) return '';
  const d = new Date(tsSeconds * 1000);
  try {
    return d.toLocaleString('ru-RU', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return d.toLocaleString();
  }
}

/** Время поста: сегодня — часы:минуты, иначе дата */
export function postTime(tsSeconds: number, nowMs: number = Date.now()): string {
  if (!tsSeconds) return '';
  const d = new Date(tsSeconds * 1000);
  const now = new Date(nowMs);
  try {
    if (d.toDateString() === now.toDateString()) {
      return d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    }
    return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
  } catch {
    return d.toLocaleDateString();
  }
}

/** Безопасное превращение HTML в плоский текст на клиенте (без серверных зависимостей) */
export function htmlToPlain(html: string): string {
  return (html || '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/(p|div|li|blockquote|h[1-6])>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#(?:x27|39);/gi, "'")
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

export function truncateText(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max).trimEnd()}…`;
}
