import { Suspense } from 'react';
import { FeedSkeleton } from '@/components/feed/FeedList';
import { HomeView } from '@/components/HomeView';

export default function HomePage() {
  return (
    <Suspense fallback={<FeedSkeleton count={6} />}>
      <HomeView />
    </Suspense>
  );
}
