import { NextRequest, NextResponse } from 'next/server';
import { DVACH_ORIGIN, DVACH_UA } from '@/lib/dvach/config';
import { isSafeMediaPath } from '@/lib/dvach/sanitize';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams.get('p') || '';
  if (!isSafeMediaPath(p)) {
    return new NextResponse('Некорректный путь к файлу', { status: 400 });
  }

  const range = req.headers.get('range');
  try {
    const upstream = await fetch(`${DVACH_ORIGIN}${p}`, {
      headers: {
        'User-Agent': DVACH_UA,
        Referer: `${DVACH_ORIGIN}/`,
        Accept: '*/*',
        ...(range ? { Range: range } : {}),
      },
      signal: AbortSignal.timeout(25_000),
      cache: 'no-store',
    });

    if (!upstream.ok && upstream.status !== 206) {
      return new NextResponse('Файл недоступен', { status: upstream.status === 404 ? 404 : 502 });
    }

    const headers = new Headers();
    const upstreamType = (upstream.headers.get('content-type') || '').toLowerCase();
    // Отдаём только безопасные медиа-типы: HTML/SVG с того же origin не должны исполняться в браузере
    const safeType = /^(?:image\/(?:jpeg|png|gif|webp|apng|bmp)|video\/|audio\/|application\/octet-stream)/.test(upstreamType)
      ? upstreamType
      : 'application/octet-stream';
    headers.set('Content-Type', safeType);
    headers.set('X-Content-Type-Options', 'nosniff');
    headers.set('Content-Security-Policy', "default-src 'none'; sandbox");
    headers.set('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
    const len = upstream.headers.get('content-length');
    if (len) headers.set('Content-Length', len);
    const contentRange = upstream.headers.get('content-range');
    if (contentRange) headers.set('Content-Range', contentRange);
    headers.set('Accept-Ranges', upstream.headers.get('accept-ranges') || 'bytes');

    return new NextResponse(upstream.body, { status: upstream.status, headers });
  } catch {
    return new NextResponse('Файл не загрузился', { status: 504 });
  }
}
