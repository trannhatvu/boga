import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { BOARD, CITIES, ROUTES } from '../../shared/maps/europe';
import { viewFor, type PlayerView } from '../../shared/redact';
import { applyAction, createGame } from '../../shared/rules';
import type { Action, GameState, LogEntry, PayOptions } from '../../shared/types';
import { CAR_WIDTH, CITY_RADIUS, MAX_ASPECT, MAX_ZOOM, MIN_ASPECT, boardSize, contentBox, cityPoint, ferryLocomotiveIndexes, routeLanes, routeShape, stretchFor, ticketArc, viewBoxFor } from '../board/geometry';
import land from '../board3d/europe-land.json';
import { logText, nameFor, routeName, statusText } from '../lib/text';
import { paymentChoices } from '../ui/PaymentDialog';
import { CARD_ASSET_FILES, cardLabel } from '../lib/colors';
import { translateServerMessage } from '../lib/i18n';

const ROUTE = (id: string) => ROUTES.find((route) => route.id === id)!;

describe('train card artwork', () => {
  it('maps supplied card colors to existing SVG artwork', () => {
    expect(CARD_ASSET_FILES.pink).toBe('pink.svg');
    expect(CARD_ASSET_FILES.black).toBe('black.svg');
    expect(CARD_ASSET_FILES.white).toBe('white.svg');
    expect(CARD_ASSET_FILES.locomotive).toBe('locomotive.svg');
    for (const file of Object.values(CARD_ASSET_FILES)) {
      expect(existsSync(resolve(process.cwd(), 'public/assets/rails/cards', file!)), file).toBe(true);
    }
  });
});

describe('entrance i18n', () => {
  it('leaves unknown server messages unchanged', () => {
    expect(translateServerMessage('A future server message.', 'en')).toBe('A future server message.');
    expect(translateServerMessage('A future server message.', 'vi')).toBe('A future server message.');
  });

  it('translates the unfinished-room limit in Vietnamese', () => {
    expect(translateServerMessage(
      'You can have at most 3 unfinished rooms. Finish one before creating or joining another.',
      'vi',
    )).toContain('3 phòng chưa kết thúc');
  });
});

function play(state: GameState, playerId: string, action: Action): GameState {
  const result = applyAction(state, playerId, action);
  if (!result.ok) throw new Error(result.error);
  return result.state;
}

function started(): GameState {
  let state = createGame([{ id: 'p1', name: 'Ann' }, { id: 'p2', name: 'Bob' }], 3);
  for (const p of state.players) state = play(state, p.id, { type: 'keepTickets', ids: state.offers[p.id].ids });
  state.active = 0;
  return state;
}

