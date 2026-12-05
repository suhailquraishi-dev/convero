"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { FileObject } from "./FileObject";
import { HERO_SCENES, Scene, validScenes } from "./scenes";

/*
 * Choreography of one scene (ms from its start; P is when processing starts):
 *   0        the input file appears (550 ms)
 *   to P     recognition; merge aligns its two documents, trim marks its selection
 *   P        a pulse carries the file to the engine; a scan line reads the input
 *   P+250    the engine ring fills (1500 ms) while the path marches
 *   P+1650   a pulse leaves the engine
 *   O=P+1900 the result grows out of the path and its contents settle in
 *   O+1300   a check confirms it; the scene holds, then fades as the next file appears
 * A convert scene lasts about 6.4 s; the four homepage scenes loop in about 26 s.
 */
const P_START: Record<Scene["kind"], number> = { convert: 900, merge: 1700, trim: 1800, restructure: 900 };
const TO_OUT = 1900;
const TO_CHECK = 1300;
const HOLD = 1800;
const FADE = 400;
const FIRST_SHIFT = 600;

const ms = (n: number) => `${Math.round(n)}ms`;
const end = (s: Scene) => P_START[s.kind] + TO_OUT + TO_CHECK + HOLD + FADE;

const MARK =
  "M89.1416 0C98.7735 0 108.011 3.82619 114.822 10.6369C121.632 17.4477 125.459 26.6851 125.459 36.3169V38.518C124.358 73.0741 98.3859 91.3426 63.8298 91.3426V79.8973L37.4175 102.788L63.8298 126.559V113.353C107.19 113.353 134.483 83.1988 135.363 45.3412L135.412 42.232C140.178 43.1234 144.604 45.4337 148.081 48.9107C152.622 53.4512 155.172 59.6096 155.172 66.0308V119.956C155.172 126.085 152.738 131.964 148.403 136.298C144.069 140.632 138.191 143.067 132.062 143.067H49.9633C43.4253 143.067 37.1551 140.47 32.532 135.847C28.6474 131.962 26.1934 126.914 25.5085 121.522L25.752 116.654C29.7139 78.1365 58.3272 58.7674 89.1416 58.7674V72.6339L117.315 46.8819L89.1416 21.5701V36.7572C48.6377 36.7572 17.2809 65.7224 14.3512 107.189C11.0969 106.316 8.09679 104.601 5.67302 102.177C2.04062 98.5449 0 93.6183 0 88.4813V23.1108C0 16.9814 2.43491 11.1031 6.76902 6.76902C11.1031 2.43491 16.9814 0 23.1108 0H89.1416Z";

interface Mounted {
  key: number;
  index: number;
  shift: number;
}

function sceneVars(scene: Scene, shift: number) {
  const P = P_START[scene.kind];
  const d = (t: number) => ms(t - shift);
  return {
    "--t-in": d(0),
    "--t-align": d(1000),
    "--t-sel": d(800),
    "--t-cut": d(1300),
    "--t-p": d(P),
    "--t-o": d(P + TO_OUT),
    "--t-check": d(P + TO_OUT + TO_CHECK),
    "--t-out": d(end(scene) - FADE),
  } as React.CSSProperties;
}

