import { NextRequest, NextResponse } from 'next/server';
import { buildFeed } from '@/lib/dvach/feed';
import type { SortKey } from '@/lib/types';

export const dynamic = 'force-dynamic';

function parseSort(value: string | null): SortKey {
  if (value === 'new' || value === 'discussed') return value;
  return 'hot';
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const sort = parseSort(sp.get('sort'));
  const sfw = sp.get('sfw') !== '0';
  const boards = (sp.get('boards') || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter((s) => /^[a-z0-9]+$/.test(s))
    .slice(0, 12);
  const q = (sp.get('q') || '').trim().slice(0, 100);
  const limitRaw = Number.parseInt(sp.get('limit') || '24', 10);
  const offsetRaw = Number.parseInt(sp.get('offset') || '0', 10);
  const limit = Math.min(Math.max(Number.isFinite(limitRaw) ? limitRaw : 24, 1), 50);
  const offset = Math.min(Math.max(Number.isFinite(offsetRaw) ? offsetRaw : 0, 0), 5000);

  try {
    const data = await buildFeed({ sort, sfw, boards, q, limit, offset });
    return NextResponse.json(data, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json(
      { error: 'Не удалось загрузить ленту. Двач не отвечает — попробуйте чуть позже.' },
      { status: 502 },
    );
  }
}
