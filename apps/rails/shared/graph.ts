import { CITIES, ROUTES, TICKETS } from './maps/europe';
import type { PlayerId, RouteDef, TicketDef } from './types';

export const ROUTE_BY_ID: Readonly<Record<string, RouteDef>> = Object.fromEntries(ROUTES.map((route) => [route.id, route]));
export const TICKET_BY_ID: Readonly<Record<string, TicketDef>> = Object.fromEntries(TICKETS.map((ticket) => [ticket.id, ticket]));

/** Routes touching each city. */
export const ROUTES_AT: Readonly<Record<string, RouteDef[]>> = Object.fromEntries(
  CITIES.map((city) => [city, ROUTES.filter((route) => route.from === city || route.to === city)]),
);

/** The other line of a double route, if there is one. */
export function twinOf(route: RouteDef): RouteDef | undefined {
  return ROUTES.find((other) => other.id !== route.id && other.from === route.from && other.to === route.to);
}

class DisjointSet {
  private parent = new Map<string, string>();

  find(city: string): string {
    let root = city;
    while ((this.parent.get(root) ?? root) !== root) root = this.parent.get(root)!;
    // Path compression keeps repeated lookups cheap.
    let node = city;
    while (node !== root) {
      const next = this.parent.get(node)!;
      this.parent.set(node, root);
      node = next;
    }
    return root;
  }

  union(a: string, b: string): void {
    this.parent.set(this.find(a), this.find(b));
  }
}

function connectionsOf(routeIds: Iterable<string>): DisjointSet {
  const set = new DisjointSet();
  for (const id of routeIds) {
    const route = ROUTE_BY_ID[id];
    set.union(route.from, route.to);
  }
  return set;
}

export type TicketOutcome = {
  /** Ticket points: completed tickets add their value and the others subtract it. */
  points: number;
  completed: string[];
  /** The routes borrowed through stations, which gave this result. */
  borrowed: string[];
};

/**
 * Scores a player's tickets. Each station may borrow one route that another player has
 * claimed at the station's city, to help connect tickets. The best combination of borrowed
 * routes is used: most points first, then most completed tickets.
 */
export function evaluateTickets(
  playerId: PlayerId,
  ticketIds: readonly string[],
  routeOwners: Readonly<Record<string, PlayerId>>,
  stationCities: readonly string[],
): TicketOutcome {
  const own = Object.keys(routeOwners).filter((id) => routeOwners[id] === playerId);
  const options = stationCities.map((city) =>
    ROUTES_AT[city].filter((route) => routeOwners[route.id] !== undefined && routeOwners[route.id] !== playerId).map((route) => route.id),
  );

  let best: TicketOutcome | null = null;
  const choose = (index: number, borrowed: string[]): void => {
    if (index === options.length) {
      const connections = connectionsOf([...own, ...borrowed]);
      const completed: string[] = [];
      let points = 0;
      for (const id of ticketIds) {
        const ticket = TICKET_BY_ID[id];
        if (connections.find(ticket.from) === connections.find(ticket.to)) {
          completed.push(id);
          points += ticket.points;
        } else {
          points -= ticket.points;
        }
      }
      if (!best || points > best.points || (points === best.points && completed.length > best.completed.length)) {
        best = { points, completed, borrowed };
      }
      return;
    }
    choose(index + 1, borrowed);
    for (const id of options[index]) choose(index + 1, [...borrowed, id]);
  };
  choose(0, []);
  return best!;
}

/**
 * Length of the longest continuous path along the given routes. A path may pass through a city
 * more than once but never uses the same route twice. Routes borrowed through stations do not count.
 */
export function longestPath(routeIds: readonly string[]): number {
  const edges = routeIds.map((id) => ROUTE_BY_ID[id]);
  const at = new Map<string, number[]>();
  edges.forEach((edge, index) => {
    for (const city of [edge.from, edge.to]) {
      const list = at.get(city) ?? [];
      list.push(index);
      at.set(city, list);
    }
  });

  const used = new Array<boolean>(edges.length).fill(false);
  let best = 0;
  const walk = (city: string, length: number): void => {
    if (length > best) best = length;
    for (const index of at.get(city) ?? []) {
      if (used[index]) continue;
      used[index] = true;
      const edge = edges[index];
      walk(edge.from === city ? edge.to : edge.from, length + edge.length);
      used[index] = false;
    }
  };
  for (const city of at.keys()) walk(city, 0);
  return best;
}
