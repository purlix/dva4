/** Базовый адрес API двача. Можно переопределить через DVACH_ORIGIN (например, https://2ch.hk). */
export const DVACH_ORIGIN = (process.env.DVACH_ORIGIN || 'https://2ch.org').replace(/\/+$/, '');

export const DVACH_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

export const SITE_NAME = 'Двач Лента';
export const SITE_TAGLINE = 'Двач, каким он должен быть';
export const SITE_DESCRIPTION =
  'Дружелюбная лента Двача: читайте треды как твиты, отвечайте анонимно, без лишнего шума и рекламы. Неофициальный клиент 2ch.';

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');

/** TTL кэшей на сервере, мс */
export const CACHE_TTL = {
  boards: 30 * 60 * 1000,
  index: 2 * 60 * 1000,
  catalog: 2 * 60 * 1000,
};
