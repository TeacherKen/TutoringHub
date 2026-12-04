"use client";
/* eslint-disable @next/next/no-img-element -- the scenes are built from many small Kenney pictures */
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { DIFFS, WIN, hitDiff, makePuzzle, placement, type SpotLevel, type SpotPuzzle } from "@/lib/games/spot";
import { useBest } from "./useBest";
import { BigButton, GameHero, HowToPlay, LevelPicker, ResultCard, THEMES, Toggle } from "./GameKit";
import { ConfettiBurst, makeConfetti, type Confetti } from "./Controls";

// 🔍 Spot the Difference: two busy pictures, 8 things changed. Tap a difference in either picture.
// A new puzzle every game (made from Kenney pictures, see src/lib/games/spot.ts).
// 1 player: find all 8 against the clock. 2 players: say who found it; first to 5 wins.

const T = THEMES.spot;
const ART = "/games/art/";
const LEVELS: [SpotLevel, string][] = [
  ["easy", "Easy: a busy picture, things go missing, swap or change colour"],
  ["medium", "Medium: packed full, small changes and flipped things"],
  ["hard", "Hard: super busy, tiny colour changes and flips"],
];
const NAMES_KEY = "tutoringhub.spot.names";
const COLOURS = ["#2f7bf5", "#f2650f"] as const; // player 1 blue, player 2 orange
const SOLO = "#16a34a";
const HINT_COST = 10; // seconds added to the time (1 player)
const MISS_COST = 3;

type Mode = "1" | "2";
type Miss = { side: "a" | "b"; x: number; y: number; n: number };

