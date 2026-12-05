"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Check, Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { FileObject } from "./FileObject";
import { HERO_SCENES, Scene, validScenes } from "./scenes";

/*
 * Choreography of one scene (ms from its start; T is when the file starts to travel):
 *   0        the input file appears (500 ms)
 *   to T     recognition hold; merge aligns its two documents, trim marks its selection
 *   T        the file glides to the engine (1000 ms)
 *   T+1000   it passes through the engine gate (1200 ms): left of the gate it is the
 *            original, right of it the result, so the change happens in front of you
 *   T+2200   the result settles on the right (600 ms); a check confirms it (T+2900)
 *   END-400  after a 1.5 s hold the scene fades while the next file appears
 * A convert scene lasts 6.0 s; the four homepage scenes loop in 24 s.
 */
const T_START: Record<Scene["kind"], number> = { convert: 1300, merge: 1800, trim: 2000, restructure: 1300 };
const TRAVEL = 2800;
const HOLD = 1500;
const FADE = 400;
const FIRST_SHIFT = 600;

const ms = (n: number) => `${Math.round(n)}ms`;
const end = (s: Scene) => T_START[s.kind] + TRAVEL + HOLD + FADE;

const MARK =
  "M89.1416 0C98.7735 0 108.011 3.82619 114.822 10.6369C121.632 17.4477 125.459 26.6851 125.459 36.3169V38.518C124.358 73.0741 98.3859 91.3426 63.8298 91.3426V79.8973L37.4175 102.788L63.8298 126.559V113.353C107.19 113.353 134.483 83.1988 135.363 45.3412L135.412 42.232C140.178 43.1234 144.604 45.4337 148.081 48.9107C152.622 53.4512 155.172 59.6096 155.172 66.0308V119.956C155.172 126.085 152.738 131.964 148.403 136.298C144.069 140.632 138.191 143.067 132.062 143.067H49.9633C43.4253 143.067 37.1551 140.47 32.532 135.847C28.6474 131.962 26.1934 126.914 25.5085 121.522L25.752 116.654C29.7139 78.1365 58.3272 58.7674 89.1416 58.7674V72.6339L117.315 46.8819L89.1416 21.5701V36.7572C48.6377 36.7572 17.2809 65.7224 14.3512 107.189C11.0969 106.316 8.09679 104.601 5.67302 102.177C2.04062 98.5449 0 93.6183 0 88.4813V23.1108C0 16.9814 2.43491 11.1031 6.76902 6.76902C11.1031 2.43491 16.9814 0 23.1108 0H89.1416Z";

interface Mounted {
  key: number;
  index: number;
  shift: number;
}

/** One scene: the input on the left of the gate, the output on the right, moving as one object. */
function SceneLayer({ scene, shift, still }: { scene: Scene; shift: number; still: boolean }) {
  const T = T_START[scene.kind];
  const d = (t: number) => ms(t - shift);
  const vars = {
    "--t": d(T),
    "--t-in": d(0),
    "--t-align": d(1100),
    "--t-sel": d(900),
    "--t-cut": d(1400),
    "--t-check": d(T + TRAVEL + 100),
    "--t-out": d(end(scene) - FADE),
  } as React.CSSProperties;
  const merge = scene.kind === "merge";
  return (
    <div className={cn("hz-scene absolute inset-0", still && "hz-still")} data-kind={scene.kind} style={vars}>
      {/* Left of the gate: the original. */}
      <div className="absolute inset-y-0 left-0 w-[50cqw] overflow-hidden">
        <div className="hz-slot">
          <div className="hz-travel size-full">
            <div className="hz-appear relative size-full">
              {merge && (
                <div className="hz-merge-a absolute inset-0">
                  <FileObject format="pdf" className="size-full" />
                </div>
              )}
              <div className={cn("absolute inset-0", merge && "hz-merge-b")}>
                <FileObject format={scene.input.format} content={scene.input.content} stacked={scene.input.stacked} className="hz-in size-full" />
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* Right of the gate: the result, revealed as the file crosses. */}
      <div className="absolute inset-y-0 left-[50cqw] right-0 overflow-hidden">
        <div className="hz-slot hz-slot-right">
          <div className="hz-travel relative size-full">
            <FileObject format={scene.output.format} content={scene.output.content} stacked={scene.output.stacked} className="size-full" />
            <span className="hz-check absolute -right-1 -top-1 grid size-[calc(var(--fw)*0.24)] place-items-center rounded-full bg-success text-white shadow-[0_2px_6px_rgb(17_17_17/0.18)]">
              <Check className="size-[60%]" strokeWidth={3} aria-hidden="true" />
            </span>
          </div>
        </div>
      </div>
      {/* Engine state for this scene: the gate lights up and the bar fills while the file passes. */}
      <div className="hz-gate-on pointer-events-none absolute left-[50cqw] top-[6%] z-20 h-[calc(100%-var(--bar)-6%)] w-px -translate-x-1/2 bg-brand/60" />
    </div>
  );
}

