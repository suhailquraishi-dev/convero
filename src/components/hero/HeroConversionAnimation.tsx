"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { FileIcon } from "../FileIcon";
import { HERO_SCENES, Scene, validScenes } from "./scenes";

/** Milliseconds per beat. Each scene takes three beats (files appear, transform, result), so four scenes loop in about 12.6 s. */
const BEAT = 1050;

const LEFT = 0.13;
const CENTER = 0.5;
const RIGHT = 0.87;

type Phase = "waiting" | "entering" | "out" | "leaving";

interface Token {
  key: string;
  format: string;
  phase: Phase;
  i: number;
  n: number;
  scale: number;
  /** Extra delay before appearing, in ms. */
  delay?: number;
}

/** Fan a stack of n files around an anchor with layering and slight rotation. */
function stackStyle(anchor: number, i: number, n: number, scale = 1): React.CSSProperties {
  const o = i - (n - 1) / 2;
  const x = `calc(100cqw * ${anchor} - var(--tok) / 2 + ${o} * var(--tok) * 0.58)`;
  const y = `calc(50cqh - var(--tok) / 2 - 8px + ${Math.abs(o)} * 4px)`;
  return {
    transform: `translate(${x}, ${y}) rotate(${o * 7}deg) scale(${scale})`,
    zIndex: 10 + i,
    // Where an emerging output starts from: the centre of the mark.
    ["--from-x" as string]: `calc(100cqw * ${CENTER - anchor} - ${o} * var(--tok) * 0.58)`,
    ["--from-y" as string]: `calc(8px - ${Math.abs(o)} * 4px)`,
  };
}

function tokenStyle(t: Token): React.CSSProperties {
  switch (t.phase) {
    case "waiting":
      return { ...stackStyle(LEFT, t.i, t.n, t.scale), animationDelay: `${(t.delay ?? 0) + t.i * 90}ms` };
    case "entering":
      return {
        transform: `translate(calc(100cqw * ${CENTER} - var(--tok) / 2), calc(50cqh - var(--tok) / 2 - 8px)) scale(0.35)`,
        opacity: 0,
        zIndex: 10 + t.i,
        transitionDelay: `${t.i * 110}ms`,
      };
    case "out":
      return { ...stackStyle(RIGHT, t.i, t.n, t.scale), animationDelay: `${t.i * 110}ms` };
    case "leaving":
      return {
        ...stackStyle(RIGHT, t.i, t.n, t.scale),
        transform: `${stackStyle(RIGHT + 0.08, t.i, t.n, t.scale).transform}`,
        opacity: 0,
      };
  }
}

/**
 * Tokens on stage at beat t. Scene j starts at beat 3j: its inputs slide in at
 * the end of the previous beat and wait (d 0), move into the mark (d 1), and its
 * outputs come out (d 2) and leave (d 3). Every held frame shows one scene only, so the
 * still image always reads correctly. Beat 0 is the static frame: the first
 * scene's inputs and outputs together, the clearest single picture.
 */
function stage(t: number, scenes: Scene[]): Token[] {
  const out: Token[] = [];
  const n = scenes.length;
  const tok = (s: Scene, j: number, kind: "in" | "out", phase: Phase, prefix = "", delay = 0) =>
    (kind === "in" ? s.inputs : s.outputs).forEach((f, i, arr) =>
      out.push({
        key: `${prefix}${j}-${kind}-${i}`,
        format: f,
        phase,
        i,
        n: arr.length,
        scale: s.effect === "shrink" ? (kind === "in" ? 1.12 : 0.72) : 1,
        delay,
      }),
    );
  // Preview outputs of scene 0, shown only in the opening frame and then cleared.
  if (t === 0) tok(scenes[0], 0, "out", "out", "pre");
  if (t === 1) tok(scenes[0], 0, "out", "leaving", "pre");
  for (let j = Math.floor(t / 3) - 1; j <= Math.floor(t / 3) + 1; j++) {
    if (j < 0) continue;
    const s = scenes[j % n];
    const d = t - 3 * j;
    // The next files slide in late in the previous result beat, after it has been seen.
    if (d === -1 && t > 0) tok(s, j, "in", "waiting", "", Math.round(BEAT * 0.55));
    if (d === 0) tok(s, j, "in", "waiting");
    if (d === 1) tok(s, j, "in", "entering");
    if (d === 2) tok(s, j, "out", "out");
    if (d === 3) tok(s, j, "out", "leaving");
  }
  return out;
}

