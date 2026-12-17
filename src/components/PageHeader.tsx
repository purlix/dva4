import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  backHref?: string;
  right?: ReactNode;
  /** Показывать логотип на мобильных вместо стрелки «назад» (для главной) */
  mobileLogo?: ReactNode;
  children?: ReactNode;
}

/** Липкая шапка страницы в стиле X */
export function PageHeader({ title, subtitle, backHref, right, mobileLogo, children }: PageHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg/85 backdrop-blur-md">
      <div className="flex h-[53px] items-center gap-3 px-4">
        {backHref ? (
          <Link
            href={backHref}
            aria-label="Назад"
            className="-ml-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink transition hover:bg-white/10"
          >
            <ArrowLeft size={20} />
          </Link>
        ) : null}
        {mobileLogo ? <div className="md:hidden">{mobileLogo}</div> : null}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[18px] font-extrabold leading-tight tracking-tight text-ink">{title}</h1>
          {subtitle ? <p className="truncate text-[12px] leading-tight text-dim">{subtitle}</p> : null}
        </div>
        {right ? <div className="flex shrink-0 items-center gap-1">{right}</div> : null}
      </div>
      {children}
    </header>
  );
}
