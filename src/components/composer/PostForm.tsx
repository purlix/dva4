'use client';

import { AlertCircle, Loader2, Paperclip, Send, X } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import { EmojiCaptcha } from '@/components/composer/EmojiCaptcha';
import { useCaptcha } from '@/lib/client/useCaptcha';
import { useToast } from '@/lib/client/toast';
import type { BoardDto, PostApiResponse } from '@/lib/types';

export interface PostSuccess {
  num: number | null;
  thread: number | null;
}

export interface ReplyTrigger {
  num: number;
  nonce: number;
}

interface PostFormProps {
  board: BoardDto;
  /** Номер треда; 0 или undefined — создание нового треда */
  thread?: number;
  initialComment?: string;
  /** Повторный клик «Ответить» на другом посте — дописывает ссылку в текст */
  replyTrigger?: ReplyTrigger | null;
  autoFocus?: boolean;
  onSuccess?: (res: PostSuccess) => void;
  onCancel?: () => void;
}

const MAX_FILES = 4;
const KNOWN_EXT = ['jpg', 'jpeg', 'png', 'apng', 'gif', 'webp', 'bmp', 'mp4', 'webm', 'mov', 'mp3', 'ogg', 'opus', 'm4a', 'zip', 'rar', 'pdf'];

function fileSizeLabel(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} МБ`;
  return `${Math.max(1, Math.round(bytes / 1024))} КБ`;
}

function fileKey(f: File): string {
  return `${f.name}-${f.size}-${f.lastModified}`;
}

function acceptAttr(board: BoardDto): string {
  const fromBoard = (board.fileTypes || [])
    .map((t) => String(t).toLowerCase().replace(/^\./, ''))
    .filter((t) => KNOWN_EXT.includes(t));
  const exts = fromBoard.length > 0 ? fromBoard : ['jpg', 'jpeg', 'png', 'gif', 'webp', 'mp4', 'webm'];
  return [...new Set(exts)].map((e) => `.${e}`).join(',');
}

const inputClass =
  'w-full rounded-xl border border-line bg-panel/40 px-3.5 py-2.5 text-[14px] text-ink outline-none transition placeholder:text-dim focus:border-accent focus:bg-panel/70';

/**
 * Универсальная форма постинга: ответ в тред или создание нового треда.
 * Включает выбор файлов, эмодзи-капчу и обработку ошибок API Двача.
 */
export function PostForm({
  board,
  thread = 0,
  initialComment = '',
  replyTrigger = null,
  autoFocus = false,
  onSuccess,
  onCancel,
}: PostFormProps) {
  const isNew = !thread || thread <= 0;
  const { toast } = useToast();
  const captcha = useCaptcha(board.id, isNew ? 0 : thread);
  const captchaSubmission = captcha.getSubmission();

  const [comment, setComment] = useState(initialComment);
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const [tags, setTags] = useState('');
  const [sage, setSage] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const lastTriggerNonce = useRef<number>(replyTrigger?.nonce ?? 0);

  const maxComment = board.maxComment > 0 ? board.maxComment : 15000;
  const maxFileMb = Math.max(1, Math.round((board.maxFilesSize || 40960) / 1024));
  const accept = useMemo(() => acceptAttr(board), [board]);
  const canPost = board.enablePosting !== false;

  // Автофокус при открытии формы
  useEffect(() => {
    if (!autoFocus) return;
    const id = window.setTimeout(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    }, 60);
    return () => window.clearTimeout(id);
  }, [autoFocus]);

  // Клик «Ответить» на конкретном посте, когда форма уже открыта
  useEffect(() => {
    if (!replyTrigger || replyTrigger.nonce === lastTriggerNonce.current) return;
    lastTriggerNonce.current = replyTrigger.nonce;
    const ref = `>>${replyTrigger.num}`;
    setComment((prev) => {
      if (prev.includes(ref)) return prev;
      return prev ? `${ref}\n${prev}` : `${ref}\n`;
    });
    const el = textareaRef.current;
    if (el) {
      el.focus();
      window.setTimeout(() => {
        el.setSelectionRange(el.value.length, el.value.length);
      }, 30);
    }
  }, [replyTrigger]);

  const addFiles = useCallback(
    (list: FileList | null) => {
      if (!list || list.length === 0) return;
      const maxBytes = Math.max(1, board.maxFilesSize || 40960) * 1024;
      const next = [...files];
      let warning: string | null = null;
      for (const f of Array.from(list)) {
        if (next.length >= MAX_FILES) {
          warning = `Можно прикрепить не больше ${MAX_FILES} файлов.`;
          break;
        }
        if (f.size <= 0) continue;
        if (f.size > maxBytes) {
          warning = `Файл «${f.name}» больше допустимых ${maxFileMb} МБ на этой доске.`;
          continue;
        }
        if (next.some((x) => fileKey(x) === fileKey(f))) continue;
        next.push(f);
      }
      setFiles(next);
      if (warning) setError(warning);
      else setError(null);
    },
    [board.maxFilesSize, files, maxFileMb],
  );

  const onFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    addFiles(e.target.files);
    e.target.value = '';
  };

  const removeFile = (key: string) => {
    setFiles((prev) => prev.filter((f) => fileKey(f) !== key));
  };

  const validate = (capReady: boolean): string | null => {
    if (!canPost) return 'На этой доске постинг отключён.';
    if (!comment.trim() && files.length === 0) return 'Напишите сообщение или прикрепите файл.';
    if (isNew && files.length === 0 && !board.enableOekaki) return 'Для создания нового треда нужно прикрепить файл.';
    if (comment.length > maxComment) {
      return `Слишком длинное сообщение: максимум ${maxComment.toLocaleString('ru-RU')} символов.`;
    }
    if (isNew && board.requireSubject && !subject.trim()) return 'На этой доске нужно указать тему треда.';
    if (isNew && board.requireTags && !tags.trim()) return 'Выберите тег для треда.';
    if (!capReady) return 'Сначала пройдите капчу — без неё Двач не примет сообщение.';
    return null;
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    const sub = captcha.getSubmission();
    const validationError = validate(sub.ready);
    if (validationError) {
      setError(validationError);
      return;
    }

    const fd = new FormData();
    fd.append('board', board.id);
    fd.append('thread', String(isNew ? 0 : thread));
    fd.append('comment', comment);
    fd.append('name', board.enableNames ? name.trim() : '');
    if (isNew && board.enableSubject && subject.trim()) fd.append('subject', subject.trim());
    if (isNew && board.enableThreadTags && tags.trim()) fd.append('tags', tags.trim());
    if (!isNew && sage) fd.append('sage', '1');
    fd.append('captchaType', sub.captchaType);
    fd.append('captchaId', sub.captchaId);
    if (sub.challenge) fd.append('challenge', JSON.stringify(sub.challenge));
    for (const f of files) fd.append('files', f, f.name);

    setSubmitting(true);
    try {
      const res = await fetch('/api/post', { method: 'POST', body: fd, cache: 'no-store' });
      const data = (await res.json().catch(() => null)) as PostApiResponse | null;

      if (res.ok && data && data.result === 1) {
        const num = typeof data.num === 'number' && data.num > 0 ? data.num : null;
        const newThread = typeof data.thread === 'number' && data.thread > 0 ? data.thread : null;
        toast(isNew ? 'Тред создан!' : 'Ответ отправлен!', 'success');
        setComment('');
        setSubject('');
        setName('');
        setTags('');
        setSage(false);
        setFiles([]);
        onSuccess?.({ num, thread: newThread });
        return;
      }

      const code = data?.error?.code ?? 0;
      const message = data?.error?.message || 'Не удалось отправить сообщение. Попробуйте ещё раз.';
      setError(message);
      toast(message, 'error');
      if (code === -5) {
        void captcha.reload();
      }
    } catch {
      const message = 'Не удалось связаться с сервером. Проверьте соединение и попробуйте ещё раз.';
      setError(message);
      toast(message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const nearLimit = comment.length > maxComment * 0.85;

  return (
    <form onSubmit={onSubmit} className="space-y-3" noValidate>
      {!canPost ? (
        <div className="flex items-start gap-2 rounded-xl border border-gold/30 bg-gold/10 px-3 py-2.5 text-[13px] text-gold">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          На этой доске постинг отключён — можно только читать.
        </div>
      ) : null}

      {/* Имя и тема */}
      {isNew ? (
        board.enableNames || board.enableSubject ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {board.enableNames ? (
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={100}
                placeholder={`Имя (по умолчанию «${board.defaultName || 'Аноним'}»)`}
                aria-label="Имя"
                className={inputClass}
              />
            ) : null}
            {board.enableSubject ? (
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                maxLength={200}
                placeholder={board.requireSubject ? 'Тема треда (обязательно)' : 'Тема треда'}
                aria-label="Тема треда"
                className={`${inputClass} ${board.enableNames ? '' : 'sm:col-span-2'}`}
              />
            ) : null}
          </div>
        ) : null
      ) : board.enableNames ? (
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={100}
          placeholder={`Имя (по умолчанию «${board.defaultName || 'Аноним'}»)`}
          aria-label="Имя"
          className={inputClass}
        />
      ) : null}

      {/* Теги для новых тредов */}
      {isNew && board.enableThreadTags ? (
        board.tags.length > 0 ? (
          <div>
            <label className="mb-1 block text-[12px] font-medium text-dim" htmlFor="post-tags">
              Тег треда{board.requireTags ? ' (обязательно)' : ''}
            </label>
            <select
              id="post-tags"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              className={`${inputClass} appearance-none`}
            >
              <option value="">{board.requireTags ? '— выберите тег —' : 'Без тега'}</option>
              {board.tags.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <input
            type="text"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            maxLength={100}
            placeholder={board.requireTags ? 'Тег треда (обязательно)' : 'Тег треда'}
            aria-label="Тег треда"
            className={inputClass}
          />
        )
      ) : null}

      {/* Текст сообщения */}
      <div>
        <textarea
          ref={textareaRef}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={isNew ? 5 : 4}
          maxLength={maxComment}
          placeholder={
            isNew
              ? 'О чём поговорим? Напишите текст треда…'
              : 'Ваш ответ… Можно ссылаться на посты через >>номер'
          }
          aria-label={isNew ? 'Текст нового треда' : 'Текст ответа'}
          className="w-full resize-y rounded-2xl border border-line bg-panel/40 px-3.5 py-3 text-[15px] leading-relaxed text-ink outline-none transition placeholder:text-dim focus:border-accent focus:bg-panel/70"
        />
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept={accept}
              multiple
              onChange={onFileChange}
              className="hidden"
              aria-label="Прикрепить файлы"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={!canPost || files.length >= MAX_FILES}
              className="flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-[12.5px] font-medium text-ink transition hover:border-accent/60 hover:bg-accent/10 hover:text-accent disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Paperclip size={14} />
              {isNew ? 'Файл треда' : 'Прикрепить файл'}
              {files.length > 0 ? ` (${files.length}/${MAX_FILES})` : ''}
            </button>
            <span className="text-[11.5px] text-dim">
              {isNew && !board.enableOekaki ? `Обязателен · до ${maxFileMb} МБ` : `До ${maxFileMb} МБ`}
            </span>
          </div>
          {nearLimit ? (
            <span className={`text-[11.5px] ${comment.length >= maxComment ? 'text-danger' : 'text-dim'}`}>
              {comment.length.toLocaleString('ru-RU')} / {maxComment.toLocaleString('ru-RU')}
            </span>
          ) : null}
        </div>
      </div>

      {/* Прикреплённые файлы */}
      {files.length > 0 ? (
        <ul className="flex flex-wrap gap-1.5">
          {files.map((f) => (
            <li
              key={fileKey(f)}
              className="flex max-w-full items-center gap-1.5 rounded-full border border-line bg-panel py-1 pl-2.5 pr-1 text-[12px] text-ink"
            >
              <Paperclip size={12} className="shrink-0 text-dim" />
              <span className="max-w-[180px] truncate">{f.name}</span>
              <span className="shrink-0 text-dim">{fileSizeLabel(f.size)}</span>
              <button
                type="button"
                onClick={() => removeFile(fileKey(f))}
                aria-label={`Убрать файл ${f.name}`}
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-dim transition hover:bg-white/10 hover:text-ink"
              >
                <X size={12} />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {/* Опции ответа */}
      {!isNew && board.enableSage ? (
        <label className="flex w-fit cursor-pointer items-center gap-2 text-[13px] text-dim transition hover:text-ink">
          <input
            type="checkbox"
            checked={sage}
            onChange={(e) => setSage(e.target.checked)}
            className="h-4 w-4 accent-[#1d9bf0]"
          />
          Сажа — не поднимать тред
        </label>
      ) : null}

      {/* Ошибка */}
      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/10 px-3 py-2.5 text-[13px] leading-snug text-[#ff8a92]"
        >
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {/* Капча */}
      <EmojiCaptcha
        state={captcha.state}
        busy={captcha.busy}
        onReload={() => void captcha.reload()}
        onClick={(i) => void captcha.click(i)}
        compact={isNew}
      />

      {/* Кнопки */}
      <div className="flex flex-wrap items-center justify-end gap-2">
        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="rounded-full border border-line px-4 py-2.5 text-[14px] font-bold text-ink transition hover:bg-white/10 disabled:opacity-50"
          >
            Отмена
          </button>
        ) : null}
        <button
          type="submit"
          disabled={submitting || !captchaSubmission.ready || !canPost}
          className="inline-flex min-w-[150px] items-center justify-center gap-2 rounded-full bg-accent px-5 py-2.5 text-[15px] font-bold text-white transition hover:bg-accent-hover active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
        >
          {submitting ? (
            <>
              <Loader2 size={17} className="animate-spin" />
              Отправляем…
            </>
          ) : (
            <>
              <Send size={16} />
              {isNew ? 'Создать тред' : 'Ответить'}
            </>
          )}
        </button>
      </div>
      <p className="text-center text-[11.5px] leading-snug text-dim">
        {captchaSubmission.ready
          ? 'Сообщение появится на Дваче анонимно. Соблюдайте правила доски.'
          : 'Пройдите капчу — после этого кнопка отправки станет активной.'}
      </p>
    </form>
  );
}
