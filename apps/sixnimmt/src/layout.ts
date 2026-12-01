import { useEffect, useLayoutEffect, useRef, useSyncExternalStore, type RefObject } from 'react';

/**
 * Viewport predicates: the single source of truth for the responsive layout.
 * `useLayoutMode` publishes the result as data-layout on <html>, and
 * styles.css keys its compact rules off that same attribute, so DOM structure
 * and styles cannot disagree.
 *
 * These are height and pointer predicates, never width alone: a landscape
 * phone is 844-932px wide but only ~330px tall.
 */
export type LayoutMode = 'desktop' | 'compact';

const MQ_COMPACT = '(orientation: landscape) and (max-height: 500px) and (pointer: coarse)';
const MQ_ROTATE = '(orientation: portrait) and (max-width: 540px) and (pointer: coarse)';

/** `?layout=compact|desktop` forces a layout, so the phone UI can be built on a desktop window. */
function forcedLayout(): LayoutMode | null {
  const forced = new URLSearchParams(window.location.search).get('layout');
  return forced === 'compact' || forced === 'desktop' ? forced : null;
}

function subscribeViewport(onChange: () => void) {
  const queries = [window.matchMedia(MQ_COMPACT), window.matchMedia(MQ_ROTATE)];
  for (const query of queries) query.addEventListener('change', onChange);
  window.addEventListener('resize', onChange);
  window.addEventListener('orientationchange', onChange);
  return () => {
    for (const query of queries) query.removeEventListener('change', onChange);
    window.removeEventListener('resize', onChange);
    window.removeEventListener('orientationchange', onChange);
  };
}

function readMode(): LayoutMode {
  return forcedLayout() ?? (window.matchMedia(MQ_COMPACT).matches ? 'compact' : 'desktop');
}

function readNeedsRotate(): boolean {
  if (forcedLayout()) return false;
  return window.matchMedia(MQ_ROTATE).matches;
}

export function useLayoutMode(): LayoutMode {
  const mode = useSyncExternalStore(subscribeViewport, readMode, () => 'desktop' as const);
  // Layout effect: the attribute drives the card-size variables and must land before paint.
  useLayoutEffect(() => {
    document.documentElement.dataset.layout = mode;
  }, [mode]);
  return mode;
}

export function useNeedsRotate(): boolean {
  return useSyncExternalStore(subscribeViewport, readNeedsRotate, () => false);
}

/** Escape closes dismissible overlays. The handler lives in a ref so callers need not memoise it. */
export function useEscape(onClose: () => void): void {
  const ref = useRef(onClose);
  ref.current = onClose;
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') ref.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

/** Move focus into a dialog, contain Tab, optionally handle Escape, and restore the trigger. */
export function useDialogFocus(
  ref: RefObject<HTMLElement>,
  onClose?: () => void,
  closeOnEscape = true,
): void {
  useEffect(() => {
    if (!ref.current) return;
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const root = ref.current;
    const focusable = () =>
      Array.from(root.querySelectorAll<HTMLElement>(
        'button:not(:disabled), [href], input:not(:disabled), [tabindex]:not([tabindex="-1"])',
      ));
    const controls = focusable();
    (controls[0] ?? root).focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && onClose && closeOnEscape) {
        event.preventDefault();
        onClose();
      }
      if (event.key !== 'Tab') return;
      const available = focusable();
      if (available.length === 0) {
        event.preventDefault();
        root.focus();
        return;
      }
      const first = available[0];
      const last = available[available.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    root.addEventListener('keydown', onKey);
    return () => {
      root.removeEventListener('keydown', onKey);
      trigger?.focus();
    };
  }, [ref, onClose, closeOnEscape]);
}
