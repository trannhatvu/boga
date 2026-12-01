import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Minus, Plus, Scan } from 'lucide-react';
import { appUrl } from '@boga/game-client';
import { BOARD, CITIES, CITY_LAYOUT, MAP_BACKGROUND, ROUTES } from '../../shared/maps/europe';
import type { PlayerView } from '../../shared/redact';
import type { PlayerId } from '../../shared/types';
import { ROUTE_FILL, cardLabel } from '../lib/colors';
import { routeName } from '../lib/text';
import { useI18n } from '../lib/i18n';
import { CAR_WIDTH, MAX_ZOOM, contentBox, boardSize, cityPoint, ferryLocomotiveIndexes, routeLanes, routeShape, stretchFor, ticketArc, viewBoxFor, type Point } from './geometry';

const LANES = routeLanes(ROUTES);
const shapesFor = (sx: number) => Object.fromEntries(ROUTES.map((route) => [route.id, routeShape(route, LANES[route.id], sx)]));

export type BoardProps = {
  view: PlayerView;
  /** Routes the viewer can claim right now. */
  claimable: ReadonlySet<string>;
  /** When set, the cities where a station can be built; they become clickable. */
  stationCities: ReadonlySet<string> | null;
  /** Cities to point out, for example the two ends of a ticket the viewer is looking at. */
  highlightCities: ReadonlySet<string>;
  /** Ticket endpoints, used to draw a curved connector over the map. */
  highlightTicket?: { from: string; to: string } | null;
  /** The route claimed most recently, which pulses briefly. */
  lastClaim: string | null;
  colorOf: (playerId: PlayerId) => string;
  onRoute: (routeId: string) => void;
  onCity: (city: string) => void;
};

/** Zoom and pan for the board: wheel, drag, pinch, and the corner buttons. */
/** The width to height ratio of an element, kept up to date as it is resized. */
function useAspect(ref: React.RefObject<HTMLElement>): number {
  const [ratio, setRatio] = useState(BOARD.width / BOARD.height);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => el.clientHeight > 0 && setRatio(el.clientWidth / el.clientHeight);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return ratio;
}

