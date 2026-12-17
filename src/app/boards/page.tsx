import type { Metadata } from 'next';
import { BoardsDirectory } from '@/components/BoardsDirectory';
import { LoadError } from '@/components/LoadError';
import { getBoards } from '@/lib/dvach/cache';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Все доски',
  description: 'Полный список досок Двача: тематические, игровые, творческие и пользовательские. С SFW-фильтром по умолчанию.',
};

export default async function BoardsPage() {
  try {
    const boards = await getBoards();
    return <BoardsDirectory boards={boards} />;
  } catch {
    return (
      <LoadError
        title="Не удалось загрузить доски"
        text="Двач не отвечает или вернул ошибку. Попробуйте ещё раз через минуту."
        retryHref="/boards"
      />
    );
  }
}
