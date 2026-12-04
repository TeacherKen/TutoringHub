// Spot the Difference: makes a new puzzle every game. A busy scene is built from Kenney pictures,
// then 8 things are changed in one of the two copies (something missing, swapped, recoloured,
// flipped or resized). The game knows exactly where each change is, so a tap can be checked.
// Everything is in fractions of the picture (0 to 1), so it works at any size. Same seed, same puzzle.

import { SPOT_SPRITES, type SpotSprite } from "./spotSprites";

export type SpotLevel = "easy" | "medium" | "hard";
export type DiffKind = "missing" | "swap" | "colour" | "flip" | "size";

/** How one thing looks in one of the two pictures. */
export type Look = { hidden?: boolean; sprite?: SpotSprite; flip?: boolean; hue?: number; scale?: number };
/** One thing in the scene: x is its middle, y where it stands (the bottom of the drawing), w its width. */
export type SpotItem = { id: number; sprite: SpotSprite; x: number; y: number; w: number; flip: boolean; a: Look; b: Look };
export type Rect = { x0: number; y0: number; x1: number; y1: number };
/** One of the 8 differences: where it is (tapping anywhere in here counts) and what changed. */
export type SpotDiff = { item: number; kind: DiffKind; rect: Rect; cx: number; cy: number };
export type SpotPuzzle = { seed: number; level: SpotLevel; theme: SpotTheme; items: SpotItem[]; diffs: SpotDiff[] };

type Zone = "far" | "ground" | "sky" | "any";
type Group = { from: string[]; zone: Zone; size: [number, number]; weight: number };
/** bg: the background picture (a strip across the top, or the whole picture when full); horizon: where the ground starts;
 * depth: things further down are bigger; even: sizes are by area, so tall thin things don't tower over the rest. */
export type SpotTheme = { id: string; name: string; bg: string; ground: string; horizon: number; depth: boolean; full?: boolean; even?: boolean; groups: Group[] };

export const DIFFS = 8;

const S = (...srcs: string[]) => srcs;
const ANIMALS = (...names: string[]) => names.map((n) => `animals/${n}.png`);
const IN = (scene: string, ...names: string[]) => names.map((n) => `spot/${scene}/${n}.png`);
const PEOPLE = S(
  "heroes/femaleAdventurer_idle.png",
  "heroes/femalePerson_idle.png",
  "heroes/maleAdventurer_idle.png",
  "heroes/malePerson_idle.png",
  "heroes/femaleAdventurer_cheer0.png",
  "heroes/femalePerson_cheer0.png",
  "heroes/maleAdventurer_cheer0.png",
  "heroes/malePerson_cheer0.png",
  "heroes/maleAdventurer_kick.png",
  "heroes/femalePerson_run0.png",
  "heroes/maleAdventurer_run0.png",
);

const FOOD = SPOT_SPRITES.filter((s) => s.g === "food").map((s) => s.src.slice("spot/food/".length, -4));
const ROOM = SPOT_SPRITES.filter((s) => s.g === "stuff").map((s) => s.src);