const subscribeMotion = (cb: () => void) => {
  const m = window.matchMedia("(prefers-reduced-motion: reduce)");
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

/**
 * Signature homepage visual: a file passes through the Convero engine and
 * comes out converted, merged, trimmed or restructured, one real tool per
 * scene. One clock drives everything: the progress bar of the current scene;
 * when it ends the next scene mounts, so scenes never drift apart, and pausing
 * the CSS pauses the whole story. Pauses off screen, in hidden tabs, while the
 * converter has files, and on request. Reduced motion: one complete still frame.
 * Decorative for assistive technology; the page states the same in text.
 */
export function HeroConversionAnimation({ scenes = HERO_SCENES, className }: { scenes?: Scene[]; className?: string }) {
  const list = useMemo(() => validScenes(scenes), [scenes]);
  const reduced = useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
  const [mounted, setMounted] = useState<Mounted[]>([{ key: 0, index: 0, shift: FIRST_SHIFT }]);
  const [userPaused, setUserPaused] = useState(false);
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.25 });
    io.observe(el);
    const onVis = () => setTabVisible(document.visibilityState === "visible");
    const onWork = (e: Event) => setBusy(!!(e as CustomEvent<{ active: boolean }>).detail?.active);
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("convero:workspace", onWork);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("convero:workspace", onWork);
    };
  }, []);

  if (!list.length) return null;
  const running = !reduced && !userPaused && inView && tabVisible && !busy;
  const shown: Mounted[] = reduced ? [{ key: -1, index: 0, shift: 0 }] : mounted;
  const current = shown[shown.length - 1];
  const scene = list[current.index];

  const advance = (m: Mounted) => setMounted((all) => (all.some((x) => x.key === m.key + 1) ? all : [...all, { key: m.key + 1, index: (m.index + 1) % list.length, shift: 0 }]));
  const retire = (m: Mounted) => setMounted((all) => all.filter((x) => x.key !== m.key));

  return (
    <div className={cn("relative w-full", className)}>
      <div
        ref={ref}
        aria-hidden="true"
        data-paused={!running || undefined}
        data-busy={busy || undefined}
        className="hz relative h-[196px] w-full select-none [--bar:52px] [container-type:size] sm:h-[248px] lg:h-[300px]"
      >
        {/* Travel line from input to output, behind everything. */}
        <div className="absolute left-[20cqw] right-[20cqw] top-[calc((100%-var(--bar))/2)] border-t border-dashed border-line-strong" />
        {/* The gate. */}
        <div className="absolute left-[50cqw] top-[6%] h-[calc(100%-var(--bar)-6%)] w-px -translate-x-1/2 bg-[repeating-linear-gradient(to_bottom,#d4d4d9_0_3px,transparent_3px_7px)]" />

        {/* The engine: the official mark on a compact tile. Files pass in front of it, so the change stays in view. */}
        <div className="absolute left-[50cqw] top-[calc((100%-var(--bar))/2)] z-0 grid size-[clamp(52px,12cqw,68px)] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-2xl border border-line bg-white shadow-[0_10px_24px_-12px_rgb(17_17_17/0.28)]">
          {shown.map((m) => {
            const s = list[m.index];
            const T = T_START[s.kind] - m.shift;
            return (
              <span key={m.key} className={cn("hz-engine absolute inset-0", reduced && "hz-still")} style={{ "--t": ms(T) } as React.CSSProperties}>
                <span className="hz-ring absolute -inset-px rounded-2xl border border-brand/50 shadow-[0_0_0_4px_rgb(230_0_35/0.07)]" />
                <span className="absolute inset-x-[18%] bottom-[12%] h-[3px] overflow-hidden rounded-full bg-sunken">
                  <span className="hz-progress block h-full origin-left rounded-full bg-brand" />
                </span>
              </span>
            );
          })}
          <svg key={current.key} viewBox="-1 -7 158 158" className="hz-mark relative size-[52%]" style={{ "--t": ms(T_START[scene.kind] - current.shift) } as React.CSSProperties}>
            <path fill="#E60023" d={MARK} />
          </svg>
        </div>

        {shown.map((m) => {
          const s = list[m.index];
          return (
            <div key={m.key} className="hz-life absolute inset-0" style={reduced ? undefined : { animation: `hz-clock ${ms(end(s) - m.shift)} linear forwards` }} onAnimationEnd={(e) => e.target === e.currentTarget && retire(m)}>
              <SceneLayer scene={s} shift={m.shift} still={reduced} />
            </div>
          );
        })}

        {/* Caption and the scene clock. */}
        <div className="hz-bar absolute inset-x-0 bottom-0 flex h-[var(--bar)] flex-col items-center justify-end gap-2.5 pb-1">
          <p key={current.key} className={cn("text-sm text-fg-2", !reduced && "hz-caption")}>
            <span className="font-semibold text-fg">{scene.title}</span>
            <span className="text-fg-3"> · </span>
            {scene.description}
          </p>
          <div className="flex items-center gap-1.5">
            {list.map((s, i) => (
              <span key={s.id} className="h-[3px] w-6 overflow-hidden rounded-full bg-line">
                {i < current.index && <span className="block h-full bg-fg-3" />}
                {i === current.index && (
                  <span
                    key={current.key}
                    className="block h-full origin-left bg-fg-2"
                    style={reduced ? undefined : { animation: `hz-fill ${ms(end(scene) - FADE - current.shift)} linear forwards` }}
                    onAnimationEnd={() => advance(current)}
                  />
                )}
              </span>
            ))}
          </div>
        </div>
      </div>

      {!reduced && (
        <button
          type="button"
          onClick={() => setUserPaused((p) => !p)}
          aria-label={userPaused ? "Play animation" : "Pause animation"}
          tabIndex={busy ? -1 : undefined}
          className="absolute bottom-0 right-0 grid size-8 place-items-center rounded-btn text-fg-3 transition-colors duration-[120ms] hover:bg-sunken hover:text-fg"
        >
          {userPaused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
        </button>
      )}
    </div>
  );
}
