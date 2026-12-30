import { describe, expect, it } from "vitest";
import { recommendGames } from "@/lib/games/recommend";
import { gameById } from "@/lib/games";

const t = (status: string, ...names: string[]) => names.map((name) => ({ name, status }));

describe("games suggested for home", () => {
  it("times tables and division (a younger child): football and the sprint first, no fraction games", () => {
    const ids = recommendGames([...t("learning", "times tables 2s to 10s", "dot arrays", "division using times tables"), ...t("got_it", "4 times table", "5 times table")]).map((p) => p.id);
    expect(ids.slice(0, 2)).toEqual(["football", "tt"]);
    expect(ids.some((id) => ["fc", "ff", "fp"].includes(id))).toBe(false);
    expect(ids).toHaveLength(4);
  });

  it("fractions and multiplication (an older child): fraction games, a multiplying game and a thinking puzzle", () => {
    const ids = recommendGames(t("learning", "fractions with common denominators", "multiplication problem sums", "division facts", "lowest common multiple")).map((p) => p.id);
    expect(ids).toContain("fc");
    expect(ids).toContain("sb");
    expect(ids).not.toContain("fp");
    expect(ids).toHaveLength(4);
  });

  it("no topics yet: still some games, all real and different", () => {
    const picks = recommendGames([]);
    expect(picks.length).toBeGreaterThanOrEqual(3);
    expect(new Set(picks.map((p) => p.id)).size).toBe(picks.length);
    for (const p of picks) expect(gameById(p.id)).not.toBeNull();
  });
});
