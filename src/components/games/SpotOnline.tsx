"use client";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { DIFFS, hitDiff, makePuzzle, type SpotLevel } from "@/lib/games/spot";
import { claim, cleanSpot, isOver, scoreOf, spotChannel, type Found, type SpotMsg, type Who } from "@/lib/games/spotOnline";
import { COLOURS, Scene, type Miss } from "./SpotBoard";
import { ConfettiBurst, makeConfetti, type Confetti } from "./Controls";
import { THEMES } from "./GameKit";

// 🔍 Spot the Difference online: the student's room hosts, Mr Ken joins from his lesson page, and
// both race on their own screens. The room is the referee: it decides who found each one first.

const T = THEMES.spot;
const BEAT = 2500; // how often each side says "still here" (and the room sends the score)
const GONE = 10_000; // no word for this long: the other screen has gone
const MISS_WAIT = 1500;
const empty = (): Found => Array(DIFFS).fill(null);
const newGame = () => Math.floor(Math.random() * 2 ** 31);

/** The live connection for one student's room link. */
function useSpotChannel(token: string | null, onMsg: (m: SpotMsg, send: (m: SpotMsg) => void) => void) {
  const ch = useRef<RealtimeChannel | null>(null);
  const ready = useRef(false);
  const handler = useRef(onMsg);
  const send = useCallback((m: SpotMsg) => {
    if (ready.current) void ch.current?.send({ type: "broadcast", event: "spot", payload: m });
  }, []);
  useLayoutEffect(() => {
    handler.current = onMsg;
  });
  useEffect(() => {
    if (!token) return;
    let sb: ReturnType<typeof createClient>;
    try {
      sb = createClient();
    } catch {
      return;
    }
    const c = sb.channel(spotChannel(token), { config: { broadcast: { self: false, ack: false } } });
    c.on("broadcast", { event: "spot" }, ({ payload }) => {
      const m = cleanSpot(payload);
      if (m) handler.current(m, send);
    }).subscribe((status) => {
      ready.current = status === "SUBSCRIBED";
    });
    ch.current = c;
    return () => {
      ready.current = false;
      ch.current = null;
      void sb.removeChannel(c);
    };
  }, [token, send]);
  return send;
}

