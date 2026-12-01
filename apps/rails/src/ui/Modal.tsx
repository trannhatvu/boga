import { X } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { useI18n } from '../lib/i18n';

/** A dialog over the game. `onClose` is omitted for dialogs that must be answered. */
export function Modal({
  title,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  onClose?: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const { t } = useI18n();
  useEffect(() => {
    if (!onClose) return;
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-40 grid place-items-center bg-black/70 p-3 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={`flex max-h-full w-full flex-col rounded-2xl border-2 border-amber-400/60 bg-[var(--wood)] shadow-2xl ${wide ? 'max-w-3xl' : 'max-w-md'}`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-600 px-4 py-3">
          <h2 className="text-lg font-bold text-amber-200">{title}</h2>
          {onClose && (
            <button type="button" onClick={onClose} aria-label={t('close')} className="rounded-lg bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700">
              <X size={16} aria-hidden />
            </button>
          )}
        </div>
        <div className="overflow-y-auto p-4">{children}</div>
      </div>
    </div>
  );
}
