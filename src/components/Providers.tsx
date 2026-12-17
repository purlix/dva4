'use client';

import type { ReactNode } from 'react';
import { AppShell } from '@/components/AppShell';
import { BookmarksProvider } from '@/lib/client/bookmarks';
import { ComposerProvider } from '@/lib/client/composer';
import { SettingsProvider } from '@/lib/client/settings';
import { ToastProvider } from '@/lib/client/toast';

/** Провайдеры клиентского состояния: настройки, закладки, тосты, композер */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <SettingsProvider>
      <BookmarksProvider>
        <ToastProvider>
          <ComposerProvider>
            <AppShell>{children}</AppShell>
          </ComposerProvider>
        </ToastProvider>
      </BookmarksProvider>
    </SettingsProvider>
  );
}
