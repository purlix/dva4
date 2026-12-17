import { getBoards, getIndexThreads } from './cache';

/** Прогревает кэш ленты после старта сервера, чтобы первая загрузка была быстрой */
export async function warmUp(): Promise<void> {
  try {
    const boards = await getBoards();
    const targets = boards.filter((b) => b.inFeed && !b.nsfw);
    await Promise.all(targets.map((b) => getIndexThreads(b)));
  } catch {
    // прогрев необязателен — молча игнорируем ошибки
  }
}
