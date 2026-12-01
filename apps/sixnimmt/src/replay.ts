import { useEffect, useState } from 'react';
import type { Card } from '../shared/cards';
import type { PlayerView } from '../shared/redact';
import { applyEvent } from '../shared/rules';
import type { ResolveEvent } from '../shared/types';

/** The rows after the first `shown` events of the latest resolution. */
export function rowsAt(view: PlayerView, shown: number): Card[][] {
  if (shown >= view.events.length) return view.rows;
  return view.events.slice(0, shown).reduce<Card[][]>((rows, event) => applyEvent(rows, event), view.rowsBefore);
}

const prefersReducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

type Progress = { resolution: number | null; shown: number };

export type Replay = {
  /** Rows to draw: they lag the server's rows while a turn is being replayed. */
  rows: Card[][];
  /** How many of the latest resolution's cards have landed. */
  shown: number;
  /** True while cards are still landing; actions that depend on the final table should wait. */
  busy: boolean;
  /** The event that just landed, with a key that changes for each one. */
  last: { key: string; event: ResolveEvent } | null;
};

/**
 * The server resolves a whole turn at once. This replays its events one by one so
 * players can follow which card went where. It is cosmetic: the view's own rows are
 * always the truth, and a view seen for the first time (a reconnect, a refresh) is
 * shown as-is without replaying.
 */
export function useReplay(view: PlayerView | null): Replay {
  const [progress, setProgress] = useState<Progress>({ resolution: null, shown: 0 });

  // Derived during render, so a new resolution never flashes its final rows first.
  let shown = 0;
  if (view) {
    if (progress.resolution === null) shown = view.events.length;
    else if (progress.resolution !== view.resolution) shown = 0;
    else shown = Math.min(progress.shown, view.events.length);
  }

  const resolution = view?.resolution ?? null;
  const total = view?.events.length ?? 0;

  useEffect(() => {
    if (resolution === null) setProgress({ resolution: null, shown: 0 });
    else if (progress.resolution !== resolution) {
      setProgress({ resolution, shown: progress.resolution === null ? total : 0 });
    }
  }, [resolution, total, progress.resolution]);

  useEffect(() => {
    if (resolution === null || shown >= total) return;
    const slow = !prefersReducedMotion();
    const delay = shown === 0 ? (slow ? 900 : 250) : slow ? 800 : 150;
    const timer = setTimeout(() => setProgress({ resolution, shown: shown + 1 }), delay);
    return () => clearTimeout(timer);
  }, [resolution, shown, total]);

  if (!view) return { rows: [], shown: 0, busy: false, last: null };
  const event = shown > 0 ? view.events[shown - 1] : undefined;
  return {
    rows: rowsAt(view, shown),
    shown,
    busy: shown < total,
    last: event ? { key: `${view.resolution}-${shown}`, event } : null,
  };
}
