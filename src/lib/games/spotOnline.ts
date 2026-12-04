// Spot the Difference online: Mr Ken and a student race on their own screens. The student's room
// hosts the game (it picks the puzzle and keeps the score), Mr Ken's lesson page joins it.
// Messages travel over the live connection on a channel named after the student's room link.

import { DIFFS, WIN, type SpotLevel } from "./spot";

export const spotChannel = (token: string) => `tutoringhub-spot-${token}`;

/** Player 0 is Mr Ken, player 1 is the student. */
export type Who = 0 | 1;
export type Found = (Who | null)[];
export type SpotPeer = "tutor" | "student";

export type SpotMsg =
  /** The student's room: "come and play this puzzle" (sent every few seconds while waiting). */
  | { type: "host"; game: number; level: SpotLevel; name: string }
  /** Mr Ken's page: "I'm in this game" (also every few seconds, so the room knows he's still there). */
  | { type: "join"; game: number }
  /** The room: the score (who found which). The room decides who was first. */
  | { type: "state"; game: number; found: Found; level: SpotLevel; name: string }
  /** Mr Ken's page: "I found this one". */
  | { type: "claim"; game: number; i: number }
  /** Mr Ken's page asks for a new puzzle after a game. */
  | { type: "again"; game: number }
  /** Either side left. */
  | { type: "end"; game: number };

const LEVELS = new Set(["easy", "medium", "hard"]);
const isGame = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) < 2 ** 31;

/** Checks a message from the other screen before using it. */
export function cleanSpot(raw: unknown): SpotMsg | null {
  if (!raw || typeof raw !== "object") return null;
  const d = raw as Record<string, unknown>;
  if (!isGame(d.game)) return null;
  const game = d.game;
  const name = typeof d.name === "string" ? d.name.slice(0, 30) : "";
  const level = typeof d.level === "string" && LEVELS.has(d.level) ? (d.level as SpotLevel) : null;
  switch (d.type) {
    case "host":
      return level ? { type: "host", game, level, name } : null;
    case "join":
    case "again":
    case "end":
      return { type: d.type, game };
    case "claim":
      return Number.isInteger(d.i) && (d.i as number) >= 0 && (d.i as number) < DIFFS ? { type: "claim", game, i: d.i as number } : null;
    case "state": {
      if (!level || !Array.isArray(d.found) || d.found.length !== DIFFS) return null;
      if (!d.found.every((f) => f === 0 || f === 1 || f === null)) return null;
      return { type: "state", game, found: d.found as Found, level, name };
    }
    default:
      return null;
  }
}

export const scoreOf = (found: Found): [number, number] => [found.filter((f) => f === 0).length, found.filter((f) => f === 1).length];

/** The game is over when someone has 5, or all 8 are found. */
export function isOver(found: Found): boolean {
  const [a, b] = scoreOf(found);
  return a >= WIN || b >= WIN || found.every((f) => f !== null);
}

/** The room (the referee) gives a difference to whoever claimed it first. */
export function claim(found: Found, i: number, who: Who): Found {
  if (i < 0 || i >= found.length || found[i] !== null || isOver(found)) return found;
  const next = [...found];
  next[i] = who;
  return next;
}
