import Link from 'next/link';
import { SITE_NAME } from '@/lib/dvach/config';

interface LogoProps {
  /** Показывать только знак без текста */
  markOnly?: boolean;
  href?: string | null;
  className?: string;
  markSize?: number;
}

/** Фирменный знак «Двач Лента»: синий скруглённый квадрат с дружелюбной «Д» */
export function LogoMark({ size = 36, className = '' }: { size?: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-[30%] font-black leading-none text-white shadow-[0_4px_16px_-4px_rgba(29,155,240,0.7)] ${className}`}
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.56),
        background: 'linear-gradient(140deg, #35b3ff 0%, #1d9bf0 42%, #0d6fbd 100%)',
      }}
    >
      Д
    </span>
  );
}

export function Logo({ markOnly = false, href = '/', className = '', markSize = 36 }: LogoProps) {
  const inner = (
    <>
      <LogoMark size={markSize} />
      {!markOnly && (
        <span className="flex flex-col leading-none">
          <span className="text-[19px] font-extrabold tracking-tight text-ink">{SITE_NAME}</span>
          <span className="mt-1 text-[11px] font-medium uppercase tracking-[0.14em] text-dim">dva4 · без шума</span>
        </span>
      )}
    </>
  );

  if (!href) {
    return <div className={`flex items-center gap-2.5 ${className}`}>{inner}</div>;
  }

  return (
    <Link
      href={href}
      aria-label={`${SITE_NAME} — на главную`}
      className={`flex items-center gap-2.5 rounded-full outline-none transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-accent ${className}`}
    >
      {inner}
    </Link>
  );
}
