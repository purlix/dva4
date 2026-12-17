'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { CaptchaChallenge, CaptchaNewResponse, CaptchaStepResponse } from '@/lib/types';

export type CaptchaState =
  | { status: 'loading' }
  | {
      status: 'ready';
      tokenId: string;
      image: string;
      keyboard: string[];
      selected: string[];
      challenge?: CaptchaChallenge;
    }
  | { status: 'solved'; captchaId: string; challenge?: CaptchaChallenge }
  | { status: 'notrequired' }
  | { status: 'error'; message: string };

export interface CaptchaSubmission {
  ready: boolean;
  captchaType: 'emoji_captcha' | 'nocaptcha';
  captchaId: string;
  challenge?: CaptchaChallenge;
}

/** Автообновление капчи, пока пользователь не начал её решать (секунды) */
const READY_TTL = 240;

/**
 * Хук эмодзи-капчи Двача: получает картинку и клавиатуру через наш прокси,
 * отправляет клики и возвращает токен для постинга.
 */
export function useCaptcha(boardId: string, thread: number) {
  const [state, setState] = useState<CaptchaState>({ status: 'loading' });
  const [busy, setBusy] = useState(false);
  const requestSeq = useRef(0);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const reload = useCallback(async () => {
    const seq = ++requestSeq.current;
    setBusy(false);
    setState({ status: 'loading' });

    const qs = new URLSearchParams();
    qs.set('board', boardId);
    if (thread > 0) qs.set('thread', String(thread));

    try {
      const res = await fetch(`/api/captcha/new?${qs.toString()}`, { cache: 'no-store' });
      const data = (await res.json().catch(() => null)) as CaptchaNewResponse | null;
      if (!mounted.current || seq !== requestSeq.current) return;

      if (!data) {
        setState({ status: 'error', message: 'Сервис капчи не ответил. Попробуйте ещё раз.' });
        return;
      }

      if (data.ok && data.result === 1 && data.id && data.image && Array.isArray(data.keyboard) && data.keyboard.length) {
        setState({
          status: 'ready',
          tokenId: data.id,
          image: data.image,
          keyboard: data.keyboard,
          selected: [],
          challenge: data.challenge,
        });
        return;
      }

      if (data.ok && (data.result === 2 || data.result === 3)) {
        setState({ status: 'notrequired' });
        return;
      }

      if (typeof data.result === 'number' && (data.result === 0 || data.result === 4 || data.result === -1)) {
        setState({ status: 'error', message: 'Сессия капчи истекла. Нажмите «Обновить».' });
        return;
      }

      setState({ status: 'error', message: data.error || 'Не удалось загрузить капчу. Нажмите «Обновить».' });
    } catch {
      if (!mounted.current || seq !== requestSeq.current) return;
      setState({ status: 'error', message: 'Сервис капчи недоступен. Проверьте соединение и обновите капчу.' });
    }
  }, [boardId, thread]);

  useEffect(() => {
    void reload();
  }, [reload]);

  // Пока капча просто ждёт клика — периодически обновляем её, чтобы токен не протух
  useEffect(() => {
    if (state.status !== 'ready') return;
    const timer = window.setTimeout(() => {
      void reload();
    }, READY_TTL * 1000);
    return () => window.clearTimeout(timer);
  }, [state.status, reload]);

  const click = useCallback(
    async (emojiNumber: number) => {
      if (busy) return;
      const cur = state;
      if (cur.status !== 'ready') return;
      if (emojiNumber < 0 || emojiNumber >= cur.keyboard.length) return;

      const clickedIcon = cur.keyboard[emojiNumber];
      const seq = requestSeq.current;
      setBusy(true);

      try {
        const res = await fetch('/api/captcha/click', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ captchaTokenID: cur.tokenId, emojiNumber }),
          cache: 'no-store',
        });
        const data = (await res.json().catch(() => null)) as CaptchaStepResponse | null;
        if (!mounted.current || seq !== requestSeq.current) return;

        if (data && typeof data.success === 'string' && data.success.length > 0) {
          setState({ status: 'solved', captchaId: data.success, challenge: cur.challenge });
          return;
        }
        if (data && data.image && Array.isArray(data.keyboard) && data.keyboard.length > 0) {
          setState({
            status: 'ready',
            tokenId: cur.tokenId,
            image: data.image,
            keyboard: data.keyboard,
            selected: [...cur.selected, clickedIcon],
            challenge: cur.challenge,
          });
          return;
        }
        setState({
          status: 'error',
          message: (data && data.error) || 'Капча не ответила. Нажмите «Обновить» и попробуйте ещё раз.',
        });
      } catch {
        if (!mounted.current || seq !== requestSeq.current) return;
        setState({ status: 'error', message: 'Ошибка сети при проверке капчи. Обновите её и попробуйте ещё раз.' });
      } finally {
        if (mounted.current) setBusy(false);
      }
    },
    [busy, state],
  );

  const getSubmission = useCallback((): CaptchaSubmission => {
    if (state.status === 'solved') {
      return {
        ready: true,
        captchaType: 'emoji_captcha',
        captchaId: state.captchaId,
        challenge: state.challenge,
      };
    }
    if (state.status === 'notrequired') {
      return { ready: true, captchaType: 'nocaptcha', captchaId: '' };
    }
    return { ready: false, captchaType: 'emoji_captcha', captchaId: '' };
  }, [state]);

  return { state, busy, reload, click, getSubmission };
}
