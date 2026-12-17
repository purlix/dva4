import { NextRequest, NextResponse } from 'next/server';
import { captchaRequestId, captchaShow } from '@/lib/dvach/client';
import type { CaptchaNewResponse } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const boardRaw = (sp.get('board') || '').trim().toLowerCase();
  const board = /^[a-z0-9]{1,16}$/.test(boardRaw) ? boardRaw : '';
  const threadRaw = Number.parseInt(sp.get('thread') || '0', 10);
  const thread = board && Number.isInteger(threadRaw) && threadRaw > 0 && threadRaw < 1e12 ? threadRaw : 0;

  try {
    const cap = await captchaRequestId(board, thread);
    const extra = cap as typeof cap & { warning?: string; banned?: string };
    if (extra.warning || extra.banned) {
      return NextResponse.json<CaptchaNewResponse>({
        ok: false,
        error: extra.warning || extra.banned,
      });
    }

    const result = typeof cap.result === 'number' ? cap.result : 0;
    if (result !== 1) {
      // 2 — пасскод (капча не нужна), 3 — капча отключена, 0/4 — таймаут/ошибка
      return NextResponse.json<CaptchaNewResponse>({ ok: result === 2 || result === 3, result });
    }
    if (!cap.id) {
      return NextResponse.json<CaptchaNewResponse>({ ok: false, error: 'Капча не выдана. Попробуйте ещё раз.' });
    }

    const show = await captchaShow(cap.id);
    if (!show.image || !Array.isArray(show.keyboard) || show.keyboard.length === 0) {
      return NextResponse.json<CaptchaNewResponse>({ ok: false, error: 'Не удалось загрузить картинку капчи.' });
    }

    return NextResponse.json<CaptchaNewResponse>({
      ok: true,
      result: 1,
      id: cap.id,
      image: show.image,
      keyboard: show.keyboard,
      challenge: cap.challenge,
    });
  } catch {
    return NextResponse.json<CaptchaNewResponse>(
      { ok: false, error: 'Сервис капчи недоступен. Попробуйте ещё раз через минуту.' },
      { status: 502 },
    );
  }
}
