import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { LoadError } from '@/components/LoadError';
import { ThreadView } from '@/components/ThreadView';
import { getThreadPage, NotFoundError } from '@/lib/dvach/cache';
import { stripHtml } from '@/lib/dvach/sanitize';

export const dynamic = 'force-dynamic';

const loadThread = cache(getThreadPage);

interface ThreadPageProps {
  params: Promise<{ board: string; num: string }>;
}

function parseParams(rawBoard: string, rawNum: string): { board: string; num: number } | null {
  const board = (rawBoard || '').toLowerCase();
  const num = Number.parseInt(rawNum || '', 10);
  if (!/^[a-z0-9]{1,16}$/.test(board) || !Number.isInteger(num) || num <= 0 || String(num) !== rawNum) {
    return null;
  }
  return { board, num };
}

export async function generateMetadata({ params }: ThreadPageProps): Promise<Metadata> {
  const { board: rawBoard, num: rawNum } = await params;
  const parsed = parseParams(rawBoard, rawNum);
  if (!parsed) return { title: 'Тред не найден' };

  try {
    const thread = await loadThread(parsed.board, parsed.num);
    const description = stripHtml(thread.op.html).slice(0, 160);
    return {
      title: thread.subject,
      description:
        description ||
        `Тред №${thread.num} на доске /${thread.board}/ — читайте и отвечайте анонимно в dva4.`,
    };
  } catch {
    return { title: 'Тред' };
  }
}

export default async function ThreadPage({ params }: ThreadPageProps) {
  const { board: rawBoard, num: rawNum } = await params;
  const parsed = parseParams(rawBoard, rawNum);
  if (!parsed) notFound();

  try {
    const thread = await loadThread(parsed.board, parsed.num);
    return <ThreadView key={`${parsed.board}-${parsed.num}`} initialThread={thread} />;
  } catch (e) {
    if (e instanceof NotFoundError) notFound();
    return (
      <LoadError
        title="Не удалось загрузить тред"
        text="Двач не отвечает или тред был удалён. Попробуйте обновить страницу через минуту."
        retryHref={`/${parsed.board}/res/${parsed.num}`}
      />
    );
  }
}
