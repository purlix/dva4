import { NextRequest, NextResponse } from 'next/server';
import { postToDvach, UpstreamError } from '@/lib/dvach/client';
import { solveChallenge } from '@/lib/dvach/challenge';
import { friendlyPostError } from '@/lib/dvach/errors';
import type { PostApiResponse } from '@/lib/types';

export const runtime = 'nodejs';
export const maxDuration = 60;

function fail(status: number, code: number, message: string) {
  return NextResponse.json<PostApiResponse>({ result: 0, error: { code, message } }, { status });
}

export async function POST(req: NextRequest) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return fail(400, 0, 'Некорректный запрос.');
  }

  const board = String(form.get('board') || '').trim().toLowerCase();
  const threadRaw = String(form.get('thread') || '0').trim();
  const comment = String(form.get('comment') ?? '');
  const email = String(form.get('email') ?? '').trim();
  const name = String(form.get('name') ?? '').trim();
  const subject = String(form.get('subject') ?? '').trim();
  const tags = String(form.get('tags') ?? '').trim();
  const captchaTypeRaw = String(form.get('captchaType') || 'emoji_captcha');
  const captchaId = String(form.get('captchaId') || '');
  const challengeRaw = String(form.get('challenge') || '');

  if (!/^[a-z0-9]{1,16}$/.test(board)) return fail(400, 0, 'Некорректная доска.');
  if (!/^\d{1,12}$/.test(threadRaw)) return fail(400, 0, 'Некорректный номер треда.');
  const thread = Number(threadRaw) || 0;

  if (comment.length > 30000) return fail(400, -9, 'Слишком длинное сообщение.');
  if (email.length > 200 || name.length > 200 || subject.length > 500 || tags.length > 500) {
    return fail(400, 0, 'Слишком длинное поле.');
  }

  const captchaType = captchaTypeRaw === 'nocaptcha' ? 'nocaptcha' : 'emoji_captcha';
  if (captchaType === 'emoji_captcha' && !captchaId) {
    return fail(400, -5, 'Капча не пройдена.');
  }

  const out = new FormData();
  out.append('task', 'post');
  out.append('board', board);
  out.append('thread', String(thread));
  out.append('captcha_type', captchaType);
  if (captchaType === 'emoji_captcha') out.append('emoji_captcha_id', captchaId);
  out.append('comment', comment);
  out.append('usercode', '');
  out.append('code', '');
  out.append('email', email);
  if (name) out.append('name', name);
  if (subject) out.append('subject', subject);
  if (tags) out.append('tags', tags);
  if (form.get('sage') === '1') out.append('sage', 'on');
  if (form.get('op_mark') === '1') out.append('op_mark', '1');

  // Доказательство работы для двача: sha512(template с подставленным i) === hash
  if (challengeRaw) {
    try {
      const idx = solveChallenge(JSON.parse(challengeRaw));
      if (idx !== null) out.append('2ch_challenge', String(idx));
    } catch {
      /* нет челленджа — отправляем без него */
    }
  }

  const rawFiles = form.getAll('files');
  const files = rawFiles.filter(
    (f): f is File => typeof f === 'object' && f !== null && typeof (f as File).arrayBuffer === 'function' && (f as File).size > 0,
  );
  if (files.length > 8) return fail(400, -13, 'Слишком много файлов.');
  if (files.some((f) => f.size > 60 * 1024 * 1024)) return fail(400, -12, 'Файл слишком большой.');
  for (const f of files) {
    out.append('file[]', f, f.name || 'file');
  }

  try {
    const raw = await postToDvach(out, board, thread);
    if (raw.result === 1) {
      const num = typeof raw.num === 'number' && raw.num > 0 ? raw.num : null;
      const newThread = typeof raw.thread === 'number' && raw.thread > 0 ? raw.thread : null;
      return NextResponse.json<PostApiResponse>({ result: 1, num, thread: newThread });
    }
    const code = raw.error?.code;
    const message = friendlyPostError(code, raw.error?.message);
    return NextResponse.json<PostApiResponse>({
      result: 0,
      error: { code: typeof code === 'number' ? code : 0, message },
      message: raw.error?.message,
    });
  } catch (e) {
    if (e instanceof UpstreamError) {
      return fail(504, 0, 'Двач не ответил вовремя. Пост мог не отправиться — проверьте тред перед повтором.');
    }
    return fail(502, 0, 'Не удалось отправить сообщение. Попробуйте ещё раз.');
  }
}
