import { NextRequest, NextResponse } from 'next/server';
import { captchaClick } from '@/lib/dvach/client';
import type { CaptchaStepResponse } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json<CaptchaStepResponse>({ ok: false, error: 'Некорректный запрос.' }, { status: 400 });
  }

  const { captchaTokenID, emojiNumber } = (body || {}) as { captchaTokenID?: unknown; emojiNumber?: unknown };
  if (
    typeof captchaTokenID !== 'string' ||
    captchaTokenID.length < 10 ||
    captchaTokenID.length > 4000 ||
    typeof emojiNumber !== 'number' ||
    !Number.isInteger(emojiNumber) ||
    emojiNumber < 0 ||
    emojiNumber > 32
  ) {
    return NextResponse.json<CaptchaStepResponse>({ ok: false, error: 'Некорректный запрос.' }, { status: 400 });
  }

  try {
    const step = await captchaClick(captchaTokenID, emojiNumber);
    if (typeof step.success === 'string' && step.success.length > 0) {
      return NextResponse.json({ ok: true, success: step.success });
    }
    if (step.image && Array.isArray(step.keyboard) && step.keyboard.length > 0) {
      return NextResponse.json({ ok: true, image: step.image, keyboard: step.keyboard });
    }
    return NextResponse.json<CaptchaStepResponse>(
      { ok: false, error: 'Капча не ответила. Нажмите «Обновить».' },
      { status: 502 },
    );
  } catch {
    return NextResponse.json<CaptchaStepResponse>(
      { ok: false, error: 'Сервис капчи недоступен. Попробуйте ещё раз.' },
      { status: 502 },
    );
  }
}