/** The race itself, the same on both screens: the score, the two pictures, the result. */
function Race(props: {
  game: number;
  level: SpotLevel;
  found: Found;
  me: Who;
  names: [string, string];
  status: React.ReactNode;
  onFound: (i: number) => void;
  onAgain: () => void;
  onLeave: () => void;
  leaveLabel: string;
}) {
  const { game, level, found, me, names, status, onFound, onAgain, onLeave, leaveLabel } = props;
  const puzzle = useMemo(() => makePuzzle(game, level), [game, level]);
  const [miss, setMiss] = useState<Miss | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [confetti, setConfetti] = useState<Confetti[]>([]);
  const lockUntil = useRef(0);
  const missN = useRef(0);
  const over = isOver(found);
  const [s0, s1] = scoreOf(found);
  const winner: Who | null = s0 === s1 ? null : s0 > s1 ? 0 : 1;

  useEffect(() => {
    if (process.env.NODE_ENV !== "production") (window as unknown as { __spot?: unknown }).__spot = puzzle; // for the automatic checks only
  }, [puzzle]);
  useEffect(() => {
    if (!over) return;
    const id = setTimeout(() => setConfetti(makeConfetti([T.accent, COLOURS[0], COLOURS[1], "#ffffff"], 70, 600)), 0);
    return () => clearTimeout(id);
  }, [over]);

  const tap = (side: "a" | "b", x: number, y: number) => {
    if (over || Date.now() < lockUntil.current) return;
    const i = hitDiff(puzzle, found.map((f) => f !== null), x, y);
    if (i >= 0) return onFound(i);
    // A wrong tap: a cross, and a short wait (so tapping everywhere doesn't win).
    lockUntil.current = Date.now() + MISS_WAIT;
    setMiss({ side, x, y, n: ++missN.current });
    setTimeout(() => setMiss((m) => (m && m.n === missN.current ? null : m)), MISS_WAIT);
  };

  const label = (w: Who) => (w === me ? `${names[w]} (you)` : names[w]);
  return (
    <div className="@container relative space-y-3">
      <ConfettiBurst pieces={confetti} className="left-1/2 top-24" />
      <div className="flex flex-wrap items-center gap-2">
        {([0, 1] as Who[]).map((w) => (
          <span key={w} className="flex items-center gap-2 rounded-full py-1.5 pl-3 pr-2 font-semibold text-white" style={{ background: COLOURS[w] }}>
            {label(w)}
            <span className="grid h-7 min-w-7 place-items-center rounded-full bg-white/25 px-1 font-sport text-lg font-bold">{w === 0 ? s0 : s1}</span>
          </span>
        ))}
        <span className="flex gap-1" aria-label={`${s0 + s1} of ${DIFFS} found`}>
          {found.map((f, i) => (
            <span key={i} className="h-3 w-3 rounded-full ring-1 ring-black/10" style={{ background: f === null ? "color-mix(in srgb, currentColor 15%, transparent)" : COLOURS[f] }} />
          ))}
        </span>
        <span className="text-sm text-muted">Find all 8 · most finds wins</span>
        <button type="button" className="btn-quiet ml-auto min-h-10 px-3" onClick={onLeave}>
          {leaveLabel}
        </button>
      </div>
      <div className="text-sm" role="status">
        {status}
      </div>
      {over && !showAll ? (
        <div className="space-y-3 rounded-3xl p-6 text-center text-white shadow-[0_8px_24px_rgba(0,0,0,.18)]" style={{ background: `radial-gradient(120% 100% at 30% 0%, ${T.from} 0%, ${T.to} 85%)` }}>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] opacity-80">{winner === null ? "It's a draw!" : winner === me ? "You win!" : `${names[winner]} wins!`}</p>
          <p className="font-sport text-6xl font-bold tabular-nums">
            {s0} – {s1}
          </p>
          <p className="text-sm opacity-85">
            {names[0]} {s0} · {names[1]} {s1}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" className="min-h-12 rounded-2xl px-5 font-bold" style={{ background: T.accent, color: T.accentInk, boxShadow: `0 4px 0 ${T.shadow}` }} onClick={onAgain}>
              New puzzle
            </button>
            <button type="button" className="min-h-12 rounded-2xl bg-white/15 px-5 font-semibold" onClick={() => setShowAll(true)}>
              Show all 8
            </button>
          </div>
        </div>
      ) : null}
      {!over || showAll ? (
        <div className="grid gap-3 @3xl:grid-cols-2">
          {(["a", "b"] as const).map((side) => (
            <Scene key={side} puzzle={puzzle} side={side} found={found} colourOf={(w) => COLOURS[w]} pending={null} hint={null} miss={miss && miss.side === side ? miss : null} showAll={over} onTap={tap} />
          ))}
        </div>
      ) : null}
      {over && showAll ? (
        <button type="button" className="btn-secondary min-h-10 w-full" onClick={() => setShowAll(false)}>
          Back to the score
        </button>
      ) : null}
      <p className="text-center text-xs text-muted">
        {puzzle.theme.name} · {level === "easy" ? "Easy" : level === "medium" ? "Medium" : "Hard"} · Pictures by Kenney
      </p>
    </div>
  );
}