function readNames(): [string, string] {
  try {
    const v = JSON.parse(window.localStorage.getItem(NAMES_KEY) ?? "null");
    if (Array.isArray(v) && typeof v[0] === "string" && typeof v[1] === "string") return [v[0], v[1]];
  } catch {
    /* blocked storage: use the defaults */
  }
  return ["Mr Ken", "Student"];
}
function saveNames(n: [string, string]) {
  try {
    window.localStorage.setItem(NAMES_KEY, JSON.stringify(n));
  } catch {
    /* blocked storage */
  }
}

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export function SpotDifference() {
  const [phase, setPhase] = useState<"setup" | "play" | "done">("setup");
  const [level, setLevel] = useState<SpotLevel>("easy");
  const [mode, setMode] = useState<Mode>("1");
  const [names, setNames] = useState<[string, string]>(["Mr Ken", "Student"]);
  const [puzzle, setPuzzle] = useState<SpotPuzzle | null>(null);
  /** Who found each difference: 0 or 1 (player), or null (not yet). */
  const [found, setFound] = useState<(0 | 1 | null)[]>([]);
  const [pending, setPending] = useState<number | null>(null); // 2 players: found, waiting for "who?"
  const [miss, setMiss] = useState<Miss | null>(null);
  const [hint, setHint] = useState<number | null>(null);
  const [hints, setHints] = useState(0);
  const [misses, setMisses] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [now, setNow] = useState(0);
  const [endSecs, setEndSecs] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const [confetti, setConfetti] = useState<Confetti[]>([]);
  const lockUntil = useRef(0);
  const missN = useRef(0);
  const { best, offer } = useBest(`sp-${level}`, (a, b) => a < b, "s");
  const [newBest, setNewBest] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setNames(readNames()), 0);
    return () => clearTimeout(id);
  }, []);

  // The clock (1 player)
  useEffect(() => {
    if (phase !== "play") return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [phase]);

  const start = useCallback(() => {
    const seed = Math.floor(Math.random() * 2 ** 31);
    const p = makePuzzle(seed, level);
    // For the automatic checks only (never in the live app): where the answers are.
    if (process.env.NODE_ENV !== "production") (window as unknown as { __spot?: SpotPuzzle }).__spot = p;
    setPuzzle(p);
    setFound(Array(DIFFS).fill(null));
    setPending(null);
    setMiss(null);
    setHint(null);
    setHints(0);
    setMisses(0);
    setShowAll(false);
    setNewBest(false);
    setStartedAt(Date.now());
    setNow(Date.now());
    setPhase("play");
    if (mode === "2") saveNames(names);
  }, [level, mode, names]);

  const secs = phase === "play" ? Math.max(0, (now - startedAt) / 1000) + hints * HINT_COST + misses * MISS_COST : endSecs;
  const score = [found.filter((f) => f === 0).length, found.filter((f) => f === 1).length];
  const foundCount = found.filter((f) => f !== null).length;

  const finish = useCallback(
    (next: (0 | 1 | null)[]) => {
      const done = next.filter((f) => f !== null).length;
      const s = [next.filter((f) => f === 0).length, next.filter((f) => f === 1).length];
      if (mode === "1" ? done < DIFFS : s[0] < WIN && s[1] < WIN && done < DIFFS) return;
      const total = Math.round((Date.now() - startedAt) / 1000 + hints * HINT_COST + misses * MISS_COST);
      setEndSecs(total);
      if (mode === "1") setNewBest(offer(total));
      setConfetti(makeConfetti([T.accent, COLOURS[0], COLOURS[1], "#ffffff"], 70, 600));
      setTimeout(() => setPhase("done"), 900);
    },
    [mode, startedAt, hints, misses, offer],
  );

  const give = useCallback(
    (i: number, who: 0 | 1) => {
      const next = [...found];
      next[i] = who;
      setFound(next);
      setPending(null);
      setHint((h) => (h === i ? null : h));
      finish(next);
    },
    [found, finish],
  );

  const tap = useCallback(
    (side: "a" | "b", x: number, y: number) => {
      if (!puzzle || phase !== "play" || pending !== null || Date.now() < lockUntil.current) return;
      const i = hitDiff(puzzle, found.map((f) => f !== null), x, y);
      if (i >= 0) {
        if (mode === "1") give(i, 0);
        else setPending(i);
        return;
      }
      // A wrong tap: a little cross, a short wait (and 3 seconds on the clock for 1 player).
      lockUntil.current = Date.now() + 900;
      setMiss({ side, x, y, n: ++missN.current });
      if (mode === "1") setMisses((m) => m + 1);
      setTimeout(() => setMiss((m) => (m && m.n === missN.current ? null : m)), 800);
    },
    [puzzle, phase, pending, found, mode, give],
  );

  const askHint = () => {
    if (!puzzle) return;
    const left = puzzle.diffs.map((_, i) => i).filter((i) => found[i] === null);
    if (!left.length) return;
    setHint(left[Math.floor(Math.random() * left.length)]);
    if (mode === "1") setHints((h) => h + 1);
    setTimeout(() => setHint(null), 3000);
  };

  if (phase === "setup") {
    return (
      <div className="@container space-y-4">
        <GameHero theme={T} art={null} title="SPOT IT!">
          Spot the difference: two busy pictures, 8 changes. A brand new puzzle every game!
        </GameHero>
        <HowToPlay
          theme={T}
          steps={[
            <>Look carefully at both pictures. <b>8 things are different</b>: something missing, a new colour, swapped, bigger or smaller, or flipped.</>,
            <>Tap a difference in <b>either</b> picture. A circle appears on both.</>,
            <>A wrong tap shows a cross and makes you wait a moment{mode === "1" ? <> (and adds {MISS_COST} seconds)</> : null}, so look before you tap!</>,
            mode === "1" ? <>Find all 8 as fast as you can. Stuck? <b>Hint</b> shows where to look (+{HINT_COST} seconds).</> : <>Two players: when someone finds one, tap their name. <b>First to {WIN} wins!</b></>,
          ]}
        />
        <Toggle theme={T} options={[["1", "1 player"], ["2", "2 players"]]} value={mode} onChange={setMode} />
        {mode === "2" ? (
          <div className="grid grid-cols-2 gap-2">
            {[0, 1].map((p) => (
              <label key={p} className="block rounded-2xl p-2 text-sm font-semibold text-white" style={{ background: COLOURS[p] }}>
                Player {p + 1}
                <input
                  className="mt-1 h-11 w-full rounded-xl border-0 bg-white px-3 text-base font-semibold text-[#1d2433]"
                  value={names[p]}
                  maxLength={14}
                  onChange={(e) => setNames((n) => (p === 0 ? [e.target.value, n[1]] : [n[0], e.target.value]))}
                />
              </label>
            ))}
          </div>
        ) : null}
        <LevelPicker theme={T} levels={LEVELS} value={level} onChange={setLevel} />
        <BigButton theme={T} onClick={start}>
          Start
        </BigButton>
        {mode === "1" && best != null ? <p className="text-center text-sm text-muted">Your best on this level: {mmss(best)}</p> : null}
      </div>
    );
  }

  if (!puzzle) return null;

  if (phase === "done" && !showAll) {
    const winner = score[0] === score[1] ? null : score[0] > score[1] ? 0 : 1;
    return (
      <div className="@container">
        <ResultCard
          theme={T}
          art={null}
          label={mode === "1" ? "All 8 found in" : winner === null ? "It's a draw!" : `${names[winner] || `Player ${winner + 1}`} wins!`}
          big={mode === "1" ? mmss(endSecs) : `${score[0]} – ${score[1]}`}
          newBest={mode === "1" && newBest}
          bestText={mode === "1" && best != null ? `Your best: ${mmss(best)}` : undefined}
          onAgain={start}
          onChange={() => setPhase("setup")}
          againLabel="New puzzle"
        >
          <div className="flex flex-wrap justify-center gap-2 text-sm">
            {mode === "1" ? (
              <span className="rounded-full bg-surface-2 px-3 py-1">
                {hints} hint{hints === 1 ? "" : "s"} · {misses} wrong tap{misses === 1 ? "" : "s"}
              </span>
            ) : (
              [0, 1].map((p) => (
                <span key={p} className="rounded-full px-3 py-1 font-semibold text-white" style={{ background: COLOURS[p] }}>
                  {names[p] || `Player ${p + 1}`}: {score[p]}
                </span>
              ))
            )}
            <button type="button" className="btn-secondary min-h-9 px-3 text-sm" onClick={() => setShowAll(true)}>
              Show all 8
            </button>
          </div>
        </ResultCard>
      </div>
    );
  }

  return (
    <div className="@container relative space-y-3">
      <ConfettiBurst pieces={confetti} className="left-1/2 top-24" />
      {/* the score line */}
      <div className="flex flex-wrap items-center gap-2">
        {mode === "1" ? (
          <>
            <span className="rounded-full px-3 py-1.5 font-sport text-xl font-bold text-white" style={{ background: SOLO }}>
              {foundCount} / {DIFFS} found
            </span>
            <span className="rounded-full bg-surface-2 px-3 py-1.5 font-sport text-xl font-bold tabular-nums">{mmss(secs)}</span>
          </>
        ) : (
          [0, 1].map((p) => (
            <span key={p} className="flex items-center gap-2 rounded-full py-1.5 pl-3 pr-2 font-semibold text-white" style={{ background: COLOURS[p] }}>
              {names[p] || `Player ${p + 1}`}
              <span className="grid h-7 min-w-7 place-items-center rounded-full bg-white/25 px-1 font-sport text-lg font-bold">{score[p]}</span>
            </span>
          ))
        )}
        <span className="flex gap-1" aria-label={`${foundCount} of ${DIFFS} found`}>
          {found.map((f, i) => (
            <span key={i} className="h-3 w-3 rounded-full ring-1 ring-black/10" style={{ background: f === null ? "color-mix(in srgb, currentColor 15%, transparent)" : mode === "1" ? SOLO : COLOURS[f] }} />
          ))}
        </span>
        {mode === "2" ? <span className="text-sm text-muted">First to {WIN} wins</span> : null}
        <span className="ml-auto flex gap-2">
          {phase === "play" ? (
            <button type="button" className="btn-secondary min-h-10 px-3" onClick={askHint} disabled={hint !== null}>
              Hint{mode === "1" ? ` (+${HINT_COST}s)` : ""}
            </button>
          ) : (
            <button type="button" className="btn-secondary min-h-10 px-3" onClick={() => setShowAll(false)}>
              Back to the result
            </button>
          )}
          <button type="button" className="btn-quiet min-h-10 px-3" onClick={() => setPhase("setup")}>
            Quit
          </button>
        </span>
      </div>

      {/* 2 players: who found it? */}
      {pending !== null ? (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-surface p-3 shadow-md ring-2 ring-[color:var(--accent,#ffd84d)]">
          <span className="font-semibold">Found one! Who spotted it?</span>
          {[0, 1].map((p) => (
            <button key={p} type="button" className="min-h-12 flex-1 rounded-xl px-4 text-lg font-bold text-white shadow-[0_4px_0_rgba(0,0,0,.25)] active:translate-y-0.5" style={{ background: COLOURS[p] }} onClick={() => give(pending, p as 0 | 1)}>
              {names[p] || `Player ${p + 1}`}
            </button>
          ))}
          <button type="button" className="btn-quiet min-h-12 px-3" onClick={() => setPending(null)}>
            Oops, no
          </button>
        </div>
      ) : null}

      <div className="grid gap-3 @3xl:grid-cols-2">
        {(["a", "b"] as const).map((side) => (
          <Scene
            key={side}
            puzzle={puzzle}
            side={side}
            found={found}
            mode={mode}
            pending={pending}
            hint={hint}
            miss={miss && miss.side === side ? miss : null}
            showAll={phase === "done"}
            onTap={tap}
          />
        ))}
      </div>
      <p className="text-center text-xs text-muted">
        {puzzle.theme.name} · {level === "easy" ? "Easy" : level === "medium" ? "Medium" : "Hard"} · Pictures by Kenney
      </p>
    </div>
  );
}

/** One of the two pictures, with the circles, crosses and hints on top. */
function Scene(props: {
  puzzle: SpotPuzzle;
  side: "a" | "b";
  found: (0 | 1 | null)[];
  mode: Mode;
  pending: number | null;
  hint: number | null;
  miss: Miss | null;
  showAll: boolean;
  onTap: (side: "a" | "b", x: number, y: number) => void;
}) {
  const { puzzle, side, found, mode, pending, hint, miss, showAll, onTap } = props;
  const space = puzzle.theme.id === "space";
  const pictures = useMemo(
    () =>
      puzzle.items.flatMap((it) => {
        const look = side === "a" ? it.a : it.b;
        if (look.hidden) return [];
        const p = placement(it, look);
        return [{ key: it.id, ...p }];
      }),
    [puzzle, side],
  );
  const down = (e: RPointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    onTap(side, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  };
  const pct = (v: number) => `${v * 100}%`;
  return (
    <div
      className="relative aspect-square w-full cursor-crosshair touch-manipulation select-none overflow-hidden rounded-2xl shadow-[0_8px_20px_rgba(0,0,0,.25)] ring-4 ring-white"
      style={{ background: space ? "#120c26" : puzzle.theme.ground }}
      onPointerDown={down}
      role="img"
      aria-label={side === "a" ? "Picture 1" : "Picture 2"}
    >
      {space ? (
        <img src={`${ART}spot/bg-space.jpg`} alt="" draggable={false} className="pointer-events-none absolute inset-0 h-full w-full object-cover" />
      ) : (
        <>
          <img src={`${ART}spot/bg-${puzzle.theme.bg}.jpg`} alt="" draggable={false} className="pointer-events-none absolute left-0 top-0 w-full" />
          {/* a soft path and a few lighter patches, so the ground isn't flat */}
          <span className="pointer-events-none absolute left-[-10%] top-[52%] h-[12%] w-[120%] rotate-[-6deg] rounded-[50%] bg-white/15" />
          <span className="pointer-events-none absolute left-[55%] top-[78%] h-[10%] w-[40%] rounded-[50%] bg-black/5" />
        </>
      )}
      {pictures.map((p) => (
        <img
          key={p.key}
          src={ART + p.src}
          alt=""
          draggable={false}
          className="pointer-events-none absolute max-w-none"
          style={{
            left: pct(p.left),
            top: pct(p.top),
            width: pct(p.w),
            height: pct(p.h),
            transform: p.flip ? "scaleX(-1)" : undefined,
            filter: p.hue ? `hue-rotate(${p.hue}deg) saturate(1.5)` : undefined,
          }}
        />
      ))}
      {puzzle.diffs.map((d, i) => {
        const who = found[i];
        const show = who !== null || pending === i || showAll;
        if (!show) return null;
        const colour = who === null ? (pending === i ? "#ffffff" : "#ef4444") : mode === "1" ? "#16a34a" : COLOURS[who];
        return (
          <span
            key={i}
            className="pz-anim pointer-events-none absolute animate-[tt-pop_.35s_ease-out] rounded-full"
            style={{
              left: pct(d.rect.x0),
              top: pct(d.rect.y0),
              width: pct(d.rect.x1 - d.rect.x0),
              height: pct(d.rect.y1 - d.rect.y0),
              border: `4px ${who === null && pending !== i ? "dashed" : "solid"} ${colour}`,
              boxShadow: "0 0 0 2px rgba(255,255,255,.85), 0 0 12px rgba(0,0,0,.35)",
            }}
          />
        );
      })}
      {hint !== null ? (
        <span
          className="pz-anim pointer-events-none absolute rounded-full"
          style={{
            left: pct(puzzle.diffs[hint].cx - 0.17),
            top: pct(puzzle.diffs[hint].cy - 0.17),
            width: "34%",
            height: "34%",
            background: "radial-gradient(circle, rgba(255,216,77,.35) 0%, rgba(255,216,77,.12) 60%, transparent 70%)",
            border: "3px dashed rgba(255,216,77,.95)",
            animation: "gk-cheer 1s ease-in-out infinite",
          }}
        />
      ) : null}
      {miss ? (
        <span
          key={miss.n}
          className="pz-anim pointer-events-none absolute grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 animate-[pz-shake_.35s] place-items-center rounded-full bg-red-600/90 text-2xl font-black text-white shadow-lg"
          style={{ left: pct(miss.x), top: pct(miss.y) }}
          aria-hidden
        >
          ✕
        </span>
      ) : null}
    </div>
  );
}