export const SPOT_THEMES: SpotTheme[] = [
  {
    id: "park",
    name: "Sunny Park",
    bg: "park",
    ground: "#23bf76",
    horizon: 0.27,
    depth: true,
    groups: [
      { from: S("scene/tree.png", "scene/treePine.png"), zone: "far", size: [0.145, 0.189], weight: 5 },
      { from: S("scene/house1.png", "scene/houseSmall1.png", "market/stall.png"), zone: "far", size: [0.189, 0.246], weight: 2 },
      { from: S("scene/bush1.png", "scene/bush3.png", "garden/bush.png", "garden/grass.png", "shop/u_plant.png", "garden/mushroomRed.png", "garden/rock.png"), zone: "ground", size: [0.102, 0.145], weight: 4 },
      { from: PEOPLE, zone: "ground", size: [0.109, 0.131], weight: 6 },
      { from: ANIMALS("dog", "rabbit", "duck", "chick", "pig", "frog", "goat", "horse", "owl", "parrot"), zone: "ground", size: [0.109, 0.131], weight: 6 },
      { from: S("shop/apple.png", "shop/banana.png", "shop/icecream.png", "shop/juice.png", "shop/kite.png", "shop/teddy.png", "shop/car.png", "shop/candy.png", "shop/cookie.png", "pirate/ball.png", "garden/sign.png", "garden/fence.png", "shop/u_basket.png", "shop/bubbletea.png", "race/car_red.png", "race/car_blue.png"), zone: "ground", size: [0.08, 0.109], weight: 9 },
    ],
  },
  {
    id: "forest",
    name: "Forest Camp",
    bg: "forest",
    ground: "#1ebc9e",
    horizon: 0.27,
    depth: true,
    groups: [
      { from: S("scene/treePine.png", "scene/tree.png"), zone: "far", size: [0.145, 0.189], weight: 7 },
      { from: S("scene/treePine.png"), zone: "ground", size: [0.131, 0.174], weight: 2 },
      { from: S("scene/bush1.png", "scene/bush3.png", "garden/mushroomRed.png", "garden/rock.png", "garden/grass.png", "garden/plantPurple.png"), zone: "ground", size: [0.094, 0.131], weight: 5 },
      { from: PEOPLE, zone: "ground", size: [0.109, 0.131], weight: 6 },
      { from: ANIMALS("bear", "owl", "rabbit", "goat", "dog", "horse", "frog", "snake", "panda"), zone: "ground", size: [0.109, 0.131], weight: 6 },
      { from: S("items/axe.png", "items/pot.png", "items/stew.png", "items/torch.png", "items/water.png", "items/minecart.png", "items/hammer.png", "items/shovel.png", "items/fishingpole.png", "items/meat.png", "items/fish.png", "pirate/chest.png", "items/bow.png", "garden/sign.png", "shop/u_basket.png"), zone: "ground", size: [0.08, 0.109], weight: 9 },
    ],
  },
  {
    id: "farm",
    name: "Autumn Farm",
    bg: "farm",
    ground: "#f78d3b",
    horizon: 0.27,
    depth: true,
    groups: [
      { from: S("scene/treePineOrange.png", "scene/tree.png"), zone: "far", size: [0.145, 0.189], weight: 5 },
      { from: S("scene/house1.png", "scene/houseSmall1.png", "market/stall.png"), zone: "far", size: [0.189, 0.246], weight: 3 },
      { from: S("scene/bush1.png", "garden/bush.png", "garden/grass.png", "garden/rock.png", "shop/u_plant.png"), zone: "ground", size: [0.102, 0.131], weight: 3 },
      { from: PEOPLE, zone: "ground", size: [0.109, 0.131], weight: 6 },
      { from: ANIMALS("pig", "goat", "horse", "chick", "duck", "dog", "rabbit", "giraffe", "owl"), zone: "ground", size: [0.109, 0.131], weight: 7 },
      { from: S("items/wheat.png", "items/seed.png", "shop/apple.png", "shop/u_basket.png", "garden/fence.png", "items/shovel.png", "items/water.png", "garden/sign.png", "shop/milk.png", "items/pot.png", "items/minecart.png", "items/hammer.png", "shop/banana.png"), zone: "ground", size: [0.08, 0.109], weight: 9 },
    ],
  },
  {
    id: "beach",
    name: "Treasure Beach",
    bg: "beach",
    ground: "#f0e3c2",
    horizon: 0.27,
    depth: true,
    groups: [
      { from: S("scene/treePalm.png"), zone: "far", size: [0.16, 0.203], weight: 5 },
      { from: S("scene/treePalm.png"), zone: "ground", size: [0.145, 0.174], weight: 2 },
      { from: PEOPLE, zone: "ground", size: [0.109, 0.131], weight: 6 },
      { from: ANIMALS("parrot", "monkey", "penguin", "duck", "frog", "snake", "hippo", "elephant", "zebra"), zone: "ground", size: [0.109, 0.131], weight: 6 },
      { from: S("items/boat.png", "items/shell.png", "items/fish.png", "pirate/chest.png", "pirate/coin.png", "pirate/ball.png", "shop/icecream.png", "shop/juice.png", "shop/bubbletea.png", "shop/u_fish.png", "items/fishingpole.png", "gems/gemBlue.png", "gems/gemRed.png", "gems/gemGreen.png", "gems/gemYellow.png", "shop/u_drinks.png", "shop/kite.png"), zone: "ground", size: [0.08, 0.109], weight: 10 },
    ],
  },
  {
    id: "snow",
    name: "Snowy Castle",
    bg: "castle",
    ground: "#b7e7fa",
    horizon: 0.27,
    depth: true,
    groups: [
      { from: S("scene/treePineSnow.png", "scene/treeSnow.png"), zone: "far", size: [0.145, 0.189], weight: 5 },
      { from: S("scene/castleSmall.png", "scene/towerSmall.png", "scene/houseSmall1.png"), zone: "far", size: [0.16, 0.217], weight: 2 },
      { from: S("scene/treePineSnow.png", "scene/treeSnow.png"), zone: "ground", size: [0.131, 0.16], weight: 2 },
      { from: PEOPLE, zone: "ground", size: [0.109, 0.131], weight: 6 },
      { from: ANIMALS("penguin", "owl", "rabbit", "panda", "bear", "dog", "elephant", "parrot", "monkey"), zone: "ground", size: [0.109, 0.131], weight: 7 },
      { from: S("items/stew.png", "items/water.png", "gems/gemBlue.png", "gems/gemRed.png", "gems/gemYellow.png", "shop/teddy.png", "shop/cookie.png", "shop/milk.png", "garden/sign.png", "items/torch.png", "pirate/chest.png", "items/pot.png", "shop/candy.png", "dice/die_red.png", "items/minecart.png"), zone: "ground", size: [0.08, 0.109], weight: 9 },
    ],
  },
  {
    id: "space",
    name: "Space Party",
    bg: "space",
    ground: "#120c26",
    horizon: 0,
    depth: false,
    full: true,
    groups: [
      { from: S("space/planet.png", "space/planet2.png"), zone: "any", size: [0.145, 0.217], weight: 3 },
      { from: S("space/ufo.png", "space/ufo_pink.png", "space/ufo_yellow.png"), zone: "any", size: [0.131, 0.174], weight: 6 },
      { from: S("aliens/alienBeige_square.png", "aliens/alienBlue_square.png", "aliens/alienGreen_round.png", "aliens/alienPink_round.png", "aliens/alienYellow_suit.png"), zone: "any", size: [0.087, 0.116], weight: 8 },
      { from: S("robots/rocket_blue.png", "robots/rocket_red.png", "robots/blue_jump.png", "robots/red_jump.png", "heroes/robot_idle.png", "heroes/zombie_idle.png"), zone: "any", size: [0.102, 0.131], weight: 6 },
      { from: S("space/star.png", "gems/gemBlue.png", "gems/gemRed.png", "gems/gemGreen.png", "gems/gemYellow.png", "gems/sparkle.png", "pirate/coin.png"), zone: "any", size: [0.065, 0.087], weight: 8 },
    ],
  },
  {
    id: "xmas",
    name: "Christmas Village",
    bg: "pines",
    ground: "#b7e7fb",
    horizon: 0.27,
    depth: true,
    even: true,
    groups: [
      { from: IN("xmas", "treeDecorated", "treePine", "treePineSnow", "treePineSnowRound", "treePineSnowed"), zone: "far", size: [0.17, 0.21], weight: 6 },
      { from: IN("xmas", "cabinDoor", "cabinWindowLarge"), zone: "far", size: [0.2, 0.25], weight: 3 },
      { from: IN("xmas", "treeDecorated", "treePine", "treePineSnow", "treePineSnowRound"), zone: "ground", size: [0.15, 0.18], weight: 2 },
      { from: PEOPLE, zone: "ground", size: [0.12, 0.14], weight: 5 },
      { from: ANIMALS("penguin", "owl", "rabbit", "bear", "dog", "horse", "goat", "panda"), zone: "ground", size: [0.11, 0.13], weight: 5 },
      { from: IN("xmas", "snowman", "snowmanFancy", "present", "presentLow", "presentRound", "candyCane", "candyCaneMint", "lightpost", "sled", "wreath", "bench", "trainLocomotive", "trainTender", "trainWagon", "trainWagonFlat", "snowFort"), zone: "ground", size: [0.1, 0.13], weight: 11 },
    ],
  },
  {
    id: "reef",
    name: "Coral Reef",
    bg: "reef",
    ground: "#2a7fc0",
    horizon: 0.6,
    depth: true,
    full: true,
    even: true,
    groups: [
      { from: [...IN("reef", "fish0", "fish1", "fish2", "fish3", "fish4", "fish5", "fish6", "fish7", "fish8", "fish9", "puffer1", "puffer2", "shark1", "shark2")], zone: "sky", size: [0.1, 0.13], weight: 12 },
      { from: IN("reef", "weedGreen0", "weedGreen2", "weedGreen4", "weedGreen6", "weedGreen8", "weedGreen10", "weedPink0", "weedPink4", "weedPink6", "coral2", "coral4", "rock0", "rock2"), zone: "far", size: [0.13, 0.16], weight: 5 },
      { from: IN("reef", "weedGreen1", "weedGreen3", "weedGreen5", "weedGreen7", "weedGreen9", "weedGreen11", "weedPink1", "weedPink2", "weedPink3", "weedPink5", "weedPink7", "coral1", "coral3", "rock1", "rock3"), zone: "ground", size: [0.1, 0.13], weight: 6 },
      { from: IN("reef", "bones0", "bones1", "bones3", "bones5", "bones7", "bones9"), zone: "ground", size: [0.09, 0.11], weight: 2 },
      { from: S("pirate/chest.png", "pirate/coin.png", "items/shell.png", "gems/gemBlue.png", "gems/gemRed.png", "gems/gemGreen.png", "gems/gemYellow.png", "items/boat.png"), zone: "ground", size: [0.08, 0.1], weight: 3 },
    ],
  },
  {
    id: "picnic",
    name: "Big Picnic",
    bg: "picnic",
    ground: "#23bf76",
    horizon: 0.27,
    depth: true,
    full: true,
    even: true,
    groups: [
      { from: S("scene/tree.png", "scene/treePine.png"), zone: "far", size: [0.2, 0.25], weight: 4 },
      { from: PEOPLE, zone: "ground", size: [0.12, 0.14], weight: 5 },
      { from: ANIMALS("dog", "rabbit", "duck", "chick", "pig", "frog", "goat", "owl", "parrot"), zone: "ground", size: [0.11, 0.13], weight: 4 },
      { from: IN("food", ...FOOD), zone: "ground", size: [0.085, 0.11], weight: 16 },
    ],
  },
  {
    id: "candy",
    name: "Candy Land",
    bg: "candy",
    ground: "#f9a3e0",
    horizon: 0.27,
    depth: true,
    even: true,
    groups: [
      { from: IN("candy", "hillCaneChocoTop", "hillCaneGreenTop", "hillCanePinkTop", "hillCaneRedTop", "canePink"), zone: "far", size: [0.13, 0.17], weight: 4 },
      { from: IN("candy", "lollipopFruitGreen", "lollipopFruitRed", "lollipopFruitYellow", "lollipopGreen", "lollipopRed", "lollipopWhiteGreen", "lollipopWhiteRed"), zone: "ground", size: [0.11, 0.13], weight: 4 },
      { from: IN("candy", "candyBlue", "candyGreen", "candyRed", "candyYellow", "canePinkSmall", "cherry", "cookieBrown", "cookieChoco", "cookiePink", "creamChoco", "creamMocca", "creamPink", "creamVanilla", "cupCake", "heart", "waffleChoco", "wafflePink", "waffleWhite"), zone: "ground", size: [0.085, 0.11], weight: 10 },
      { from: IN("food", "cupcake", "donutSprinkles", "iceCreamCone", "iceCream", "sundae", "lollypop", "popsicle", "popsicleChocolate", "cakeBirthday", "muffin", "pudding", "strawberry", "cherries"), zone: "ground", size: [0.085, 0.11], weight: 5 },
      { from: ANIMALS("rabbit", "chick", "pig", "parrot", "monkey", "panda", "giraffe", "owl"), zone: "ground", size: [0.11, 0.13], weight: 4 },
      { from: PEOPLE, zone: "ground", size: [0.12, 0.14], weight: 3 },
    ],
  },
  {
    id: "room",
    name: "Messy Room",
    bg: "room",
    ground: "#d6a068",
    horizon: 0.3,
    depth: true,
    full: true,
    even: true,
    groups: [
      { from: ROOM, zone: "far", size: [0.11, 0.14], weight: 5 },
      { from: ROOM, zone: "ground", size: [0.09, 0.115], weight: 17 },
      { from: S("shop/teddy.png", "pirate/ball.png", "dice/die_red.png", "race/car_red.png", "race/car_blue.png", "shop/kite.png", "cards/chipRedWhite.png", "cards/chipBlueWhite.png", "shop/candy.png", "shop/cookie.png", "shop/juice.png"), zone: "ground", size: [0.08, 0.1], weight: 4 },
      { from: ANIMALS("dog", "rabbit", "parrot"), zone: "ground", size: [0.11, 0.13], weight: 1 },
    ],
  },
];