/** One scene: the input on the left, the engine at work, the result on the right. */
function SceneLayer({ scene, shift, still }: { scene: Scene; shift: number; still: boolean }) {
  const P = P_START[scene.kind] - shift;
  const merge = scene.kind === "merge";
  return (
    <div className={cn("hz-scene absolute inset-0", still && "hz-still")} data-kind={scene.kind} style={sceneVars(scene, shift)}>
      {/* Engine state for this scene: halo, marching path and filling ring. */}
      <div className="hz-path hz-path-on" />
      <div className="hz-engine z-10">
        <span className="hz-halo absolute -inset-3 rounded-full bg-[radial-gradient(closest-side,rgb(230_0_35/0.16),transparent)]" />
        <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
          <circle className="hz-arc" cx="50" cy="50" r="47" fill="none" stroke="#e60023" strokeWidth="3.5" strokeLinecap="round" pathLength={100} />
        </svg>
      </div>
      <span className="hz-pulse z-20" style={{ "--x0": "var(--xin)", "--dx": "calc(50cqw - var(--xin) - var(--eng) / 2)", "--d": ms(P) } as React.CSSProperties} />
      <span className="hz-pulse z-20" style={{ "--x0": "calc(50cqw + var(--eng) / 2)", "--dx": "calc(var(--xout) - 50cqw - var(--eng) / 2 - var(--fw) * 0.3)", "--d": ms(P + 1650) } as React.CSSProperties} />

      <div className="hz-file hz-file-in hz-in z-10">
        {merge && (
          <div className="hz-merge-a absolute inset-0">
            <FileObject format="pdf" className="size-full" />
          </div>
        )}
        <div className={cn("absolute inset-0", merge && "hz-merge-b")}>
          <FileObject format={scene.input.format} content={scene.input.content} stacked={scene.input.stacked} className="size-full" />
        </div>
        <span className="hz-scan" />
      </div>

      <div className="hz-file hz-file-out hz-out z-10">
        <FileObject format={scene.output.format} content={scene.output.content} stacked={scene.output.stacked} className="size-full" />
        <span className="hz-check absolute -right-1.5 -top-1.5 grid size-[calc(var(--fw)*0.22)] place-items-center rounded-full bg-success text-white shadow-[0_0_0_3px_#fff,0_4px_10px_rgb(17_17_17/0.2)]">
          <Check className="size-[58%]" strokeWidth={3} aria-hidden="true" />
        </span>
      </div>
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
 * converter has files, and while a mouse pointer rests on it. Reduced motion: one complete still frame.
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
  const [hovered, setHovered] = useState(false);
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
  const running = !reduced && !hovered && inView && tabVisible && !busy;
  const shown: Mounted[] = reduced ? [{ key: -1, index: 0, shift: 0 }] : mounted;
  const current = shown[shown.length - 1];
  const scene = list[current.index];

  const advance = (m: Mounted) => setMounted((all) => (all.some((x) => x.key === m.key + 1) ? all : [...all, { key: m.key + 1, index: (m.index + 1) % list.length, shift: 0 }]));
  const retire = (m: Mounted) => setMounted((all) => all.filter((x) => x.key !== m.key));

  return (
    <div className={cn("relative w-full", className)} onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)} onPointerLeave={() => setHovered(false)}>
      <div
        ref={ref}
        aria-hidden="true"
        data-paused={!running || undefined}
        data-busy={busy || undefined}
        className="hz relative h-[236px] w-full select-none overflow-hidden rounded-[28px] border border-line bg-surface [--bar:52px] [container-type:size] shadow-[0_24px_48px_-32px_rgb(17_17_17/0.25)] sm:h-[268px] lg:h-[304px]"
      >
        <div className="hz-stage absolute inset-0">
          {/* Soft dot grid and a warm glow behind the engine. */}
          <div className="absolute inset-0 bg-[radial-gradient(#e4e4e7_1px,transparent_1.2px)] [background-size:16px_16px] [mask-image:radial-gradient(ellipse_at_center,#000_30%,transparent_75%)]" />
          <div className="absolute left-1/2 top-[calc((100%-var(--bar))/2)] size-[60cqh] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(230_0_35/0.06),transparent)]" />
          <div className="hz-path" />

          {/* The engine: the official mark on a round tile. Each scene draws its own ring on top. */}
          <div className="hz-engine grid place-items-center rounded-full border border-line bg-white shadow-[0_12px_28px_-14px_rgb(17_17_17/0.35)]">
            <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
              <circle cx="50" cy="50" r="47" fill="none" stroke="#f1f1f3" strokeWidth="3.5" />
            </svg>
            <svg key={current.key} viewBox="-1 -7 158 158" className={cn("hz-mark relative size-[46%]", reduced && "hz-still")} style={sceneVars(scene, current.shift)}>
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
        </div>

        {/* Caption and the scene clock. */}
        <div className="hz-bar absolute inset-x-0 bottom-0 flex h-[var(--bar)] flex-col items-center justify-start gap-2.5">
          <p key={current.key} className={cn("px-4 text-center text-sm text-fg-2", !reduced && "hz-caption")}>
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
    </div>
  );
}
