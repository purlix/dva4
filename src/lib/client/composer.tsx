'use client';

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { NewThreadModal } from '@/components/composer/NewThreadModal';

interface ComposerContextValue {
  /** Открыть окно создания нового треда (опционально — сразу на нужной доске) */
  openComposer: (boardId?: string) => void;
}

const ComposerContext = createContext<ComposerContextValue | null>(null);

export function ComposerProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ open: boolean; boardId?: string; seq: number }>({
    open: false,
    seq: 0,
  });

  const openComposer = useCallback((boardId?: string) => {
    setState((prev) => ({ open: true, boardId, seq: prev.seq + 1 }));
  }, []);

  const close = useCallback(() => {
    setState((prev) => ({ ...prev, open: false }));
  }, []);

  const value = useMemo(() => ({ openComposer }), [openComposer]);

  return (
    <ComposerContext.Provider value={value}>
      {children}
      <NewThreadModal key={state.seq} open={state.open} initialBoard={state.boardId} onClose={close} />
    </ComposerContext.Provider>
  );
}

export function useComposer(): ComposerContextValue {
  const ctx = useContext(ComposerContext);
  if (!ctx) throw new Error('useComposer must be used within ComposerProvider');
  return ctx;
}
