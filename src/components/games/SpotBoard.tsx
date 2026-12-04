"use client";
/* eslint-disable @next/next/no-img-element -- the scenes are built from many small Kenney pictures */
import { useMemo, type PointerEvent as RPointerEvent } from "react";
import { placement, type SpotPuzzle } from "@/lib/games/spot";

// The two pictures of Spot the Difference (shared by the games on one screen and the online match).

const ART = "/games/art/";
export const COLOURS = ["#2f7bf5", "#f2650f"] as const; // player 1 (Mr Ken) blue, player 2 orange
export const SOLO = "#16a34a";
export type Miss = { side: "a" | "b"; x: number; y: number; n: number };
export const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** One of the two pictures, with the circles, crosses and hints on top. */
export function Scene(props: {
  puzzle: SpotPuzzle;
  side: "a" | "b";
  found: (0 | 1 | null)[];
  /** The circle colour for a difference found by player 0 or 1. */
  colourOf: (who: 0 | 1) => string;
  pending: number | null;
  hint: number | null;
  miss: Miss | null;
  showAll: boolean;
  onTap: (side: "a" | "b", x: number, y: number) => void;
}) {
  const { puzzle, side, found, colourOf, pending, hint, miss, showAll, onTap } = props;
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
        const colour = who === null ? (pending === i ? "#ffffff" : "#ef4444") : colourOf(who);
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
