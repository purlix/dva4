'use client';

import { RefreshCw, Search, X } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AnonAvatar } from '@/components/Avatar';
import { FeedList } from '@/components/feed/FeedList';
import { Logo } from '@/components/Logo';
import { PageHeader } from '@/components/PageHeader';
import { useComposer } from '@/lib/client/composer';
import { useSettings } from '@/lib/client/settings';
import type { SortKey } from '@/lib/types';

const TABS: Array<{ key: SortKey; label: string }> = [
  { key: 'hot', label: 'Актуальное' },
  { key: 'new', label: 'Новое' },
  { key: 'discussed', label: 'Обсуждаемое' },
];

function parseTab(value: string | null): SortKey {
  if (value === 'new' || value === 'discussed') return value;
  return 'hot';
}

export function HomeView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { settings } = useSettings();
  const { openComposer } = useComposer();

  const sort = parseTab(searchParams.get('tab'));
  const q = (searchParams.get('q') || '').slice(0, 100);
  const [query, setQuery] = useState(q);
  const [refreshSignal, setRefreshSignal] = useState(0);
  const qRef = useRef(q);

  // Синхронизация строки поиска с URL (например, при переходе из правой панели)
  useEffect(() => {
    if (q !== qRef.current) {
      qRef.current = q;
      setQuery(q);
    }
  }, [q]);

  const setUrl = useCallback(
    (nextTab: SortKey, nextQuery: string) => {
      const params = new URLSearchParams();
      if (nextTab !== 'hot') params.set('tab', nextTab);
      const trimmed = nextQuery.trim().slice(0, 100);
      if (trimmed) params.set('q', trimmed);
      const qs = params.toString();
      router.replace(qs ? `/?${qs}` : '/', { scroll: false });
    },
    [router],
  );

  // Поиск с задержкой, чтобы не дёргать сервер на каждую букву
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const trimmed = query.trim().slice(0, 100);
      if (trimmed === qRef.current) return;
      qRef.current = trimmed;
      setUrl(sort, trimmed);
    }, 450);
    return () => window.clearTimeout(timer);
  }, [query, setUrl, sort]);

  const onTab = (key: SortKey) => {
    if (key === sort) return;
    const trimmed = query.trim().slice(0, 100);
    qRef.current = trimmed;
    setUrl(key, trimmed);
  };

  const clearSearch = () => {
    setQuery('');
    qRef.current = '';
    setUrl(sort, '');
  };

  return (
    <div>
      <PageHeader
        title="Главная"
        mobileLogo={<Logo markOnly markSize={30} />}
        right={
          <button
            type="button"
            onClick={() => setRefreshSignal((v) => v + 1)}
            aria-label="Обновить ленту"
            title="Обновить ленту"
            className="flex h-9 w-9 items-center justify-center rounded-full text-dim transition hover:bg-white/10 hover:text-ink"
          >
            <RefreshCw size={18} />
          </button>
        }
      >
        <div className="flex border-t border-line">
          {TABS.map((tab) => {
            const active = tab.key === sort;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onTab(tab.key)}
                aria-current={active ? 'page' : undefined}
                className={`relative flex-1 py-3.5 text-[14.5px] transition hover:bg-white/5 ${
                  active ? 'font-extrabold text-ink' : 'font-medium text-dim'
                }`}
              >
                {tab.label}
                {active ? (
                  <span className="absolute inset-x-0 bottom-0 mx-auto h-1 w-14 rounded-full bg-accent" />
                ) : null}
              </button>
            );
          })}
        </div>
      </PageHeader>

      <div className="border-b border-line px-4 py-3">
        <div className="relative">
          <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-dim" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск по тредам и доскам"
            aria-label="Поиск по тредам и доскам"
            className="w-full rounded-full border border-transparent bg-panel py-2.5 pl-10 pr-10 text-[14.5px] text-ink outline-none transition placeholder:text-dim focus:border-accent focus:bg-bg"
          />
          {query ? (
            <button
              type="button"
              onClick={clearSearch}
              aria-label="Очистить поиск"
              className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-dim transition hover:bg-white/10 hover:text-ink"
            >
              <X size={15} />
            </button>
          ) : null}
        </div>
        {q ? (
          <div className="mt-2 flex items-center justify-between gap-2 text-[12.5px] text-dim">
            <span className="min-w-0 truncate">
              Результаты по запросу <span className="font-semibold text-ink">«{q}»</span>
            </span>
            <button
              type="button"
              onClick={clearSearch}
              className="shrink-0 rounded-full px-2 py-1 font-medium text-accent transition hover:bg-accent/10"
            >
              Сбросить
            </button>
          </div>
        ) : null}
      </div>

      {!q ? (
        <div className="flex items-center gap-3 border-b border-line px-4 py-3">
          <AnonAvatar num={1} size={40} />
          <button
            type="button"
            onClick={() => openComposer()}
            className="min-w-0 flex-1 truncate text-left text-[16px] text-dim transition hover:text-ink"
          >
            Что нового на Дваче?
          </button>
          <button
            type="button"
            onClick={() => openComposer()}
            className="shrink-0 rounded-full bg-ink px-4 py-1.5 text-[13px] font-bold text-black transition hover:bg-white/90 active:scale-[0.98]"
          >
            Создать
          </button>
        </div>
      ) : null}

      <FeedList
        sort={sort}
        sfw={settings.sfw}
        q={q}
        refreshSignal={refreshSignal}
        emptyTitle={q ? 'Ничего не нашлось' : 'Тишина в эфире'}
        emptyText={
          q
            ? `По запросу «${q}» ничего не нашлось. Попробуйте короче или проверьте раскладку.`
            : 'Возможно, Двач отдыхает. Загляните через минуту или создайте свой тред.'
        }
        emptyAction={
          q ? (
            <button
              type="button"
              onClick={clearSearch}
              className="rounded-full border border-line px-4 py-2 text-[14px] font-bold text-ink transition hover:bg-white/10"
            >
              Сбросить поиск
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openComposer()}
              className="rounded-full bg-accent px-4 py-2 text-[14px] font-bold text-white transition hover:bg-accent-hover"
            >
              Создать первый тред
            </button>
          )
        }
      />
    </div>
  );
}