// n: how many things are packed in; scale: how big they are; hue: how far a colour change goes (degrees);
// grow: how much a resized thing changes; small: prefer small things for the changes.
const LEVELS: Record<SpotLevel, { n: number; scale: number; kinds: DiffKind[]; minBox: number; hue: [number, number]; grow: [number, number]; small: boolean }> = {
  easy: { n: 75, scale: 0.85, kinds: ["missing", "swap", "colour", "size", "missing", "swap", "colour", "flip"], minBox: 0.07, hue: [90, 270], grow: [1.4, 0.7], small: false },
  medium: { n: 110, scale: 0.72, kinds: ["missing", "swap", "colour", "flip", "size", "colour", "swap", "flip"], minBox: 0.06, hue: [70, 140], grow: [1.32, 0.75], small: true },
  hard: { n: 150, scale: 0.62, kinds: ["colour", "flip", "swap", "size", "colour", "flip", "missing", "swap"], minBox: 0.055, hue: [50, 90], grow: [1.28, 0.78], small: true },
};

const BY_SRC = new Map(SPOT_SPRITES.map((s) => [s.src, s]));

/** A small random number maker: the same seed always gives the same numbers. */
export function rng(seed: number) {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/** Where the drawing itself is (not its see-through edges), for a thing as it looks in one picture. */
export function visible(it: SpotItem, look: Look): Rect {
  const s = look.sprite ?? it.sprite;
  const w = it.w * (look.scale ?? 1);
  const h = w / s.a;
  const [l, t, r, b] = s.box;
  const flip = (look.flip ?? false) !== it.flip;
  const left = it.x - w / 2;
  const top = it.y - b * h; // y is where the drawing stands
  const [fl, fr] = flip ? [1 - r, 1 - l] : [l, r];
  return { x0: left + fl * w, y0: top + t * h, x1: left + fr * w, y1: top + b * h };
}

/** Where the whole picture of a thing goes (for drawing it), in fractions of the scene. */
export function placement(it: SpotItem, look: Look) {
  const s = look.sprite ?? it.sprite;
  const w = it.w * (look.scale ?? 1);
  const h = w / s.a;
  return { left: it.x - w / 2, top: it.y - s.box[3] * h, w, h, src: s.src, flip: (look.flip ?? false) !== it.flip, hue: look.hue ?? 0 };
}

const area = (r: Rect) => Math.max(0, r.x1 - r.x0) * Math.max(0, r.y1 - r.y0);
const overlap = (a: Rect, b: Rect) => area({ x0: Math.max(a.x0, b.x0), y0: Math.max(a.y0, b.y0), x1: Math.min(a.x1, b.x1), y1: Math.min(a.y1, b.y1) });
const union = (a: Rect, b: Rect): Rect => ({ x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) });
const inside = (r: Rect) => r.x0 >= 0.01 && r.x1 <= 0.99 && r.y0 >= 0.01 && r.y1 <= 0.99;

