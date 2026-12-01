import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { LogEntry, PlayerId, CardColor } from '../../shared/types';
import { CARD_STYLE, cardLabel } from '../lib/colors';
import { useI18n } from '../lib/i18n';

type Point = { x: number; y: number };
type FlightCard = { key: string; color: CardColor; from: Point; to: Point; target: Element };

const reducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

function rectPoint(element: Element): Point {
  const rect = element.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

export function CardFlights({
  log,
  me,
}: {
  log: LogEntry[];
  me: PlayerId | null;
}) {
  const { language, t } = useI18n();
  const seen = useRef(log.length);
  const [flights, setFlights] = useState<FlightCard[]>([]);

  useEffect(() => {
    if (seen.current === log.length) return;
    const fresh = log.slice(seen.current);
    seen.current = log.length;
    if (reducedMotion()) return;
    const timers: number[] = [];

    fresh.forEach((entry, index) => {
      if (entry.kind !== 'drawDeck' && entry.kind !== 'drawMarket') return;
      timers.push(window.setTimeout(() => {
        const source =
          entry.kind === 'drawDeck'
            ? document.querySelector(`[aria-label^="${t('drawDeck')}"]`)
            : document.querySelector(`[aria-label="${language === 'vi' ? `${t('takeCard')} ${cardLabel(entry.card, 'vi').toLowerCase()}` : `Take the ${entry.card} card`}"]`);
        if (!source) return;

        const destination =
          entry.playerId === me
            ? entry.kind === 'drawMarket'
              ? document.querySelector(`[data-card-destination="${entry.card}"]`)
              : document.querySelector('.slot-hand [data-card-destination]')
            : document.querySelector(`.player-card[data-player="${entry.playerId}"]`);
        if (!destination) return;

        const key = `${log.length}-${index}-${entry.playerId}`;
        setFlights((current) => [
          ...current,
          {
            key,
            color: entry.kind === 'drawMarket' ? entry.card : 'locomotive',
            from: rectPoint(source),
            to: rectPoint(destination),
            target: destination,
          },
        ]);
      }, 110 + index * 100));
    });
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [log, log.length, me, language, t]);

  const finish = (key: string, target: Element) => {
    target.animate(
      [
        { transform: 'scale(1)' },
        { transform: 'scale(1.12)' },
        { transform: 'scale(1)' },
      ],
      { duration: 300, easing: 'ease-out' },
    );
    setFlights((current) => current.filter((flight) => flight.key !== key));
  };

  return (
    <div className="card-flights" aria-hidden>
      {flights.map((flight) => (
        <FlyingCard key={flight.key} flight={flight} onDone={() => finish(flight.key, flight.target)} />
      ))}
    </div>
  );
}

function FlyingCard({
  flight,
  onDone,
}: {
  flight: FlightCard;
  onDone: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const done = useRef(onDone);
  done.current = onDone;

  useLayoutEffect(() => {
    const style = CARD_STYLE[flight.color];
    const element = ref.current;
    if (!element) return;
    element.style.setProperty('--flight-card-bg', style.bg);
    element.style.setProperty('--flight-card-fg', style.fg);
    const peak = {
      x: flight.from.x + (flight.to.x - flight.from.x) * 0.45,
      y: Math.min(flight.from.y, flight.to.y) - 110,
    };
    const at = (point: Point, extra: string) =>
      `translate(${point.x}px, ${point.y}px) translate(-50%, -50%) ${extra}`;
    const animation = element.animate(
      [
        { transform: at(flight.from, 'scale(0.35) rotate(-20deg)'), opacity: 0 },
        { transform: at({ x: flight.from.x, y: flight.from.y - 45 }, 'scale(1.08) rotate(-8deg)'), opacity: 1, offset: 0.25 },
        { transform: at(peak, 'scale(1) rotate(8deg)'), offset: 0.62 },
        { transform: at(flight.to, 'scale(0.55) rotate(0deg)'), opacity: 0.9 },
      ],
      { duration: 850, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' },
    );
    animation.onfinish = () => done.current();
    return () => animation.cancel();
  }, [flight]);

  return <div ref={ref} className="flying-card" />;
}