function useZoom(svgRef: React.RefObject<SVGSVGElement>, size: { width: number; height: number }) {
  const [zoom, setZoom] = useState(1);
  const [center, setCenter] = useState<Point>({ x: size.width / 2, y: size.height / 2 });
  const sizeRef = useRef(size);
  // When the board is stretched, keep the same part of the map in view.
  useEffect(() => {
    const before = sizeRef.current.width;
    sizeRef.current = size;
    if (before !== size.width) setCenter((c) => ({ x: (c.x * size.width) / before, y: c.y }));
  }, [size]);
  const state = useRef({ zoom, center });
  state.current = { zoom, center };
  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef<{ lastDistance: number | null; moved: number }>({ lastDistance: null, moved: 0 });

  const zoomAt = useCallback((factor: number, screen?: { x: number; y: number }) => {
    const { zoom: before, center: from } = state.current;
    const next = Math.min(MAX_ZOOM, Math.max(1, before * factor));
    const svg = svgRef.current;
    const ctm = svg?.getScreenCTM();
    let anchor: Point = from;
    if (screen && svg && ctm) {
      const point = svg.createSVGPoint();
      point.x = screen.x;
      point.y = screen.y;
      anchor = point.matrixTransform(ctm.inverse());
    }
    const old = viewBoxFor(before, from, sizeRef.current);
    const target = viewBoxFor(next, from, sizeRef.current);
    const { width, height } = target;
    // Keep the board point under the cursor where it is on screen.
    const fx = (anchor.x - old.x) / old.width;
    const fy = (anchor.y - old.y) / old.height;
    setZoom(next);
    setCenter({ x: anchor.x - fx * width + width / 2, y: anchor.y - fy * height + height / 2 });
  }, [svgRef]);

  const pan = useCallback((dxPx: number, dyPx: number) => {
    const ctm = svgRef.current?.getScreenCTM();
    if (!ctm) return;
    const { zoom: level, center: from } = state.current;
    const unit = 1 / ctm.a;
    const view = viewBoxFor(level, { x: from.x - dxPx * unit, y: from.y - dyPx * unit }, sizeRef.current);
    setCenter({ x: view.x + view.width / 2, y: view.y + view.height / 2 });
  }, [svgRef]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      zoomAt(event.deltaY < 0 ? 1.2 : 1 / 1.2, { x: event.clientX, y: event.clientY });
    };
    svg.addEventListener('wheel', onWheel, { passive: false });
    return () => svg.removeEventListener('wheel', onWheel);
  }, [svgRef, zoomAt]);

  const handlers = {
    onPointerDown(event: React.PointerEvent) {
      pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
      gesture.current = { lastDistance: null, moved: 0 };
    },
    onPointerMove(event: React.PointerEvent) {
      const previous = pointers.current.get(event.pointerId);
      if (!previous) return;
      const point = { x: event.clientX, y: event.clientY };
      pointers.current.set(event.pointerId, point);
      if (pointers.current.size === 1) {
        gesture.current.moved += Math.abs(point.x - previous.x) + Math.abs(point.y - previous.y);
        if (gesture.current.moved > 6) pan(point.x - previous.x, point.y - previous.y);
      } else if (pointers.current.size === 2) {
        const [a, b] = [...pointers.current.values()];
        const distance = Math.hypot(a.x - b.x, a.y - b.y);
        gesture.current.moved += 10;
        if (gesture.current.lastDistance) zoomAt(distance / gesture.current.lastDistance, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
        gesture.current.lastDistance = distance;
      }
    },
    onPointerUp(event: React.PointerEvent) {
      pointers.current.delete(event.pointerId);
      gesture.current.lastDistance = null;
    },
  };

  return {
    viewBox: viewBoxFor(zoom, center, size),
    zoom,
    handlers: { ...handlers, onPointerCancel: handlers.onPointerUp, onPointerLeave: handlers.onPointerUp },
    /** True when the pointer that just ended was a drag, so a click on a route should be ignored. */
    wasDrag: () => gesture.current.moved > 6,
    zoomIn: () => zoomAt(1.4),
    zoomOut: () => zoomAt(1 / 1.4),
    reset: () => {
      setZoom(1);
      setCenter({ x: sizeRef.current.width / 2, y: sizeRef.current.height / 2 });
    },
  };
}

