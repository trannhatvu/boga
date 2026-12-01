import { describe, expect, it } from 'vitest';
import { BOARD, CITIES, CITY_LAYOUT, ROUTES, TICKETS } from '../maps/europe';
import { ROUTE_POINTS, TRAIN_COLORS } from '../types';

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

describe('Europe board data', () => {
  it('has the board totals', () => {
    expect(CITIES).toHaveLength(47);
    expect(ROUTES).toHaveLength(101);
    expect(ROUTES.filter((route) => route.kind === 'tunnel')).toHaveLength(18);
    expect(ROUTES.filter((route) => route.kind === 'ferry')).toHaveLength(13);
    expect(sum(ROUTES.map((route) => route.length))).toBe(299);
  });

  it('has eight routes of each color and 37 gray ones', () => {
    for (const color of TRAIN_COLORS) expect(ROUTES.filter((route) => route.color === color)).toHaveLength(8);
    const gray = ROUTES.filter((route) => route.color === 'gray');
    expect(gray).toHaveLength(37);
    expect(sum(gray.map((route) => route.length))).toBe(121);
    // Blue and green have one longer route more than the other colors.
    for (const [color, spaces] of [['blue', 23], ['green', 23], ['red', 22], ['black', 22], ['white', 22], ['pink', 22], ['yellow', 22], ['orange', 22]] as const) {
      expect(sum(ROUTES.filter((route) => route.color === color).map((route) => route.length))).toBe(spaces);
    }
  });

  it('only uses lengths that score points, and gives every ferry its locomotives', () => {
    for (const route of ROUTES) {
      expect(ROUTE_POINTS[route.length], route.id).toBeGreaterThan(0);
      if (route.kind === 'ferry') {
        expect(route.ferry, route.id).toBeGreaterThanOrEqual(1);
        expect(route.ferry, route.id).toBeLessThanOrEqual(route.length);
      } else {
        expect(route.ferry, route.id).toBeUndefined();
      }
    }
  });

  it('has unique route ids that join two different, known cities', () => {
    expect(new Set(ROUTES.map((route) => route.id)).size).toBe(ROUTES.length);
    for (const route of ROUTES) {
      expect(CITIES, route.id).toContain(route.from);
      expect(CITIES, route.id).toContain(route.to);
      expect(route.from, route.id).not.toBe(route.to);
    }
  });

  it('has 11 double routes, each between the same two cities, and no triples', () => {
    const pairs = new Map<string, number>();
    for (const route of ROUTES) {
      const key = [route.from, route.to].sort().join('|');
      pairs.set(key, (pairs.get(key) ?? 0) + 1);
    }
    expect([...pairs.values()].filter((count) => count === 2)).toHaveLength(11);
    expect(Math.max(...pairs.values())).toBe(2);
  });

  it('connects every city', () => {
    const seen = new Set<string>([CITIES[0]]);
    const queue = [CITIES[0]];
    while (queue.length) {
      const city = queue.pop()!;
      for (const route of ROUTES) {
        const next = route.from === city ? route.to : route.to === city ? route.from : null;
        if (next && !seen.has(next)) {
          seen.add(next);
          queue.push(next);
        }
      }
    }
    expect(seen.size).toBe(CITIES.length);
  });

  it('has the 46 tickets: 40 regular and 6 long', () => {
    expect(TICKETS).toHaveLength(46);
    const long = TICKETS.filter((ticket) => ticket.long);
    const regular = TICKETS.filter((ticket) => !ticket.long);
    expect(long).toHaveLength(6);
    expect(regular).toHaveLength(40);
    expect(sum(long.map((ticket) => ticket.points))).toBe(123);
    expect(sum(regular.map((ticket) => ticket.points))).toBe(321);
    expect(new Set(TICKETS.map((ticket) => ticket.id)).size).toBe(46);
    for (const ticket of TICKETS) {
      expect(CITIES, ticket.id).toContain(ticket.from);
      expect(CITIES, ticket.id).toContain(ticket.to);
    }
  });

  it('places every city on the board with a label', () => {
    for (const city of CITIES) {
      const layout = CITY_LAYOUT[city];
      expect(layout.x, city).toBeGreaterThanOrEqual(0);
      expect(layout.x, city).toBeLessThanOrEqual(BOARD.width);
      expect(layout.y, city).toBeGreaterThanOrEqual(0);
      expect(layout.y, city).toBeLessThanOrEqual(BOARD.height);
      expect(Number.isFinite(layout.label.dx + layout.label.dy), city).toBe(true);
    }
    expect(Object.keys(CITY_LAYOUT)).toHaveLength(47);
  });
});
