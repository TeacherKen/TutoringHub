import { describe, expect, it } from "vitest";
import { DIFFS, SPOT_THEMES, hitDiff, makePuzzle, visible, type SpotLevel } from "@/lib/games/spot";

const overlap = (a: { x0: number; y0: number; x1: number; y1: number }, b: typeof a) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));

describe("Spot the Difference puzzles", () => {
  for (const level of ["easy", "medium", "hard"] as SpotLevel[]) {
    for (const theme of SPOT_THEMES) {
      it(`${level} ${theme.id}: always 8 separate differences that a tap finds`, () => {
        for (let seed = 1; seed <= 60; seed++) {
          const p = makePuzzle(seed * 101, level, theme.id);
          expect(p.diffs).toHaveLength(DIFFS);
          for (let i = 0; i < p.diffs.length; i++) {
            for (let j = i + 1; j < p.diffs.length; j++) expect(overlap(p.diffs[i].rect, p.diffs[j].rect)).toBe(0);
            const d = p.diffs[i];
            const none = Array(DIFFS).fill(false);
            expect(hitDiff(p, none, d.cx, d.cy)).toBe(i);
            // the change really is there: the two pictures differ for that thing
            const it = p.items.find((x) => x.id === d.item)!;
            expect(JSON.stringify(it.a) !== JSON.stringify(it.b)).toBe(true);
            if (!it.a.hidden && !it.b.hidden) expect(visible(it, it.a).x1).toBeGreaterThan(0);
          }
        }
      });
    }
  }
  it("the same seed makes the same puzzle, a new seed a new one", () => {
    expect(JSON.stringify(makePuzzle(42, "medium"))).toBe(JSON.stringify(makePuzzle(42, "medium")));
    expect(JSON.stringify(makePuzzle(42, "medium"))).not.toBe(JSON.stringify(makePuzzle(43, "medium")));
  });
  it("a tap away from every difference misses", () => {
    const p = makePuzzle(7, "easy");
    const none = Array(DIFFS).fill(false);
    let misses = 0;
    for (let x = 0.02; x < 1; x += 0.05) for (let y = 0.02; y < 1; y += 0.05) if (hitDiff(p, none, x, y) === -1) misses++;
    expect(misses).toBeGreaterThan(200);
  });
});

it("puzzles don't depend on how a browser sorts (an iPad and a laptop must make the same puzzle)", async () => {
  const { readFileSync } = await import("node:fs");
  const code = readFileSync(new URL("../src/lib/games/spot.ts", import.meta.url), "utf8");
  expect(code).not.toMatch(/sort\(\s*\(\)\s*=>/);
});
