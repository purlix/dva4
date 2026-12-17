import { NextRequest, NextResponse } from 'next/server';
import { getThreadPage, NotFoundError } from '@/lib/dvach/cache';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const board = (sp.get('board') || '').trim().toLowerCase();
  const num = Number.parseInt(sp.get('num') || '', 10);

  if (!/^[a-z0-9]+$/.test(board) || !Number.isInteger(num) || num <= 0) {
    return NextResponse.json({ error: 'Некорректный запрос.' }, { status: 400 });
  }

  try {
    const thread = await getThreadPage(board, num);
    return NextResponse.json({ thread }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    if (e instanceof NotFoundError) {
      return NextResponse.json({ error: e.message }, { status: 404 });
    }
    return NextResponse.json(
      { error: 'Не удалось загрузить тред. Двач не отвечает — попробуйте ещё раз.' },
      { status: 502 },
    );
  }
}
