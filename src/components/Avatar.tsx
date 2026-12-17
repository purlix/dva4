import { anonGradient, boardAvatarText, boardGradient } from '@/lib/client/format';

interface AvatarProps {
  size?: number;
  className?: string;
}

/** Аватар доски: цветной кружок с id доски */
export function BoardAvatar({ board, size = 40, className = '' }: AvatarProps & { board: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 select-none items-center justify-center rounded-full font-extrabold uppercase tracking-tight text-white ${className}`}
      style={{
        width: size,
        height: size,
        background: boardGradient(board),
        fontSize: Math.max(10, Math.round(size * (boardAvatarText(board).length > 1 ? 0.32 : 0.42))),
      }}
    >
      {boardAvatarText(board)}
    </span>
  );
}

/** Аватар анонима: цветной кружок с «А», оттенок зависит от номера поста */
export function AnonAvatar({ num, size = 40, className = '' }: AvatarProps & { num: number }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 select-none items-center justify-center rounded-full font-extrabold text-white ${className}`}
      style={{
        width: size,
        height: size,
        background: anonGradient(num),
        fontSize: Math.max(10, Math.round(size * 0.4)),
      }}
    >
      А
    </span>
  );
}
