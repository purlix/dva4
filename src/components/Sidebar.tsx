'use client';

import {
  Bookmark,
  Home,
  LayoutGrid,
  PenLine,
  Plus,
  Settings,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnonAvatar } from '@/components/Avatar';
import { Logo } from '@/components/Logo';
import { useBookmarks } from '@/lib/client/bookmarks';
import { useComposer } from '@/lib/client/composer';

interface NavItem {
  href: string;
  label: string;
  icon: typeof Home;
  match: (pathname: string) => boolean;
}

const NAV_ITEMS: NavItem[] = [
  { href: '/', label: 'Главная', icon: Home, match: (p) => p === '/' },
  { href: '/boards', label: 'Доски', icon: LayoutGrid, match: (p) => p === '/boards' },
  { href: '/bookmarks', label: 'Закладки', icon: Bookmark, match: (p) => p.startsWith('/bookmarks') },
  { href: '/settings', label: 'Настройки', icon: Settings, match: (p) => p.startsWith('/settings') },
];

export function LeftSidebar() {
  const pathname = usePathname() || '/';
  const { openComposer } = useComposer();
  const { items } = useBookmarks();

  return (
    <aside className="sticky top-0 hidden h-dvh shrink-0 flex-col justify-between overflow-y-auto px-2 pb-3 pt-2 no-scrollbar md:flex md:w-[76px] lg:w-[255px] lg:px-3">
      <div className="flex flex-col items-center lg:items-stretch">
        <div className="flex justify-center px-2 py-1.5 lg:justify-start">
          <span className="lg:hidden">
            <Logo markOnly markSize={38} />
          </span>
          <span className="hidden lg:inline-flex">
            <Logo markSize={38} />
          </span>
        </div>

        <nav aria-label="Основная навигация" className="mt-2 flex flex-col items-center gap-0.5 lg:items-stretch">
          {NAV_ITEMS.map((item) => {
            const active = item.match(pathname);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`group relative flex h-[52px] w-[52px] items-center justify-center gap-4 rounded-full text-ink transition hover:bg-white/10 lg:h-auto lg:w-auto lg:justify-start lg:px-3 lg:py-3 ${
                  active ? 'font-extrabold' : 'font-normal'
                }`}
              >
                <span className="relative flex items-center justify-center">
                  <Icon size={26} strokeWidth={active ? 2.6 : 2} />
                  {item.href === '/bookmarks' && items.length > 0 ? (
                    <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold leading-none text-white">
                      {items.length > 99 ? '99+' : items.length}
                    </span>
                  ) : null}
                </span>
                <span className="hidden text-[19px] tracking-tight lg:inline">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() => openComposer()}
          className="mt-3 flex h-[50px] w-[50px] items-center justify-center gap-2.5 rounded-full bg-ink text-[16px] font-bold text-black shadow-[0_8px_24px_-10px_rgba(231,233,234,0.55)] transition hover:bg-white/90 active:scale-[0.97] lg:w-full lg:px-6"
        >
          <PenLine size={20} strokeWidth={2.4} />
          <span className="hidden lg:inline">Новый тред</span>
        </button>
      </div>

      <div className="mt-4">
        <Link
          href="/settings"
          className="flex items-center justify-center gap-2.5 rounded-full p-2 transition hover:bg-white/10 lg:justify-start lg:px-3"
          title="Настройки"
        >
          <AnonAvatar num={7} size={40} />
          <span className="hidden min-w-0 lg:block">
            <span className="block truncate text-[15px] font-bold leading-tight text-ink">Аноним</span>
            <span className="block truncate text-[13px] leading-tight text-dim">Всё анонимно</span>
          </span>
        </Link>
      </div>
    </aside>
  );
}

export function MobileNav() {
  const pathname = usePathname() || '/';
  const { openComposer } = useComposer();

  const item = (nav: NavItem, withLabel = true) => {
    const active = nav.match(pathname);
    const Icon = nav.icon;
    return (
      <Link
        key={nav.href}
        href={nav.href}
        aria-current={active ? 'page' : undefined}
        className={`flex h-full flex-col items-center justify-center gap-0.5 transition ${
          active ? 'text-accent' : 'text-dim hover:text-ink'
        }`}
      >
        <Icon size={23} strokeWidth={active ? 2.5 : 2} />
        {withLabel ? <span className="text-[10px] font-medium leading-none">{nav.label}</span> : null}
      </Link>
    );
  };

  return (
    <nav
      aria-label="Мобильная навигация"
      className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/90 backdrop-blur-md md:hidden"
    >
      <div className="grid h-[56px] grid-cols-5 items-center">
        {item(NAV_ITEMS[0])}
        {item(NAV_ITEMS[1])}
        <div className="flex h-full items-center justify-center">
          <button
            type="button"
            onClick={() => openComposer()}
            aria-label="Создать новый тред"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-white shadow-[0_6px_18px_-6px_rgba(29,155,240,0.9)] transition hover:bg-accent-hover active:scale-95"
          >
            <Plus size={23} strokeWidth={2.6} />
          </button>
        </div>
        {item(NAV_ITEMS[2])}
        {item(NAV_ITEMS[3])}
      </div>
    </nav>
  );
}
