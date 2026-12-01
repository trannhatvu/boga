export type Session = { code: string; token: string };

export type SeatStorage = {
  loadSession: () => Session | null;
  saveSession: (session: Session | null) => void;
  /** Every seat this browser has held, by room code. */
  savedSeats: () => Record<string, string>;
  saveSeat: (code: string, token: string | null) => void;
};

/**
 * Browser storage for reconnecting, namespaced per game (`<prefix>.session`, `<prefix>.seats`)
 * so games on one domain never read each other's seats.
 *
 * The session is per tab (sessionStorage): it survives a refresh, which is what reconnecting
 * needs, but a second tab gets its own seat instead of stealing the first one's. The seats are
 * per browser (localStorage) so a game left for the menu can be resumed later.
 */
export function createSeatStorage(prefix: string): SeatStorage {
  const sessionKey = `${prefix}.session`;
  const seatsKey = `${prefix}.seats`;

  const savedSeats = (): Record<string, string> => {
    try {
      return JSON.parse(localStorage.getItem(seatsKey) ?? '{}') as Record<string, string>;
    } catch {
      return {};
    }
  };

  return {
    savedSeats,
    loadSession() {
      try {
        const raw = sessionStorage.getItem(sessionKey);
        return raw ? (JSON.parse(raw) as Session) : null;
      } catch {
        return null;
      }
    },
    saveSession(session) {
      try {
        if (session) sessionStorage.setItem(sessionKey, JSON.stringify(session));
        else sessionStorage.removeItem(sessionKey);
      } catch {
        // Private browsing can refuse storage; the game still works, a refresh just loses the seat.
      }
    },
    saveSeat(code, token) {
      try {
        const seats = savedSeats();
        if (token) seats[code] = token;
        else delete seats[code];
        localStorage.setItem(seatsKey, JSON.stringify(seats));
      } catch {
        // Storage refused: resuming from the menu just is not offered.
      }
    },
  };
}
