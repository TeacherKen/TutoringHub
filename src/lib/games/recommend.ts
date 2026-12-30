// Games to suggest to a family for home, picked from what the child is learning (their topic names).
import { gameById, type GameId } from "@/lib/games";

export type GamePick = { id: GameId; why: string };

// Topic words → games (best first). The first rule a topic matches wins for that topic.
const RULES: { words: RegExp; games: GameId[]; why: string }[] = [
  { words: /fraction|denominator|numerator|mixed number|equivalent/, games: ["fc", "ff", "fp"], why: "fractions" },
  { words: /division|divide|times table|multiplication fact|tables? facts|\b\d+ ?x\b|×/, games: ["football", "tt"], why: "times tables" },
  { words: /multipl|common multiple|factor|lcm|hcf/, games: ["mn", "tt"], why: "multiplying" },
  { words: /word problem|problem sum|multi-step/, games: ["bp", "qm"], why: "problem solving" },
  { words: /money|change|baht|dollar|coin|cost|price/, games: ["ms", "ls", "pb"], why: "money" },
  { words: /time|clock|o'?clock|minute|hour/, games: ["ck", "cq"], why: "telling the time" },
  { words: /add|subtract|plus|minus|number bond|mental/, games: ["qm", "mn"], why: "quick sums" },
];

// For the youngest (ages 5–8: football, pizza fractions, piggy bank) vs older children.
const YOUNG_ONLY = new Set<GameId>(["fp", "pb"]);
const OLDER_ONLY = new Set<GameId>(["fc", "ff", "mn", "bp", "ls"]);

/** Up to `max` games for a child: from their topics (practising now first), then a thinking game for fun. */
export function recommendGames(topics: { name: string; status: string }[], max = 4): GamePick[] {
  const order = [...topics].sort((a, b) => rank(a.status) - rank(b.status));
  const young = order.some((t) => /\b(2|3|4|5) times|\bx ?[2-5]\b|count|number bond/.test(t.name.toLowerCase())) && !order.some((t) => /fraction|multi-step|3-digit|2-digit/.test(t.name.toLowerCase()));
  const picks: GamePick[] = [];
  const add = (id: GameId, why: string) => {
    if (picks.length >= max || picks.some((p) => p.id === id) || !gameById(id)) return;
    if (young && OLDER_ONLY.has(id)) return;
    if (!young && YOUNG_ONLY.has(id)) return;
    picks.push({ id, why });
  };
  for (const t of order) {
    const name = t.name.toLowerCase();
    const rule = RULES.find((r) => r.words.test(name));
    if (rule) for (const g of rule.games.slice(0, 2)) add(g, `For ${rule.why}`);
  }
  // Always room for one thinking game (they're the fun ones).
  if (picks.length >= max) picks.pop();
  add(young ? "ns" : "sb", "A thinking puzzle, for fun");
  for (const g of ["qm", "sp", "mn"] as GameId[]) add(g, g === "qm" ? "Quick sums" : "Just for fun");
  return picks;
}

const rank = (s: string) => (s === "learning" ? 0 : s === "next" ? 1 : 2);
