import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { BoardView } from '@/components/BoardView';
import { LoadError } from '@/components/LoadError';
import { getBoards } from '@/lib/dvach/cache';
import type { BoardDto } from '@/lib/types';

export const dynamic = 'force-dynamic';

const loadBoards = cache(getBoards);

interface BoardPageProps {
  params: Promise<{ board: string }>;
}

interface BoardLookup {
  board: BoardDto | null;
  failed: boolean;
}

async function resolveBoard(raw: string): Promise<BoardLookup> {
  const id = (raw || '').toLowerCase();
  if (!/^[a-z0-9]{1,16}$/.test(id)) return { board: null, failed: false };
  try {
    const boards = await loadBoards();
    return { board: boards.find((b) => b.id === id) ?? null, failed: false };
  } catch {
    return { board: null, failed: true };
  }
}

export async function generateMetadata({ params }: BoardPageProps): Promise<Metadata> {
  const { board } = await params;
  const lookup = await resolveBoard(board);
  if (!lookup.board) return { title: 'Доска не найдена' };
  return {
    title: `/${lookup.board.id}/ ${lookup.board.name}`,
    description:
      lookup.board.infoOuter ||
      `Активные треды доски «${lookup.board.name}» на Дваче — в дружелюбной ленте dva4.`,
  };
}

export default async function BoardPage({ params }: BoardPageProps) {
  const { board: raw } = await params;
  const lookup = await resolveBoard(raw);

  if (lookup.failed) {
    return (
      <LoadError
        title="Не удалось загрузить доску"
        text="Двач не отвечает или вернул ошибку. Попробуйте ещё раз через минуту."
        retryHref={`/${(raw || '').toLowerCase()}`}
      />
    );
  }

  if (!lookup.board) notFound();

  return <BoardView board={lookup.board} />;
}