/** Shuffle with the seeded numbers. (Not a random sort: browsers sort differently, so an iPad
 * and a laptop would make different puzzles from the same seed.) */
function shuffle<T>(r: () => number, list: T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function pick<T>(r: () => number, list: T[]): T {
  return list[Math.floor(r() * list.length)];
}
function pickWeighted(r: () => number, groups: Group[]): Group {
  let n = r() * groups.reduce((s, g) => s + g.weight, 0);
  for (const g of groups) if ((n -= g.weight) < 0) return g;
  return groups[groups.length - 1];
}

/** Make one puzzle. Returns null if this seed didn't give 8 good differences (try the next seed). */
function attempt(seed: number, level: SpotLevel, theme: SpotTheme): SpotPuzzle | null {
  const r = rng(seed);
  const L = LEVELS[level];
  const H = theme.horizon;
  const items: SpotItem[] = [];
  const blank: Look = {};
  const make = (g: Group, avoid: Rect[] = []): SpotItem | null => {
    for (let tries = 0; tries < 40; tries++) {
      const src = pick(r, g.from);
      const sprite = BY_SRC.get(src);
      if (!sprite) return null;
      const y = g.zone === "far" ? H + 0.01 + r() * 0.06 : g.zone === "ground" ? H + 0.1 + r() * (0.97 - H - 0.1) : g.zone === "sky" ? 0.1 + r() * (H - 0.1) : 0.1 + r() * 0.87;
      const depth = theme.depth && g.zone === "ground" ? 0.7 + 0.5 * ((y - H) / (1 - H)) : theme.depth && g.zone === "far" ? 0.75 : 1;
      // even: size by area (a tall thin thing gets narrower, a long flat one wider).
      const fit = theme.even ? Math.sqrt((sprite.a * (sprite.box[2] - sprite.box[0])) / (sprite.box[3] - sprite.box[1])) : 1;
      const w = (g.size[0] + r() * (g.size[1] - g.size[0])) * depth * L.scale * fit;
      const it: SpotItem = { id: items.length, sprite, x: 0.05 + r() * 0.9, y, w, flip: sprite.flip && r() < 0.5, a: {}, b: {} };
      const v = visible(it, blank);
      if (!inside(v)) continue;
      // Not piled on top of something else (far trees may stand close together).
      const crowd = items.some((o) => {
        const ov = overlap(v, visible(o, blank));
        return ov > (g.zone === "far" ? 0.7 : 0.55) * Math.min(area(v), area(visible(o, blank)));
      });
      if (crowd || avoid.some((a) => overlap(v, a) > 0)) continue;
      return it;
    }
    return null;
  };
  for (let i = 0; i < L.n; i++) {
    const it = make(pickWeighted(r, theme.groups));
    if (it) items.push(it);
  }
  const order = () => [...items].sort((a, b) => a.y - b.y || a.id - b.id); // further back first
  // How much of a thing is hidden behind things in front of it.
  const covered = (it: SpotItem, look: Look) => {
    const v = visible(it, look);
    const front = order().filter((o) => o.y > it.y || (o.y === it.y && o.id > it.id));
    return front.reduce((s, o) => s + overlap(v, visible(o, blank)), 0) / Math.max(1e-6, area(v));
  };
  const diffs: SpotDiff[] = [];
  const used = new Set<number>();
  const clashes = (rect: Rect) => diffs.some((d) => overlap(rect, d.rect) > 0 || Math.hypot((rect.x0 + rect.x1) / 2 - d.cx, (rect.y0 + rect.y1) / 2 - d.cy) < 0.12);
  const region = (it: SpotItem): Rect => {
    let rc = union(visible(it, it.a.hidden ? it.b : it.a), visible(it, it.b.hidden ? it.a : it.b));
    const pad = 0.012;
    rc = { x0: rc.x0 - pad, y0: rc.y0 - pad, x1: rc.x1 + pad, y1: rc.y1 + pad };
    const grow = (lo: number, hi: number) => {
      const need = L.minBox - (hi - lo);
      return need > 0 ? [lo - need / 2, hi + need / 2] : [lo, hi];
    };
    const [x0, x1] = grow(rc.x0, rc.x1);
    const [y0, y1] = grow(rc.y0, rc.y1);
    return { x0, y0, x1, y1 };
  };
  const kinds = shuffle(r, L.kinds);
  for (const kind of kinds) {
    let done = false;
    // Harder levels change the smaller things first (trees and houses are too easy to spot).
    let candidates = shuffle(r, items.filter((it) => !used.has(it.id)));
    if (L.small) candidates = candidates.filter((it) => it.sprite.g !== "tree" && it.sprite.g !== "house").concat(candidates.filter((it) => it.sprite.g === "tree" || it.sprite.g === "house"));
    for (const it of candidates) {
      if (covered(it, blank) > 0.2 || area(visible(it, blank)) < 0.0008) continue;
      const side: "a" | "b" = r() < 0.5 ? "a" : "b";
      let look: Look | null = null;
      if (kind === "missing") look = { hidden: true };
      else if (kind === "colour" && it.sprite.colour) look = { hue: Math.round((r() < 0.5 ? 1 : -1) * (L.hue[0] + r() * (L.hue[1] - L.hue[0]))) };
      else if (kind === "flip" && it.sprite.flip) look = { flip: true };
      else if (kind === "size") look = { scale: r() < 0.6 ? L.grow[0] : L.grow[1] };
      else if (kind === "swap") {
        const same = theme.groups.flatMap((g) => g.from).map((s) => BY_SRC.get(s)).filter((s): s is SpotSprite => !!s && s.g === it.sprite.g && s.src !== it.sprite.src && s.a / it.sprite.a > 0.7 && s.a / it.sprite.a < 1.4);
        if (same.length) look = { sprite: pick(r, same) };
      }
      if (!look) continue;
      const trial: SpotItem = { ...it, [side]: look };
      const changed = side === "a" ? trial.a : trial.b;
      if (!changed.hidden && (!inside(visible(trial, changed)) || covered(trial, changed) > 0.25)) continue;
      const rect = region(trial);
      if (!inside({ x0: rect.x0 + 0.01, y0: rect.y0 + 0.01, x1: rect.x1 - 0.01, y1: rect.y1 - 0.01 }) && (rect.x0 < -0.02 || rect.y0 < -0.02 || rect.x1 > 1.02 || rect.y1 > 1.02)) continue;
      if (clashes(rect)) continue;
      items[it.id] = trial;
      used.add(it.id);
      diffs.push({ item: it.id, kind, rect, cx: (rect.x0 + rect.x1) / 2, cy: (rect.y0 + rect.y1) / 2 });
      done = true;
      break;
    }
    if (!done) return null;
  }
  return { seed, level, theme, items: order(), diffs };
}

/** A new puzzle. Same seed and level, same puzzle (so two screens can share one later). */
export function makePuzzle(seed: number, level: SpotLevel, themeId?: string): SpotPuzzle {
  const r = rng(seed ^ 0x5bd1e995);
  const theme = SPOT_THEMES.find((t) => t.id === themeId) ?? pick(r, SPOT_THEMES);
  for (let k = 0; k < 60; k++) {
    const p = attempt(seed + k * 7919, level, theme);
    if (p) return p;
  }
  throw new Error("no puzzle"); // never happens: tests check thousands of seeds
}

/** Which difference (not found yet) a tap at (x, y) lands on, or -1. */
export function hitDiff(p: SpotPuzzle, found: readonly boolean[], x: number, y: number): number {
  let best = -1;
  let bestD = Infinity;
  p.diffs.forEach((d, i) => {
    if (found[i]) return;
    if (x >= d.rect.x0 && x <= d.rect.x1 && y >= d.rect.y0 && y <= d.rect.y1) {
      const dist = Math.hypot(x - d.cx, y - d.cy);
      if (dist < bestD) {
        bestD = dist;
        best = i;
      }
    }
  });
  return best;
}
