'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FeedResponse, SortKey, ThreadDto } from '@/lib/types';

export interface UseFeedOptions {
  sort: SortKey;
  sfw: boolean;
  boards?: string[];
  q?: string;
  limit?: number;
  enabled?: boolean;
}

const POLL_INTERVAL = 45_000;

function itemKey(t: Pick<ThreadDto, 'board' | 'num'>): string {
  return `${t.board}/${t.num}`;
}

export interface UseFeedResult {
  items: ThreadDto[];
  loading: boolean;
  loadingMore: boolean;
  refreshing: boolean;
  error: string | null;
  hasMore: boolean;
  total: number;
  newCount: number;
  loadMore: () => void;
  refresh: () => Promise<void>;
  applyNew: () => void;
  retry: () => void;
}

export function useFeed(opts: UseFeedOptions): UseFeedResult {
  const { sort, sfw, q = '', limit = 24, enabled = true } = opts;
  const boardsKey = (opts.boards || []).join(',');

  const [items, setItems] = useState<ThreadDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);
  const [newCount, setNewCount] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);

  const pendingRef = useRef<{ items: ThreadDto[]; hasMore: boolean; total: number } | null>(null);
  const itemsRef = useRef<ThreadDto[]>([]);
  const loadingRef = useRef(true);
  const feedKey = `${sort}|${sfw ? 1 : 0}|${boardsKey}|${q}|${limit}`;
  const activeKeyRef = useRef(feedKey);
  activeKeyRef.current = feedKey;
  itemsRef.current = items;
  loadingRef.current = loading;

  const fetchPage = useCallback(
    async (offset: number, lim: number, signal?: AbortSignal): Promise<FeedResponse> => {
      const sp = new URLSearchParams();
      sp.set('sort', sort);
      sp.set('sfw', sfw ? '1' : '0');
      sp.set('limit', String(lim));
      sp.set('offset', String(offset));
      if (boardsKey) sp.set('boards', boardsKey);
      if (q) sp.set('q', q);

      const res = await fetch(`/api/feed?${sp.toString()}`, { signal, cache: 'no-store' });
      const data = (await res.json().catch(() => null)) as (FeedResponse & { error?: string }) | null;
      if (!res.ok || !data || !Array.isArray(data.items)) {
        throw new Error((data && data.error) || 'Не удалось загрузить ленту');
      }
      return data;
    },
    [sort, sfw, boardsKey, q],
  );

  // Первичная загрузка / смена параметров
  useEffect(() => {
    if (!enabled) return;
    const ctrl = new AbortController();
    let cancelled = false;
    setLoading(true);
    setError(null);
    setNewCount(0);
    setHasMore(false);
    setTotal(0);
    setItems([]);
    pendingRef.current = null;

    fetchPage(0, limit, ctrl.signal)
      .then((data) => {
        if (cancelled) return;
        setItems(data.items);
        setHasMore(data.hasMore);
        setTotal(data.total);
        setLoading(false);
      })
      .catch((e: unknown) => {
        if (cancelled || ctrl.signal.aborted) return;
        setError(e instanceof Error ? e.message : 'Не удалось загрузить ленту');
        setLoading(false);
      });

    return () => {
      cancelled = true;
      ctrl.abort();
    };
  }, [enabled, fetchPage, limit, reloadKey]);

  const loadMore = useCallback(() => {
    if (!enabled || loadingRef.current || loadingMore || !hasMore) return;
    const key = activeKeyRef.current;
    setLoadingMore(true);
    const current = itemsRef.current;
    fetchPage(current.length, limit)
      .then((data) => {
        if (activeKeyRef.current !== key) return;
        setItems((prev) => {
          const seen = new Set(prev.map(itemKey));
          return [...prev, ...data.items.filter((t) => !seen.has(itemKey(t)))];
        });
        setHasMore(data.hasMore);
        setTotal(data.total);
      })
      .catch(() => {
        /* тихо игнорируем — можно нажать «Показать ещё» ещё раз */
      })
      .finally(() => setLoadingMore(false));
  }, [enabled, fetchPage, hasMore, limit, loadingMore]);

  const refresh = useCallback(async () => {
    if (!enabled) return;
    const key = activeKeyRef.current;
    setRefreshing(true);
    try {
      const data = await fetchPage(0, limit);
      if (activeKeyRef.current !== key) return;
      setItems(data.items);
      setHasMore(data.hasMore);
      setTotal(data.total);
      setError(null);
      setNewCount(0);
      pendingRef.current = null;
    } catch {
      /* оставляем старые данные */
    } finally {
      setRefreshing(false);
    }
  }, [enabled, fetchPage, limit]);

  const applyNew = useCallback(() => {
    const pending = pendingRef.current;
    if (!pending) {
      void refresh();
      return;
    }
    setItems(pending.items);
    setHasMore(pending.hasMore);
    setTotal(pending.total);
    setNewCount(0);
    pendingRef.current = null;
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [refresh]);

  const retry = useCallback(() => setReloadKey((k) => k + 1), []);

  // Фоновый опрос новых тредов
  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    const tick = async () => {
      if (document.visibilityState !== 'visible') return;
      if (loadingRef.current || itemsRef.current.length === 0) return;
      try {
        const data = await fetchPage(0, limit);
        if (cancelled) return;
        const known = new Set(itemsRef.current.map(itemKey));
        const fresh = data.items.filter((t) => !known.has(itemKey(t)));
        if (fresh.length > 0) {
          pendingRef.current = { items: data.items, hasMore: data.hasMore, total: data.total };
          setNewCount(fresh.length);
        }
      } catch {
        /* игнорируем ошибки фонового опроса */
      }
    };
    const timer = window.setInterval(() => void tick(), POLL_INTERVAL);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [enabled, fetchPage, limit]);

  return useMemo(
    () => ({
      items,
      loading,
      loadingMore,
      refreshing,
      error,
      hasMore,
      total,
      newCount,
      loadMore,
      refresh,
      applyNew,
      retry,
    }),
    [items, loading, loadingMore, refreshing, error, hasMore, total, newCount, loadMore, refresh, applyNew, retry],
  );
}