describe('board geometry', () => {
  it('extracts a continuous Natural Earth Europe map', () => {
    expect(land.countries.length).toBe(177);
    expect(land.world.x0).toBeLessThan(land.table.x0);
    expect(land.world.y0).toBeLessThan(land.table.y0);
    expect(land.world.x1).toBeGreaterThan(land.table.x1);
    expect(land.world.y1).toBeGreaterThan(land.table.y1);
    expect(land.countries.map((country) => country.name)).toEqual(expect.arrayContaining([
      'Canada',
      'United States of America',
      'Brazil',
      'China',
      'India',
      'Australia',
      'Russia',
      'South Africa',
    ]));
    expect(land.geometryBounds.x0).toBeLessThan(land.world.x0);
    expect(land.geometryBounds.y0).toBeLessThan(land.world.y0);
    expect(land.geometryBounds.x1).toBeGreaterThan(land.world.x1);
    expect(land.geometryBounds.y1).toBeGreaterThan(land.world.y1);
    expect(Object.keys(land.cities)).toHaveLength(47);
    expect(land.routeBends['palermo-smyrna-1']).toBeGreaterThan(100);
    expect(land.landmarks).toHaveLength(10);
    for (const landmark of land.landmarks) {
      expect(landmark.file).toMatch(/\.glb$/);
      expect(landmark.height).toBeGreaterThan(0);
      expect(landmark.x).toBeGreaterThanOrEqual(land.geometryBounds.x0);
      expect(landmark.x).toBeLessThanOrEqual(land.geometryBounds.x1);
      expect(landmark.y).toBeGreaterThanOrEqual(land.geometryBounds.y0);
      expect(landmark.y).toBeLessThanOrEqual(land.geometryBounds.y1);

      const cityDistance = Math.min(...Object.values(land.cities).map((city) =>
        Math.hypot(landmark.x - city.x, landmark.y - city.y),
      ));
      expect(cityDistance).toBeGreaterThanOrEqual(20);

      const routeDistance = Math.min(...ROUTES.map((route) => {
        const a = land.cities[route.from as keyof typeof land.cities];
        const b = land.cities[route.to as keyof typeof land.cities];
        if (!a || !b) return Infinity;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const lengthSquared = dx * dx + dy * dy;
        const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1,
          ((landmark.x - a.x) * dx + (landmark.y - a.y) * dy) / lengthSquared,
        ));
        const px = a.x + t * dx;
        const py = a.y + t * dy;
        return Math.hypot(landmark.x - px, landmark.y - py);
      }));
      expect(routeDistance).toBeGreaterThanOrEqual(15);
    }
    for (const city of Object.values(land.cities)) {
      expect(city.lon).toBeGreaterThanOrEqual(-30);
      expect(city.lon).toBeLessThanOrEqual(45);
      expect(city.lat).toBeGreaterThanOrEqual(30);
      expect(city.lat).toBeLessThanOrEqual(72);
      expect(city.x).toBeGreaterThanOrEqual(land.table.x0);
      expect(city.x).toBeLessThanOrEqual(land.table.x1);
      expect(city.y).toBeGreaterThanOrEqual(land.table.y0);
      expect(city.y).toBeLessThanOrEqual(land.table.y1);
    }
    const western = ['Amsterdam', 'Bruxelles', 'Paris', 'Essen', 'Frankfurt'] as const;
    const westernCountries = {
      Amsterdam: 'Netherlands',
      Bruxelles: 'Belgium',
      Paris: 'France',
      Essen: 'Germany',
      Frankfurt: 'Germany',
    } as const;
    const pointInRing = (point: number[], ring: number[][]) => {
      let inside = false;
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const a = ring[j];
        const b = ring[i];
        if (
          (b[1] > point[1]) !== (a[1] > point[1]) &&
          point[0] < ((a[0] - b[0]) * (point[1] - b[1])) / (a[1] - b[1]) + b[0]
        ) inside = !inside;
      }
      return inside;
    };
    for (const city of western) {
      const position = land.cities[city];
      const country = land.countries.find((shape) => shape.name === westernCountries[city]);
      expect(country?.polygons.some((polygon) =>
        pointInRing([position.x, position.y], polygon.ring) &&
        !polygon.holes.some((hole) => pointInRing([position.x, position.y], hole)),
      )).toBe(true);
    }
    for (let i = 0; i < western.length; i++) {
      for (let j = i + 1; j < western.length; j++) {
        const a = land.cities[western[i]];
        const b = land.cities[western[j]];
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(70);
      }
    }
    for (const country of land.countries) {
      expect(country.name.length).toBeGreaterThan(0);
      expect(country.polygons.length).toBeGreaterThan(0);
      for (const polygon of country.polygons) {
        expect(polygon.ring.length).toBeGreaterThanOrEqual(3);
        const signedArea = polygon.ring.reduce((area, [x, y], index) => {
          const next = polygon.ring[(index + 1) % polygon.ring.length];
          return area + x * next[1] - next[0] * y;
        }, 0);
        expect(Math.abs(signedArea)).toBeGreaterThan(1e-6);
        expect(polygon.ring.every(([x, y]) =>
          x >= land.geometryBounds.x0 && x <= land.geometryBounds.x1 &&
          y >= land.geometryBounds.y0 && y <= land.geometryBounds.y1,
        )).toBe(true);
      }
    }
    expect(land.world.x0).toBeLessThan(land.table.x0 - 500);
    expect(land.world.y0).toBeLessThan(land.table.y0 - 100);
    expect(land.world.y1).toBeGreaterThan(land.table.y1 + 100);
  });

  it('marks exactly the required locomotive spaces on ferry routes', () => {
    const ferries = ROUTES.filter((route) => route.kind === 'ferry');
    expect(ferries).toHaveLength(13);
    for (const route of ferries) {
      const indexes = ferryLocomotiveIndexes(route);
      expect(indexes, route.id).toHaveLength(route.ferry ?? 0);
      expect(indexes.every((index) => index >= 0 && index < route.length), route.id).toBe(true);
    }
  });

  it('lays one car for each space between the two cities', () => {
    for (const route of ROUTES) {
      const shape = routeShape(route, 0);
      expect(shape.cars, route.id).toHaveLength(route.length);
      const a = cityPoint(route.from);
      const b = cityPoint(route.to);
      const reach = Math.hypot(b.x - a.x, b.y - a.y);
      for (const car of shape.cars) {
        expect(car.length, route.id).toBeGreaterThan(3);
        // Every car lies on the line between the cities, never beyond them.
        const along = ((car.x - a.x) * (b.x - a.x) + (car.y - a.y) * (b.y - a.y)) / reach;
        expect(along, route.id).toBeGreaterThan(0);
        expect(along, route.id).toBeLessThan(reach);
      }
    }
  });

  it('keeps cars from overlapping each other', () => {
    for (const route of ROUTES) {
      const { cars } = routeShape(route, 0);
      for (let i = 1; i < cars.length; i++) {
        const gap = Math.hypot(cars[i].x - cars[i - 1].x, cars[i].y - cars[i - 1].y);
        expect(gap, route.id).toBeGreaterThanOrEqual(cars[i].length - 0.01);
      }
    }
  });

  it('puts the two lines of a double route on either side, clear of each other', () => {
    const lanes = routeLanes(ROUTES);
    expect(Object.values(lanes).filter((lane) => lane !== 0)).toHaveLength(22);
    const [first, second] = [ROUTE('paris-bruxelles-1'), ROUTE('paris-bruxelles-2')];
    expect([lanes[first.id], lanes[second.id]].sort()).toEqual([-1, 1]);
    const a = routeShape(first, lanes[first.id]).mid;
    const b = routeShape(second, lanes[second.id]).mid;
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(CAR_WIDTH);
    expect(lanes['brest-paris-1']).toBe(0);
  });

  it('shows the whole board and its margin at zoom 1 and stays inside them when zoomed', () => {
    const whole = contentBox(BOARD);
    expect(viewBoxFor(1, { x: 0, y: 0 })).toEqual(whole);
    for (const center of [{ x: 0, y: 0 }, { x: BOARD.width, y: BOARD.height }, { x: 500, y: 300 }]) {
      const box = viewBoxFor(2.5, center);
      expect(box.x).toBeGreaterThanOrEqual(whole.x);
      expect(box.y).toBeGreaterThanOrEqual(whole.y);
      expect(box.x + box.width).toBeLessThanOrEqual(whole.x + whole.width + 1e-9);
      expect(box.y + box.height).toBeLessThanOrEqual(whole.y + whole.height + 1e-9);
    }
    expect(viewBoxFor(99, { x: 600, y: 400 }).width).toBeCloseTo(whole.width / MAX_ZOOM);
    expect(viewBoxFor(0.1, { x: 600, y: 400 }).width).toBe(whole.width);
  });

  it('stretches the board only within the aspect limits', () => {
    expect(stretchFor(0.5)).toBeCloseTo(stretchFor(MIN_ASPECT));
    expect(stretchFor(5)).toBeCloseTo(stretchFor(MAX_ASPECT));
    expect(stretchFor(BOARD.width / BOARD.height)).toBeCloseTo(1);
    expect(boardSize(1.2)).toEqual({ width: BOARD.width * 1.2, height: BOARD.height });
  });

  it('draws a ticket arc from city to city with a smooth control point', () => {
    const arc = ticketArc('Cadiz', 'Stockholm');
    expect(arc.d).toMatch(/^M /);
    expect(arc.d).toContain(' Q ');
    expect(arc.from).not.toEqual(arc.to);
  });

  it('keeps wagons readable and cities apart at both ends of the stretch', () => {
    const lanes = routeLanes(ROUTES);
    for (const sx of [stretchFor(MIN_ASPECT), stretchFor(MAX_ASPECT)]) {
      for (const route of ROUTES) {
        expect(routeShape(route, lanes[route.id], sx).cars[0].length, route.id).toBeGreaterThan(CAR_WIDTH * 0.7);
      }
      for (let i = 0; i < CITIES.length; i++) {
        for (let j = i + 1; j < CITIES.length; j++) {
          const a = cityPoint(CITIES[i], sx);
          const b = cityPoint(CITIES[j], sx);
          expect(Math.hypot(a.x - b.x, a.y - b.y), `${CITIES[i]} ${CITIES[j]}`).toBeGreaterThan(CITY_RADIUS * 3);
        }
      }
    }
  });
});

