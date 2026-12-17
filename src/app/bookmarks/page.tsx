import type { Metadata } from 'next';
import { BookmarksView } from '@/components/BookmarksView';

export const metadata: Metadata = {
  title: 'Закладки',
  description: 'Сохранённые треды Двача — только в вашем браузере.',
};

export default function BookmarksPage() {
  return <BookmarksView />;
}
