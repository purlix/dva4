'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export interface BookmarkItem {
  board: string;
  num: number;
  subject: string;
  excerpt: string;
  postsCount?: number;
  savedAt: number;
}

const STORAGE_KEY = 'dva4:bookmarks';
const MAX_ITEMS = 200;

interface BookmarksContextValue {
  items: BookmarkItem[];
  loaded: boolean;
  isBookmarked: (board: string, num: number) => boolean;
  toggle: (item: Omit<BookmarkItem, 'savedAt'>) => boolean;
  remove: (board: string, num: number) => void;
  clear: () => void;
}

const BookmarksContext = createContext<BookmarksContextValue | null>(null);

function readStorage(): BookmarkItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (x): x is BookmarkItem =>
        !!x && typeof x.board === 'string' && typeof x.num === 'number' && typeof x.savedAt === 'number',
    );
  } catch {
    return [];
  }
}

function writeStorage(items: BookmarkItem[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, MAX_ITEMS)));
  } catch {
    /* ignore */
  }
}

export function BookmarksProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<BookmarkItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setItems(readStorage());
    setLoaded(true);
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) setItems(readStorage());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const persist = useCallback((next: BookmarkItem[]) => {
    setItems(next);
    writeStorage(next);
  }, []);

  const isBookmarked = useCallback(
    (board: string, num: number) => items.some((i) => i.board === board && i.num === num),
    [items],
  );

  const toggle = useCallback(
    (item: Omit<BookmarkItem, 'savedAt'>): boolean => {
      const exists = items.some((i) => i.board === item.board && i.num === item.num);
      if (exists) {
        persist(items.filter((i) => !(i.board === item.board && i.num === item.num)));
        return false;
      }
      persist([{ ...item, savedAt: Date.now() }, ...items]);
      return true;
    },
    [items, persist],
  );

  const remove = useCallback(
    (board: string, num: number) => {
      persist(items.filter((i) => !(i.board === board && i.num === num)));
    },
    [items, persist],
  );

  const clear = useCallback(() => {
    persist([]);
  }, [persist]);

  const value = useMemo(
    () => ({ items, loaded, isBookmarked, toggle, remove, clear }),
    [items, loaded, isBookmarked, toggle, remove, clear],
  );

  return <BookmarksContext.Provider value={value}>{children}</BookmarksContext.Provider>;
}

export function useBookmarks(): BookmarksContextValue {
  const ctx = useContext(BookmarksContext);
  if (!ctx) throw new Error('useBookmarks must be used within BookmarksProvider');
  return ctx;
}