/** The student's side: host a game in the room and play Mr Ken when he joins. */
export function SpotOnlineStudent({ token, name, level, onQuit }: { token: string; name: string; level: SpotLevel; onQuit: () => void }) {
  const [game, setGame] = useState(newGame);
  const [found, setFound] = useState<Found>(empty);
  const [tutorSeen, setTutorSeen] = useState(0);
  const [joined, setJoined] = useState(false);
  const [left, setLeft] = useState(false);
  const [now, setNow] = useState(0);
  const state = useRef({ game, found, joined });
  useLayoutEffect(() => {
    state.current = { game, found, joined };
  }, [game, found, joined]);

  const send = useSpotChannel(token, (m, reply) => {
    const cur = state.current;
    if (m.game !== cur.game) return; // an old game
    if (m.type === "join") {
      setTutorSeen(Date.now());
      setLeft(false);
      if (!cur.joined) setJoined(true);
    } else if (m.type === "claim" && cur.joined) {
      const next = claim(cur.found, m.i, 0);
      if (next !== cur.found) {
        setFound(next);
        state.current.found = next;
      }
      reply({ type: "state", game: cur.game, found: state.current.found, level, name });
    } else if (m.type === "again") {
      again();
    } else if (m.type === "end") {
      setLeft(true);
      setJoined(false);
    }
  });

  // Waiting: "come and play" every few seconds. Playing: the score every few seconds (and at once
  // after every change, below), so a page that reloads or missed a message catches up.
  useEffect(() => {
    const beat = () => {
      const cur = state.current;
      send(cur.joined ? { type: "state", game: cur.game, found: cur.found, level, name } : { type: "host", game: cur.game, level, name });
      setNow(Date.now());
    };
    beat();
    const id = setInterval(beat, BEAT);
    return () => clearInterval(id);
  }, [send, level, name, game]);

  // Leaving the room page ends the game on Mr Ken's screen too.
  useEffect(() => {
    const end = () => send({ type: "end", game: state.current.game });
    window.addEventListener("pagehide", end);
    return () => window.removeEventListener("pagehide", end);
  }, [send]);

  function found1(i: number) {
    const next = claim(state.current.found, i, 1);
    if (next === state.current.found) return;
    setFound(next);
    state.current.found = next;
    send({ type: "state", game: state.current.game, found: next, level, name });
  }
  function again() {
    const g = newGame();
    setGame(g);
    setFound(empty());
    state.current = { game: g, found: empty(), joined: state.current.joined };
    send({ type: "host", game: g, level, name });
  }
  function leave() {
    send({ type: "end", game: state.current.game });
    onQuit();
  }

  const here = joined && now - tutorSeen < GONE;
  if (!joined) {
    return (
      <div className="space-y-4 text-center">
        <div className="rounded-3xl p-6 text-white shadow-[0_8px_24px_rgba(0,0,0,.18)]" style={{ background: `radial-gradient(120% 100% at 30% 0%, ${T.from} 0%, ${T.to} 85%)` }}>
          <p className="font-sport text-3xl font-bold">{left ? "Mr Ken left the game" : "Waiting for Mr Ken…"}</p>
          <p className="mt-2 opacity-90">
            {left ? "He can join again from his lesson page, or you can play on your own." : "Ask Mr Ken to press Join on his lesson page. The game starts as soon as he joins!"}
          </p>
          <p className="mt-4 inline-block animate-pulse rounded-full bg-white/15 px-4 py-1.5 text-sm">
            {level === "easy" ? "Easy" : level === "medium" ? "Medium" : "Hard"} · find all 8, most finds wins
          </p>
        </div>
        <button type="button" className="btn-secondary min-h-12 w-full" onClick={leave}>
          Back
        </button>
      </div>
    );
  }
  return (
    <Race
      game={game}
      level={level}
      found={found}
      me={1}
      names={["Mr Ken", name || "You"]}
      status={here ? <span className="text-ok">Playing Mr Ken online ✓</span> : <span className="text-warn">Mr Ken&apos;s screen isn&apos;t answering… keep going, his score will catch up.</span>}
      onFound={found1}
      onAgain={again}
      onLeave={leave}
      leaveLabel="Leave"
    />
  );
}

/**
 * Mr Ken's side, on his lesson page: shows nothing until the student's room hosts a game, then
 * offers to join, and plays it here.
 */
