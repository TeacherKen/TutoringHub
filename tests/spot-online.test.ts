import { describe, expect, it } from "vitest";
import { claim, cleanSpot, isOver, scoreOf, type Found } from "@/lib/games/spotOnline";

const none = (): Found => Array(8).fill(null);

describe("Spot the Difference online", () => {
  it("the first to claim a difference gets it", () => {
    let f = claim(none(), 3, 1);
    f = claim(f, 3, 0); // Mr Ken a moment too late
    expect(f[3]).toBe(1);
    expect(scoreOf(f)).toEqual([0, 1]);
  });
  it("ends at 5, or when all 8 are found", () => {
    let f = none();
    for (let i = 0; i < 4; i++) f = claim(f, i, 0);
    expect(isOver(f)).toBe(false);
    f = claim(f, 4, 0);
    expect(isOver(f)).toBe(true);
    expect(claim(f, 5, 1)).toBe(f); // nothing more after the end
    const draw: Found = [0, 0, 0, 0, 1, 1, 1, 1];
    expect(isOver(draw)).toBe(true);
  });
  it("checks messages from the other screen", () => {
    expect(cleanSpot({ type: "host", game: 5, level: "hard", name: "Angela" })).toEqual({ type: "host", game: 5, level: "hard", name: "Angela" });
    expect(cleanSpot({ type: "host", game: 5, level: "super" })).toBeNull();
    expect(cleanSpot({ type: "claim", game: 5, i: 9 })).toBeNull();
    expect(cleanSpot({ type: "claim", game: 5, i: 2 })).toEqual({ type: "claim", game: 5, i: 2 });
    expect(cleanSpot({ type: "state", game: 5, level: "easy", found: [0, 1, null, null, null, null, null, 2] })).toBeNull();
    expect(cleanSpot({ type: "state", game: 5, level: "easy", found: [0, 1, null, null, null, null, null, null] })?.type).toBe("state");
    expect(cleanSpot({ type: "join", game: -1 })).toBeNull();
    expect(cleanSpot({ type: "hack", game: 1 })).toBeNull();
  });
});
