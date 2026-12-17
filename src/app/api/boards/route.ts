import { NextResponse } from 'next/server';
import { getBoards } from '@/lib/dvach/cache';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const boards = await getBoards();
    return NextResponse.json({ boards }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ error: 'Не удалось получить список досок.' }, { status: 502 });
  }
}