export function SpotOnlineTutor({ token, name }: { token: string; name: string }) {
  const [offer, setOffer] = useState<{ game: number; level: SpotLevel; at: number; rejoin?: boolean } | null>(null);
  const [joined, setJoined] = useState<{ game: number; level: SpotLevel } | null>(null);
  const [found, setFound] = useState<Found>(empty);
  const [studentSeen, setStudentSeen] = useState(0);
  const [left, setLeft] = useState(false);
  const [dismissed, setDismissed] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const claims = useRef(new Set<number>()); // mine, until the room's score shows them
  const cur = useRef({ joined, found });
  useLayoutEffect(() => {
    cur.current = { joined, found };
  }, [joined, found]);

  const send = useSpotChannel(token, (m, reply) => {
    const j = cur.current.joined;
    if (m.type === "host") {
      setOffer({ game: m.game, level: m.level, at: Date.now() });
      // In a game with them already: their new puzzle ("New puzzle"), so follow along.
      if (j && j.game !== m.game) {
        setJoined({ game: m.game, level: m.level });
        setFound(empty());
        claims.current.clear();
        setLeft(false);
        reply({ type: "join", game: m.game });
      }
    } else if (m.type === "state" && !j) {
      // A game with them already going (this page reloaded, or he ended it): offer to rejoin.
      setOffer({ game: m.game, level: m.level, at: Date.now(), rejoin: true });
    } else if (m.type === "state" && j && m.game === j.game) {
      setStudentSeen(Date.now());
      setLeft(false);
      for (const i of [...claims.current]) if (m.found[i] !== null) claims.current.delete(i);
      // The room's score, plus any of mine it hasn't heard about yet.
      const mine = m.found.map((f, i) => (f === null && claims.current.has(i) ? 0 : f)) as Found;
      setFound(mine);
    } else if (m.type === "end" && j && m.game === j.game) {
      setLeft(true);
    }
  });

  // Every few seconds: "still here", and any finds the room hasn't confirmed yet.
  useEffect(() => {
    const id = setInterval(() => {
      setNow(Date.now());
      const j = cur.current.joined;
      if (!j) return;
      send({ type: "join", game: j.game });
      for (const i of claims.current) send({ type: "claim", game: j.game, i });
    }, BEAT);
    return () => clearInterval(id);
  }, [send]);

  // Closing the lesson page ends the game on the student's screen too.
  useEffect(() => {
    const end = () => {
      const j = cur.current.joined;
      if (j) send({ type: "end", game: j.game });
    };
    window.addEventListener("pagehide", end);
    return () => window.removeEventListener("pagehide", end);
  }, [send]);

  function join() {
    if (!offer) return;
    setJoined({ game: offer.game, level: offer.level });
    setFound(empty());
    claims.current.clear();
    setStudentSeen(Date.now());
    setLeft(false);
    send({ type: "join", game: offer.game });
  }
  function found0(i: number) {
    const j = cur.current.joined;
    if (!j || cur.current.found[i] !== null) return;
    claims.current.add(i);
    const next = [...cur.current.found] as Found;
    next[i] = 0;
    setFound(next);
    send({ type: "claim", game: j.game, i });
  }
  function end() {
    const j = cur.current.joined;
    if (j) send({ type: "end", game: j.game });
    setDismissed(j?.game ?? offer?.game ?? null);
    setJoined(null);
    setOffer(null);
  }

  if (joined) {
    const here = now - studentSeen < GONE;
    return (
      <div className="space-y-2 rounded-2xl bg-surface p-3 ring-1 ring-line">
        <p className="font-semibold">Spot the Difference with {name}</p>
        <Race
          game={joined.game}
          level={joined.level}
          found={found}
          me={0}
          names={["Mr Ken", name]}
          status={left ? <span className="text-warn">{name} left the game.</span> : here ? <span className="text-ok">{name} is playing ✓</span> : <span className="text-warn">{name}&apos;s screen isn&apos;t answering…</span>}
          onFound={found0}
          onAgain={() => send({ type: "again", game: joined.game })}
          onLeave={end}
          leaveLabel="End game"
        />
      </div>
    );
  }
  // Their room is hosting right now (heard from it in the last few seconds).
  if (offer && offer.game !== dismissed && now - offer.at < GONE) {
    return (
      <div className="flex flex-wrap items-center gap-3 rounded-2xl p-3 text-white shadow-md" style={{ background: `linear-gradient(135deg, ${T.from}, ${T.to})` }}>
        <span className="flex-1 font-semibold">
          {offer.rejoin ? `${name} is in a Spot the Difference game with you` : `${name} wants to play Spot the Difference with you`} ({offer.level === "easy" ? "Easy" : offer.level === "medium" ? "Medium" : "Hard"})
        </span>
        <button type="button" className="min-h-11 rounded-xl px-5 font-bold" style={{ background: T.accent, color: T.accentInk }} onClick={join}>
          {offer.rejoin ? "Rejoin" : "Join"}
        </button>
        <button type="button" className="min-h-11 rounded-xl bg-white/15 px-3 text-sm" onClick={() => setDismissed(offer.game)}>
          Not now
        </button>
      </div>
    );
  }
  return null;
}
