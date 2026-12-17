'use client';

import type { ReactNode } from 'react';
import { RightSidebar } from '@/components/RightSidebar';
import { LeftSidebar, MobileNav } from '@/components/Sidebar';

/** Каркас приложения в стиле X: левая навигация, центральная колонка, правая панель */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[1280px]">
      <LeftSidebar />
      <div className="flex min-w-0 flex-1 justify-center xl:justify-start">
        <main className="min-h-dvh w-full min-w-0 max-w-[600px] border-line pb-20 md:border-x md:pb-0">
          {children}
        </main>
        <RightSidebar />
      </div>
      <MobileNav />
    </div>
  );
}