const subscribeMotion = (cb: () => void) => {
  const m = window.matchMedia("(prefers-reduced-motion: reduce)");
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

/**
 * Signature homepage visual: files of many kinds enter the Convero mark and
 * come out converted, compressed, merged or extracted. Driven by HERO_SCENES,
 * which only holds operations the registry marks as available. Pauses when
 * off screen, when the tab is hidden, on request, and stays still for people
 * who prefer reduced motion. Purely decorative for assistive technology; the
 * page carries the same information as text.
 */
export function HeroConversionAnimation({ scenes = HERO_SCENES, className }: { scenes?: Scene[]; className?: string }) {
  const list = useMemo(() => validScenes(scenes), [scenes]);
  const reduced = useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
  const [t, setT] = useState(0);
  const [started, setStarted] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.2 });
    io.observe(el);
    const onVis = () => setTabVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  const running = !reduced && !userPaused && inView && tabVisible && list.length > 0;

  useEffect(() => {
    if (!running) return;
    // Hold the first, complete frame briefly before anything moves.
    const id = setTimeout(
      () => {
        setStarted(true);
        setT((x) => x + 1);
      },
      started ? BEAT : 900,
    );
    return () => clearTimeout(id);
  }, [running, t, started]);

  if (!list.length) return null;
  const tokens = stage(t, list);
  const current = list[Math.floor(t / 3) % list.length];
  const entering = t % 3 === 1;

  return (
    <div className={cn("relative w-full max-w-[560px]", className)}>
      <div
        ref={ref}
        aria-hidden="true"
        data-paused={!running || undefined}
        data-started={started || undefined}
        className="hero-anim relative h-[104px] w-full select-none [--tok:38px] [container-type:size] sm:h-[132px] sm:[--tok:50px]"
      >
        {/* Connecting paths: three lanes converge into the mark and fan out again. */}
        <svg className="absolute inset-0 size-full" viewBox="0 0 100 100" preserveAspectRatio="none">
          {[
            "M20 22 C 32 22, 36 44, 44 44",
            "M20 44 L 44 44",
            "M20 66 C 32 66, 36 44, 44 44",
            "M56 44 C 64 44, 68 22, 80 22",
            "M56 44 L 80 44",
            "M56 44 C 64 44, 68 66, 80 66",
          ].map((d, i) => (
            <g key={d}>
              <path d={d} stroke="#e7e7ea" strokeWidth={1} vectorEffect="non-scaling-stroke" fill="none" />
              <path d={d} className={cn("hero-flow", i < 3 ? (entering ? "opacity-100" : "opacity-30") : entering ? "opacity-30" : "opacity-100")} stroke="#e60023" strokeWidth={1.25} vectorEffect="non-scaling-stroke" fill="none" pathLength={100} />
            </g>
          ))}
        </svg>

        {tokens.map((tk) => (
          <div key={tk.key} className={cn("hero-token absolute left-0 top-0 size-[var(--tok)]", `hero-${tk.phase}`)} style={tokenStyle(tk)}>
            <FileIcon format={tk.format} size="100%" className="drop-shadow-[0_6px_10px_rgb(17_17_17/0.10)]" />
          </div>
        ))}

        {/* The mark: official symbol on a white disc that masks files passing behind it. */}
        <div className="absolute left-1/2 top-[calc(50%-8px)] z-30 grid size-[calc(var(--tok)*1.55)] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white shadow-[0_0_0_1px_#e7e7ea,0_8px_24px_-8px_rgb(17_17_17/0.18)]">
          {started && entering && (
            <svg key={`ring-${t}`} className="hero-ring absolute inset-[-3px]" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="48" fill="none" stroke="#e60023" strokeWidth="2.5" pathLength={100} strokeLinecap="round" transform="rotate(-90 50 50)" />
            </svg>
          )}
          <svg key={`mark-${started && entering ? t : "idle"}`} viewBox="-1 -7 158 158" className={cn("size-[calc(var(--tok)*0.82)]", started && entering && "hero-press")}>
            <path
              fill="#E60023"
              d="M89.1416 0C98.7735 0 108.011 3.82619 114.822 10.6369C121.632 17.4477 125.459 26.6851 125.459 36.3169V38.518C124.358 73.0741 98.3859 91.3426 63.8298 91.3426V79.8973L37.4175 102.788L63.8298 126.559V113.353C107.19 113.353 134.483 83.1988 135.363 45.3412L135.412 42.232C140.178 43.1234 144.604 45.4337 148.081 48.9107C152.622 53.4512 155.172 59.6096 155.172 66.0308V119.956C155.172 126.085 152.738 131.964 148.403 136.298C144.069 140.632 138.191 143.067 132.062 143.067H49.9633C43.4253 143.067 37.1551 140.47 32.532 135.847C28.6474 131.962 26.1934 126.914 25.5085 121.522L25.752 116.654C29.7139 78.1365 58.3272 58.7674 89.1416 58.7674V72.6339L117.315 46.8819L89.1416 21.5701V36.7572C48.6377 36.7572 17.2809 65.7224 14.3512 107.189C11.0969 106.316 8.09679 104.601 5.67302 102.177C2.04062 98.5449 0 93.6183 0 88.4813V23.1108C0 16.9814 2.43491 11.1031 6.76902 6.76902C11.1031 2.43491 16.9814 0 23.1108 0H89.1416Z"
            />
          </svg>
        </div>

        <p key={`label-${current.label}-${Math.floor(t / 3)}`} className="hero-label absolute bottom-0 left-1/2 -translate-x-1/2 text-meta font-semibold text-fg-2">
          {current.label}
        </p>
      </div>

      {!reduced && (
        <button
          type="button"
          onClick={() => setUserPaused((p) => !p)}
          aria-label={userPaused ? "Play animation" : "Pause animation"}
          className="absolute bottom-0 right-0 grid size-8 place-items-center rounded-btn text-fg-3 transition-colors duration-[120ms] hover:bg-sunken hover:text-fg"
        >
          {userPaused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
        </button>
      )}
    </div>
  );
}
