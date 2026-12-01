import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '../i18n';

let openDialogs = 0;

function setPageInert(on: boolean): void {
  const root = document.getElementById('root');
  if (!root) return;
  if (on) root.setAttribute('inert', '');
  else root.removeAttribute('inert');
}

const FOCUSABLE = 'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])';

/**
 * A modal dialog: focus moves in, Tab stays inside, Escape closes it (unless it is not
 * dismissible), the page behind is inert, and focus returns to what opened it.
 */
export function Dialog({
  title,
  onClose,
  children,
  className = '',
  dismissible = true,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
  dismissible?: boolean;
}) {
  const { t } = useI18n();
  const node = useRef<HTMLElement>(null);
  const titleId = useId();
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const dialog = node.current!;
    const items = () => [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)];
    openDialogs += 1;
    setPageInert(true);
    (items()[0] ?? dialog).focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && dismissible) {
        event.stopPropagation();
        close.current();
      } else if (event.key === 'Tab') {
        const list = items();
        if (list.length === 0) return event.preventDefault();
        const first = list[0];
        const last = list[list.length - 1];
        const outside = !dialog.contains(document.activeElement);
        if (event.shiftKey && (outside || document.activeElement === first)) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && (outside || document.activeElement === last)) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      openDialogs -= 1;
      if (openDialogs === 0) setPageInert(false);
      previous?.focus();
    };
  }, [dismissible]);

  if (typeof document === 'undefined') return null;
  return createPortal(
    <div className="dialog-backdrop" role="presentation" onMouseDown={dismissible ? onClose : undefined}>
      <section
        ref={node}
        className={`dialog ${className}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="dialog-head">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="icon-button" onClick={onClose} aria-label={t('close')}>
            <X size={18} aria-hidden />
          </button>
        </header>
        {children}
      </section>
    </div>,
    document.body,
  );
}