export function Board({ view, claimable, stationCities, highlightCities, highlightTicket, lastClaim, colorOf, onRoute, onCity }: BoardProps) {
  const { language, t } = useI18n();
  const svgRef = useRef<SVGSVGElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const sx = stretchFor(useAspect(frameRef));
  const size = useMemo(() => boardSize(sx), [sx]);
  const frame = contentBox(size);
  const shapes = useMemo(() => shapesFor(sx), [sx]);
  const zoom = useZoom(svgRef, size);
  const box = zoom.viewBox;
  const labelSize = 15 / Math.sqrt(zoom.zoom);

  const stationOf = view.stationOwners;
  const routes = useMemo(() => ROUTES, []);

  return (
    <div ref={frameRef} className="relative h-full w-full overflow-hidden rounded-xl border-[6px] border-[var(--frame)] bg-[var(--sea)] shadow-[0_0_0_2px_var(--frame-dark),inset_0_0_0_2px_var(--brass),inset_0_0_30px_rgba(43,33,24,0.45),0_6px_16px_rgba(0,0,0,0.5)]" data-testid="board">
      <svg
        ref={svgRef}
        className="h-full w-full touch-none select-none"
        viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`}
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label={t('mapOfEurope')}
        {...zoom.handlers}
      >
        <defs>
          <filter id="fade-blur" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="8" />
          </filter>
          <mask id="board-fade" maskUnits="userSpaceOnUse" x={frame.x} y={frame.y} width={frame.width} height={frame.height}>
            <rect x={frame.x + 10} y={frame.y + 10} width={frame.width - 20} height={frame.height - 20} fill="#fff" filter="url(#fade-blur)" />
          </mask>
          <pattern id="black-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="6" height="6" fill="#1a1a1a" />
            <rect width="2.4" height="6" fill="#8a8f99" />
          </pattern>
          <filter id="piece-shadow" x="-20%" y="-40%" width="140%" height="190%">
            <feDropShadow dx="0" dy="1.5" stdDeviation="1.2" floodColor="#2b2118" floodOpacity="0.55" />
          </filter>
          <radialGradient id="board-vignette" cx="50%" cy="50%" r="75%">
            <stop offset="65%" stopColor="#8a5a33" stopOpacity="0" />
            <stop offset="100%" stopColor="#2b2118" stopOpacity="0.4" />
          </radialGradient>
        </defs>
        <rect x={-3000} y={-3000} width={size.width + 6000} height={size.height + 6000} fill="#246a8a" />
        <g mask="url(#board-fade)">
          <g transform={`scale(${sx} 1)`}>
            <image
              href={appUrl(MAP_BACKGROUND.src)}
              x={-MAP_BACKGROUND.offset.x}
              y={-MAP_BACKGROUND.offset.y}
              width={MAP_BACKGROUND.width}
              height={MAP_BACKGROUND.height}
              preserveAspectRatio="none"
            />
          </g>
          <rect x={frame.x} y={frame.y} width={frame.width} height={frame.height} fill="url(#board-vignette)" pointerEvents="none" />
        </g>

        <g className="clouds" pointerEvents="none" aria-hidden>
          {[
            { y: 130, scale: 1.2, delay: 0, duration: 140 },
            { y: 760, scale: 0.9, delay: -60, duration: 180 },
            { y: 1180, scale: 1.4, delay: -110, duration: 160 },
          ].map((cloud) => (
            <g key={cloud.y} className="cloud" style={{ animationDuration: `${cloud.duration}s`, animationDelay: `${cloud.delay}s` }}>
              <g transform={`translate(0 ${cloud.y}) scale(${cloud.scale})`} fill="#fff" opacity={0.35}>
                <ellipse cx={0} cy={0} rx={60} ry={16} />
                <ellipse cx={-20} cy={-12} rx={26} ry={14} />
                <ellipse cx={22} cy={-9} rx={22} ry={12} />
              </g>
            </g>
          ))}
        </g>

        {routes.map((route) => {
          const shape = shapes[route.id];
          const owner = view.routeOwners[route.id];
          const canClaim = claimable.has(route.id);
          const fill = owner ? colorOf(owner) : ROUTE_FILL[route.color];
          const stroke = route.color === 'black' && !owner ? '#000' : '#2b2118';
          const tunnelOpen = view.tunnel?.routeId === route.id;
          return (
            <g
              key={route.id}
              data-route={route.id}
              data-owner={owner ?? ''}
              className={canClaim ? 'cursor-pointer' : ''}
              role={canClaim ? 'button' : undefined}
              tabIndex={canClaim ? 0 : undefined}
              aria-label={canClaim ? `${t('claim')} ${routeName(route.id)}, ${route.length} ${t('spaces')}` : undefined}
              onClick={() => canClaim && !zoom.wasDrag() && onRoute(route.id)}
              onKeyDown={(event) => canClaim && (event.key === 'Enter' || event.key === ' ') && onRoute(route.id)}
            >
              <title>
                {language === 'vi'
                  ? `${routeName(route.id)}: ${route.length} ô, ${cardLabel(route.color, 'vi').toLowerCase()}${route.kind === 'tunnel' ? ', đường hầm' : route.kind === 'ferry' ? `, phà (${route.ferry} đầu máy)` : ''}`
                  : `${routeName(route.id)}: ${route.length} ${route.color}${route.kind === 'tunnel' ? ', tunnel' : route.kind === 'ferry' ? `, ferry (${route.ferry} locomotive${route.ferry === 1 ? '' : 's'})` : ''}`}
              </title>
              {(canClaim || lastClaim === route.id || tunnelOpen) && (
                <line
                  x1={shape.from.x}
                  y1={shape.from.y}
                  x2={shape.to.x}
                  y2={shape.to.y}
                  stroke={lastClaim === route.id || tunnelOpen ? '#fde047' : '#f59e0b'}
                  strokeWidth={CAR_WIDTH + 9}
                  strokeLinecap="round"
                  opacity={0.85}
                  className={canClaim ? 'route-glow' : ''}
                />
              )}
              {/* A wide invisible line makes thin routes easy to hit; the two lines of a double route get a narrower one so they do not cover each other. */}
              <line x1={shape.from.x} y1={shape.from.y} x2={shape.to.x} y2={shape.to.y} stroke="transparent" strokeWidth={LANES[route.id] === 0 ? 24 : CAR_WIDTH + 2} strokeLinecap="round" />
              {shape.cars.map((car, index) => (
                <g key={index} transform={`translate(${car.x} ${car.y}) rotate(${car.angle})`} filter="url(#piece-shadow)">
                  <g className={lastClaim === route.id ? 'car-drop' : undefined} style={{ animationDelay: `${index * 80}ms` }}>
                    {[-1, 1].flatMap((side) =>
                      [-0.28, 0.28].map((at) => (
                        <rect key={`${side}${at}`} x={car.length * at - 2.4} y={side * (CAR_WIDTH / 2) - (side > 0 ? 1.2 : 2.2)} width={4.8} height={3.4} rx={1.2} fill="#2b2118" />
                      )),
                    )}
                    <rect x={-car.length / 2} y={-CAR_WIDTH / 2} width={car.length} height={CAR_WIDTH} rx={3} fill="none" stroke="#f6eed6" strokeWidth={5} opacity={0.95} />
                    <rect
                      x={-car.length / 2}
                      y={-CAR_WIDTH / 2}
                      width={car.length}
                      height={CAR_WIDTH}
                      rx={3}
                      fill={route.color === 'black' && !owner ? 'url(#black-hatch)' : fill}
                      stroke={stroke}
                      strokeWidth={2}
                      strokeDasharray={route.kind === 'tunnel' && !owner ? '4 2' : undefined}
                    />
                    <path d={`M ${-car.length / 2 + 2} ${-CAR_WIDTH / 2 + 1.5} H ${car.length / 2 - 2} L ${car.length / 2 - 4} -0.5 H ${-car.length / 2 + 4} Z`} fill="#fff" opacity={0.18} pointerEvents="none" />
                    <path d={`M ${-car.length / 2 + 4} 0.5 H ${car.length / 2 - 4} L ${car.length / 2 - 2} ${CAR_WIDTH / 2 - 1.5} H ${-car.length / 2 + 2} Z`} fill="#000" opacity={0.17} pointerEvents="none" />
                    {ferryLocomotiveIndexes(route).includes(index) && (
                      <text textAnchor="middle" dominantBaseline="central" fontSize={10} transform={`rotate(${-car.angle})`}>
                        🚂
                      </text>
                    )}
                  </g>
                </g>
              ))}
            </g>
          );
        })}

        {highlightTicket && (() => {
          const arc = ticketArc(highlightTicket.from, highlightTicket.to, sx);
          return (
            <g className="ticket-arc" pointerEvents="none" aria-hidden>
              <path d={arc.d} fill="none" stroke="#ef4444" strokeOpacity={0.12} strokeWidth={16} strokeLinecap="round" />
              <path d={arc.d} fill="none" stroke="#fef3c7" strokeOpacity={0.55} strokeWidth={8} strokeLinecap="round" />
              <path d={arc.d} fill="none" stroke="#e11d48" strokeWidth={4} strokeLinecap="round" />
              <circle cx={arc.from.x} cy={arc.from.y} r={7} fill="#e11d48" stroke="#fef3c7" strokeWidth={3} />
              <circle cx={arc.to.x} cy={arc.to.y} r={7} fill="#e11d48" stroke="#fef3c7" strokeWidth={3} />
            </g>
          );
        })()}

        {CITIES.map((city) => {
          const { x, y } = cityPoint(city, sx);
          const { label } = CITY_LAYOUT[city];
          const stationOwner = stationOf[city];
          const pickable = stationCities?.has(city) ?? false;
          const highlighted = highlightCities.has(city);
          return (
            <g
              key={city}
              data-city={city}
              className={pickable ? 'cursor-pointer' : ''}
              role={pickable ? 'button' : undefined}
              tabIndex={pickable ? 0 : undefined}
              aria-label={pickable ? `${t('buildStationLower')} ${language === 'vi' ? 'tại' : 'in'} ${city}` : undefined}
              onClick={() => pickable && !zoom.wasDrag() && onCity(city)}
              onKeyDown={(event) => pickable && (event.key === 'Enter' || event.key === ' ') && onCity(city)}
            >
              {(highlighted || pickable) && <circle cx={x} cy={y} r={17} fill="none" stroke={pickable ? '#f59e0b' : '#e11d48'} strokeWidth={4} className={pickable ? 'route-glow' : ''} />}
              {stationOwner ? (
                <g transform={`translate(${x} ${y})`} filter="url(#piece-shadow)">
                  <g className="station-pop">
                  <rect x={-7} y={-3} width={14} height={10} rx={1.5} fill="#efe3c6" stroke="#2b2118" strokeWidth={2} />
                  <path d="M -9.5 -2.5 L 0 -11 L 9.5 -2.5 Z" fill={colorOf(stationOwner)} stroke="#2b2118" strokeWidth={2} strokeLinejoin="round" />
                  <path d="M 0 -11 L 9.5 -2.5 H 0 Z" fill="#000" opacity={0.18} />
                  <rect x={-2} y={1.5} width={4} height={5.5} fill="#2b2118" />
                  </g>
                </g>
              ) : (
                <>
                  <circle cx={x} cy={y} r={7.5} fill="#efe3c6" stroke="#2b2118" strokeWidth={2.5} filter="url(#piece-shadow)" />
                  <circle cx={x} cy={y} r={3} fill="#b1502e" />
                </>
              )}
              {pickable && <circle cx={x} cy={y} r={20} fill="transparent" />}
              <text
                x={x + label.dx}
                y={y + label.dy}
                dominantBaseline="hanging"
                fontSize={labelSize}
                fontFamily="'Fraunces', Georgia, serif"
                fontWeight={700}
                fill="#2b2118"
                stroke="#efe3c6"
                strokeWidth={3}
                paintOrder="stroke"
                pointerEvents="none"
              >
                {city}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="absolute right-2 top-2 flex flex-col gap-1">
        <button type="button" aria-label={t('zoomIn')} onClick={zoom.zoomIn} className="rounded-lg border border-amber-400/60 bg-[#2a1c13]/90 p-1.5 text-amber-200 hover:bg-slate-700">
          <Plus size={16} aria-hidden />
        </button>
        <button type="button" aria-label={t('zoomOut')} onClick={zoom.zoomOut} className="rounded-lg border border-amber-400/60 bg-[#2a1c13]/90 p-1.5 text-amber-200 hover:bg-slate-700">
          <Minus size={16} aria-hidden />
        </button>
        <button type="button" aria-label={t('wholeMap')} onClick={zoom.reset} className="rounded-lg border border-amber-400/60 bg-[#2a1c13]/90 p-1.5 text-amber-200 hover:bg-slate-700">
          <Scan size={16} aria-hidden />
        </button>
      </div>
    </div>
  );
}
