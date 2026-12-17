import crypto from 'node:crypto';
import type { CaptchaChallenge } from '../types';

/**
 * Двач просит доказать «работу»: найти i из [0, limit), для которого
 * sha512(template.replace('%d', i)) === hash. Возвращает i или null.
 */
export function solveChallenge(input: unknown): number | null {
  if (!input || typeof input !== 'object') return null;
  const { hash, limit, template } = input as Partial<CaptchaChallenge>;
  if (typeof hash !== 'string' || typeof template !== 'string' || typeof limit !== 'number') return null;
  if (!Number.isFinite(limit) || limit <= 0 || limit > 200_000) return null;
  if (!/^[0-9a-f]{128}$/i.test(hash) || template.length > 500 || !template.includes('%d')) return null;

  const target = hash.toLowerCase();
  const max = Math.floor(limit);
  for (let i = 0; i < max; i++) {
    const s = template.replace('%d', String(i));
    const digest = crypto.createHash('sha512').update(s, 'utf8').digest('hex');
    if (digest === target) return i;
  }
  return null;
}
