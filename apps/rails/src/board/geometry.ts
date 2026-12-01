import { BOARD, CITY_LAYOUT } from '../../shared/maps/europe';
import type { RouteDef } from '../../shared/types';

export type Point = { x: number; y: number };

/** One wagon space of a route, as a rectangle centred on `x`,`y` and turned by `angle` degrees. */
export type Car = { x: number; y: number; angle: number; length: number };

export type RouteShape = {
  cars: Car[];
  from: Point;
  to: Point;
  /** The middle of the route, for markers. */
  mid: Point;
};

export function ferryLocomotiveIndexes(route: RouteDef): number[] {
  if (route.kind !== 'ferry') return [];
  return Array.from({ length: route.ferry ?? 0 }, (_, index) => index);
}

export const CAR_WIDTH = 13;
/** Distance kept clear around a city marker. */
export const CITY_RADIUS = 15;
/** How far the two lines of a double route sit from the straight line between the cities. */
export const DOUBLE_OFFSET = 9;
const CAR_GAP = 2.5;

/** The board's own width to height ratio. */
export const NATIVE_ASPECT = BOARD.width / BOARD.height;
/** The map is stretched sideways to follow the screen, but only between these width to height ratios. */
export const MIN_ASPECT = 1.2;
export const MAX_ASPECT = 1.9;

/** How much the board is stretched sideways to fill a container of this width to height ratio. */
export const stretchFor = (ratio: number): number => Math.min(MAX_ASPECT, Math.max(MIN_ASPECT, ratio)) / NATIVE_ASPECT;

export const boardSize = (sx: number): { width: number; height: number } => ({ width: BOARD.width * sx, height: BOARD.height });

/** A city's place on the board stretched sideways by `sx`; pieces drawn there keep their own shape. */
export const cityPoint = (city: string, sx = 1): Point => {
  const layout = CITY_LAYOUT[city];
  return { x: layout.x * sx, y: layout.y };
};

/** A smooth display arc for a ticket: it bows upward above the route network. */
export function ticketArc(from: string, to: string, sx = 1): { d: string; from: Point; to: Point } {
  const a = cityPoint(from, sx);
  const b = cityPoint(to, sx);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const distance = Math.hypot(dx, dy);
  const arcHeight = Math.min(190, Math.max(55, distance * 0.19));
  const cx = (a.x + b.x) / 2;
  const cy = Math.min(a.y, b.y) - arcHeight;
  return {
    d: `M ${a.x} ${a.y} Q ${cx} ${cy} ${b.x} ${b.y}`,
    from: a,
    to: b,
  };
}

/**
 * Lays the wagon spaces of a route along the straight line between its cities.
 * `lane` is -1 or 1 for the two lines of a double route, and 0 for a single route.
 */
export function routeShape(route: RouteDef, lane: -1 | 0 | 1, sx = 1): RouteShape {
  const a = cityPoint(route.from, sx);
  const b = cityPoint(route.to, sx);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const distance = Math.hypot(dx, dy);
  const ux = dx / distance;
  const uy = dy / distance;
  const offset = lane * DOUBLE_OFFSET;
  // Keep clear of the cities, but never so much that nothing is left for a short route.
  const trim = Math.min(CITY_RADIUS, distance * 0.22);
  const from = { x: a.x + ux * trim - uy * offset, y: a.y + uy * trim + ux * offset };
  const to = { x: b.x - ux * trim - uy * offset, y: b.y - uy * trim + ux * offset };

  const span = Math.hypot(to.x - from.x, to.y - from.y);
  const gap = Math.min(CAR_GAP, span / (route.length * 4));
  const length = (span - gap * (route.length - 1)) / route.length;
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  const cars: Car[] = [];
  for (let i = 0; i < route.length; i++) {
    const along = length / 2 + i * (length + gap);
    cars.push({ x: from.x + ux * along, y: from.y + uy * along, angle, length });
  }
  return { cars, from, to, mid: { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 } };
}

/** For each route, which lane it takes: a double route's two lines sit on either side. */
export function routeLanes(routes: readonly RouteDef[]): Record<string, -1 | 0 | 1> {
  const lanes: Record<string, -1 | 0 | 1> = {};
  const seen = new Map<string, number>();
  for (const route of routes) {
    const key = [route.from, route.to].sort().join('|');
    const siblings = routes.filter((other) => [other.from, other.to].sort().join('|') === key).length;
    const index = seen.get(key) ?? 0;
    seen.set(key, index + 1);
    lanes[route.id] = siblings === 1 ? 0 : index === 0 ? -1 : 1;
  }
  return lanes;
}

export type ViewBox = { x: number; y: number; width: number; height: number };

export const MAX_ZOOM = 4;
/** The part of the board that holds cities and labels (board units, before the sideways stretch). Zoom 1 shows just this. */
export const CONTENT = { x0: -6, y0: 45, x1: 1306, y1: 915 };

/** The whole view at zoom 1 for a board of this (stretched) size. */
export function contentBox(size: { width: number }): ViewBox {
  const sx = size.width / BOARD.width;
  return { x: CONTENT.x0 * sx, y: CONTENT.y0, width: (CONTENT.x1 - CONTENT.x0) * sx, height: CONTENT.y1 - CONTENT.y0 };
}

export function viewBoxFor(zoom: number, center: Point, size: { width: number; height: number } = BOARD): ViewBox {
  const level = Math.min(MAX_ZOOM, Math.max(1, zoom));
  const whole = contentBox(size);
  const width = whole.width / level;
  const height = whole.height / level;
  return {
    x: Math.min(whole.x + whole.width - width, Math.max(whole.x, center.x - width / 2)),
    y: Math.min(whole.y + whole.height - height, Math.max(whole.y, center.y - height / 2)),
    width,
    height,
  };
}