describe('text', () => {
  const state = started();
  const view = (id: string | null = 'p1'): PlayerView => viewFor(state, id);

  it('names players, and calls the viewer "You"', () => {
    expect(nameFor(view(), 'p1', 'p1')).toBe('You');
    expect(nameFor(view(), 'p2', 'p1')).toBe('Bob');
    expect(nameFor(view(), 'p1', 'p1', 'vi')).toBe('Bạn');
    expect(routeName('brest-paris-1')).toBe('Brest – Paris');
  });

  it('localizes common Vietnamese card and status text', () => {
    expect(cardLabel('red', 'vi')).toBe('Đỏ');
    expect(cardLabel('locomotive', 'vi')).toBe('Đầu máy');
    expect(statusText(view('p1'), 'p1', 'vi')).toBe('Lượt của bạn');
    expect(statusText({ ...viewFor(state, 'p1'), phase: 'drawSecond' }, 'p1', 'vi')).toBe('Rút thẻ thứ hai');
    expect(logText({ kind: 'drawDeck', playerId: 'p2' }, view(), 'p1', 'vi')).toBe('Bob đã rút một thẻ từ chồng bài');
    expect(logText({ kind: 'claim', playerId: 'p2', routeId: 'brest-paris-1', points: 4 }, view(), 'p1', 'vi'))
      .toBe('Bob đã chiếm Brest – Paris (+4)');
  });

  it('writes a line for every kind of event', () => {
    const entries: LogEntry[] = [
      { kind: 'start' },
      { kind: 'drawDeck', playerId: 'p2' },
      { kind: 'drawMarket', playerId: 'p2', card: 'red' },
      { kind: 'marketReset' },
      { kind: 'drawTickets', playerId: 'p1' },
      { kind: 'keepTickets', playerId: 'p1', kept: 1, offered: 3 },
      { kind: 'claim', playerId: 'p2', routeId: 'brest-paris-1', points: 4 },
      { kind: 'tunnel', playerId: 'p1', routeId: 'zurich-venezia-1', extra: 0, revealed: [] },
      { kind: 'tunnel', playerId: 'p1', routeId: 'zurich-venezia-1', extra: 2, revealed: ['red', 'locomotive', 'blue'] },
      { kind: 'tunnelGiveUp', playerId: 'p1', routeId: 'zurich-venezia-1' },
      { kind: 'station', playerId: 'p2', city: 'Paris' },
      { kind: 'pass', playerId: 'p2' },
      { kind: 'lastRound', playerId: 'p2' },
      { kind: 'finished' },
    ];
    const lines = entries.map((entry) => logText(entry, view(), 'p1'));
    expect(lines.every((line) => line.length > 0)).toBe(true);
    expect(lines[1]).toBe('Bob drew a card from the deck');
    expect(lines[2]).toBe('Bob took a red card');
    expect(lines[5]).toBe('You kept 1 ticket of 3');
    expect(lines[6]).toBe('Bob claimed Brest – Paris (+4)');
    expect(lines[7]).toMatch(/no extra cards/);
    expect(lines[8]).toMatch(/2 extra cards/);
    // The log never says which card came off the deck.
    expect(lines[1]).not.toMatch(/red|blue|locomotive/);
  });

  it('says what the table is waiting for in each phase', () => {
    const turn = view('p1');
    const mover = turn.active;
    const other = mover === 'p1' ? 'p2' : 'p1';
    const mine = (phase: PlayerView['phase']) => statusText({ ...viewFor(state, mover), phase }, mover);
    expect(mine('turn')).toBe('Your turn');
    expect(statusText({ ...viewFor(state, other), phase: 'turn' }, other)).toMatch(/'s turn$/);
    expect(mine('drawSecond')).toBe('Take a second card');
    expect(mine('tickets')).toBe('Choose the tickets to keep');
    expect(mine('tunnel')).toMatch(/tunnel/);
    expect(statusText({ ...viewFor(state, other), phase: 'drawSecond' }, other)).toMatch(/is taking a second card/);

    const setup = viewFor(createGame([{ id: 'p1', name: 'Ann' }, { id: 'p2', name: 'Bob' }], 3), 'p1');
    expect(statusText(setup, 'p1')).toBe('Choose your starting tickets');
    expect(statusText({ ...setup, you: { ...setup.you!, offer: null }, choosing: ['p2'] }, 'p1')).toBe('Waiting for Bob');

    const done = { ...turn, phase: 'finished' as const, winners: ['p1'] };
    expect(statusText(done, 'p1')).toBe('You win!');
    expect(statusText({ ...done, winners: ['p2'] }, 'p1')).toBe('Bob wins');
    expect(statusText({ ...done, winners: ['p1', 'p2'] }, 'p1')).toBe('You and Bob win');
  });
});

describe('payment choices', () => {
  const range = (min: number, max: number) => ({ minLocomotives: min, maxLocomotives: max });

  it('offers each color the player holds, with the locomotives it may use', () => {
    // Three red, two blue and a locomotive: red needs none, blue needs the locomotive, nothing else is payable.
    const options: PayOptions = { red: range(0, 1), blue: range(1, 1) };
    const choices = paymentChoices(options, 3, ['red', 'red', 'red', 'blue', 'blue', 'locomotive']);
    expect(choices.map((c) => c.key)).toEqual(['red', 'blue']);
    expect(choices[0]).toMatchObject({ color: 'red', min: 0, max: 1 });
    expect(choices[1]).toMatchObject({ color: 'blue', min: 1, max: 1 });
  });

  it('lists locomotives-only once, not once for every color', () => {
    // A gray route paid with three locomotives is possible in every color.
    const options: PayOptions = Object.fromEntries(['red', 'blue', 'green', 'yellow'].map((color) => [color, range(3, 3)]));
    const choices = paymentChoices(options, 3, ['locomotive', 'locomotive', 'locomotive']);
    expect(choices).toEqual([{ key: 'locomotive', color: null, min: 3, max: 3 }]);
  });

  it('keeps a colored choice below the full length when locomotives could cover everything', () => {
    const options: PayOptions = { black: range(0, 3) };
    const choices = paymentChoices(options, 3, ['black', 'locomotive', 'locomotive', 'locomotive']);
    expect(choices.map((c) => [c.key, c.min, c.max])).toEqual([['black', 0, 2], ['locomotive', 3, 3]]);
  });

  it('offers nothing when the hand cannot pay', () => {
    expect(paymentChoices({}, 3, ['red'])).toEqual([]);
  });
});
