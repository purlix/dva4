'use client';

import { Bookmark, ExternalLink, Info, Lock, ShieldCheck, Trash2, UserX } from 'lucide-react';
import { BoardAvatar } from '@/components/Avatar';
import { Logo } from '@/components/Logo';
import { PageHeader } from '@/components/PageHeader';
import { Switch } from '@/components/Switch';
import { useBookmarks } from '@/lib/client/bookmarks';
import { plural } from '@/lib/client/format';
import { useSettings } from '@/lib/client/settings';
import { useToast } from '@/lib/client/toast';

export function SettingsView() {
  const { settings, setSfw } = useSettings();
  const { items, clear } = useBookmarks();
  const { toast } = useToast();

  const clearBookmarks = () => {
    if (items.length === 0) return;
    if (window.confirm('Удалить все закладки? Это действие нельзя отменить.')) {
      clear();
      toast('Все закладки удалены');
    }
  };

  return (
    <div>
      <PageHeader title="Настройки" mobileLogo={<Logo markOnly markSize={30} />} />

      <section className="border-b border-line px-4 py-5">
        <h2 className="text-[17px] font-extrabold tracking-tight text-ink">Лента</h2>
        <div className="mt-3 flex items-start justify-between gap-4 rounded-2xl border border-line bg-panel/40 p-4">
          <div className="flex min-w-0 gap-3">
            <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent">
              <ShieldCheck size={20} />
            </span>
            <div className="min-w-0">
              <p className="text-[15px] font-bold text-ink">Только SFW</p>
              <p className="mt-0.5 text-[13px] leading-snug text-dim">
                Скрывать доски для взрослых (18+) в общей ленте, поиске и списке досок. По умолчанию включено.
              </p>
            </div>
          </div>
          <Switch checked={settings.sfw} onChange={setSfw} label="Скрывать доски 18+" />
        </div>
        <p className="mt-2 px-1 text-[11.5px] leading-snug text-dim">
          Настройка хранится локально в вашем браузере. Прямые ссылки на доски 18+ продолжают работать — мы
          предупреждаем о контенте на самой доске.
        </p>
      </section>

      <section className="border-b border-line px-4 py-5">
        <h2 className="text-[17px] font-extrabold tracking-tight text-ink">Закладки</h2>
        <div className="mt-3 rounded-2xl border border-line bg-panel/40 p-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold/15 text-gold">
              <Bookmark size={20} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-bold text-ink">
                {items.length} {plural(items.length, 'сохранённый тред', 'сохранённых треда', 'сохранённых тредов')}
              </p>
              <p className="mt-0.5 text-[13px] leading-snug text-dim">
                Закладки хранятся только в этом браузере и не передаются на сервер.
              </p>
            </div>
            <button
              type="button"
              onClick={clearBookmarks}
              disabled={items.length === 0}
              className="flex shrink-0 items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-[12.5px] font-semibold text-dim transition hover:border-danger/40 hover:bg-danger/10 hover:text-danger disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Trash2 size={14} />
              Очистить
            </button>
          </div>
          {items.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-1.5 border-t border-line/70 pt-3">
              {items.slice(0, 6).map((item) => (
                <span
                  key={`${item.board}-${item.num}`}
                  className="flex max-w-full items-center gap-1.5 rounded-full border border-line bg-bg/40 py-1 pl-1 pr-2.5 text-[11.5px] text-dim"
                >
                  <BoardAvatar board={item.board} size={20} />
                  <span className="max-w-[130px] truncate">/{item.board}/</span>
                </span>
              ))}
              {items.length > 6 ? <span className="py-1 text-[11.5px] text-dim">и ещё {items.length - 6}</span> : null}
            </div>
          ) : null}
        </div>
      </section>

      <section className="border-b border-line px-4 py-5">
        <h2 className="text-[17px] font-extrabold tracking-tight text-ink">О dva4</h2>
        <div className="mt-3 rounded-2xl border border-line bg-panel/40 p-4">
          <div className="flex items-center gap-2.5">
            <Logo markOnly markSize={38} />
            <div>
              <p className="text-[15px] font-extrabold text-ink">Двач Лента</p>
              <p className="text-[12px] text-dim">dva4 · неофициальный клиент 2ch</p>
            </div>
          </div>
          <p className="mt-3 text-[13.5px] leading-relaxed text-dim">
            dva4 делает Двач чуть дружелюбнее: треды выглядят как твиты, ответы — как комментарии, а любимые
            доски всегда под рукой. Мы не просим регистрацию и не храним ваши данные.
          </p>
          <ul className="mt-3 space-y-2 text-[13px] leading-snug text-dim">
            <li className="flex items-start gap-2">
              <UserX size={15} className="mt-0.5 shrink-0 text-accent" />
              Без аккаунтов: постинг анонимный, как на самом Дваче.
            </li>
            <li className="flex items-start gap-2">
              <Lock size={15} className="mt-0.5 shrink-0 text-accent" />
              Настройки и закладки остаются в вашем браузере.
            </li>
            <li className="flex items-start gap-2">
              <Info size={15} className="mt-0.5 shrink-0 text-accent" />
              Контент загружается с 2ch.org. Мы не связаны с администрацией Двача.
            </li>
          </ul>
          <a
            href="https://2ch.org"
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-accent hover:underline"
          >
            2ch.org
            <ExternalLink size={14} />
          </a>
        </div>
      </section>

      <p className="px-4 py-6 text-center text-[11.5px] leading-relaxed text-dim">
        dva4 — неофициальный клиент Двача. Все сообщения принадлежат их авторам.
        <br />
        Сделано с уважением к анонимам.
      </p>
    </div>
  );
}
