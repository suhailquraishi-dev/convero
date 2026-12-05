"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { FileIcon } from "../FileIcon";
import { HERO_SCENES, HeroFile, Scene, validScenes } from "./scenes";

/*
 * Timeline of one scenario, in ms from its start. Storyboard:
 *   0      inputs slide in, staggered (the previous result is fading out)
 *   ~1100  hold: the incoming files are readable
 *   2700   files travel to the mark one by one, on curved paths
 *   3950   first file passes behind the mark; the ring starts to draw
 *   4200   outputs emerge from the mark and settle on the right
 *   ~5700  hold the finished result, inputs left as grey ghosts
 *   9300   the result clears to the right while the next files arrive
 * A new scenario starts every PERIOD; the previous one stays mounted until LIFE.
 */
const T = {
  enter: 900,
  enterStagger: 140,
  move: 2700,
  moveDur: 1250,
  stagger: 330,
  dwell: 250,
  reveal: 850,
  exit: 9300,
  exitDur: 900,
  period: 9600,
  life: 10600,
  /** The first scenario starts with its files already in place. */
  firstOffset: 1000,
};

/** Fan geometry, in token sizes. */
const SPREAD = 0.58;
const TILT = 0.16;
const CAPTION = 26;

const ms = (n: number) => `${Math.round(n)}ms`;

function revealStart(nIn: number, nOut: number, j: number) {
  return (
    T.move + T.moveDur + T.dwell + T.stagger * (nIn === nOut ? j : nIn - 1 + j)
  );
}

/** CSS for the centre of file i of n, on the left or right. Uses container units, so it is right before any script runs. */
function anchor(n: number) {
  return `max(15cqw, calc(var(--tok) * ${0.5 + (SPREAD * (n - 1)) / 2} + 4px))`;
}
function centre(side: "in" | "out", i: number, n: number) {
  const o = i - (n - 1) / 2;
  const a = side === "in" ? anchor(n) : `(100cqw - ${anchor(n)})`;
  return {
    o,
    x: `calc(${a} + ${o} * var(--tok) * ${SPREAD})`,
    y: `calc((100cqh - ${CAPTION}px) / 2 + ${o} * var(--tok) * ${TILT})`,
  };
}

const anim = (
  name: string,
  dur: number,
  delay: number,
  ease: string,
  fill = "both",
) => `${name} ${ms(dur)} ${ease} ${ms(delay)} ${fill}`;
const EASE_OUT = "cubic-bezier(.2,.7,.2,1)";
const EASE_X = "cubic-bezier(.6,0,.25,1)";
const EASE_Y = "cubic-bezier(.35,0,.15,1)";

function Token({
  file,
  side,
  i,
  n,
  nIn,
  nOut,
  shift,
  still,
}: {
  file: HeroFile;
  side: "in" | "out";
  i: number;
  n: number;
  nIn: number;
  nOut: number;
  shift: number;
  still: boolean;
}) {
  const { o, x, y } = centre(side, i, n);
  const vars = {
    transform: `translate(calc(${x} - var(--tok) / 2), calc(${y} - var(--tok) / 2))`,
    zIndex: 10 + i,
    ["--d" as string]: `calc(50cqw - ${x})`,
    ["--dy" as string]: `calc(${-o} * var(--tok) * ${TILT})`,
    ["--r" as string]: `${o * 6}deg`,
    ["--s" as string]: String(file.scale ?? 1),
  } as React.CSSProperties;
  const body = (
    <div
      className="relative size-full"
      style={{ rotate: "var(--r)", scale: "var(--s)" }}
    >
      <FileIcon
        format={file.format}
        stacked={file.stacked}
        size="100%"
        className="drop-shadow-[0_8px_12px_rgb(17_17_17/0.10)]"
      />
      {file.note && (
        <span className="tabular absolute left-1/2 top-[calc(100%+3px)] -translate-x-1/2 whitespace-nowrap text-[11px] font-bold leading-none text-fg-2">
          {file.note}
        </span>
      )}
    </div>
  );
  if (still) {
    return (
      <div className="absolute left-0 top-0 size-[var(--tok)]" style={vars}>
        {body}
      </div>
    );
  }
  const d = (t: number) => t - shift;
  if (side === "in") {
    const go = d(T.move + i * T.stagger);
    return (
      <>
        {/* Ghost: where the file was, so the held result still shows which file became which. */}
        <div
          className="absolute left-0 top-0 size-[var(--tok)] grayscale"
          style={{
            ...vars,
            zIndex: 2,
            animation: `${anim("hx-ghost-in", 500, go + 200, "ease")}, ${anim("hx-ghost-out", 600, d(T.exit) + i * 80, "ease", "forwards")}`,
          }}
        >
          {body}
        </div>
        <div className="absolute left-0 top-0 size-[var(--tok)]" style={vars}>
          <div
            className="size-full"
            style={{
              animation: anim(
                "hx-enter",
                T.enter,
                d(i * T.enterStagger),
                EASE_OUT,
              ),
            }}
          >
            <div
              className="size-full"
              style={{ animation: anim("hx-go-x", T.moveDur, go, EASE_X) }}
            >
              <div
                className="size-full"
                style={{ animation: anim("hx-go-y", T.moveDur, go, EASE_Y) }}
              >
                {body}
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }
  const show = d(revealStart(nIn, nOut, i));
  return (
    <div className="absolute left-0 top-0 size-[var(--tok)]" style={vars}>
      <div
        className="size-full"
        style={{
          animation: anim(
            "hx-out-exit",
            T.exitDur,
            d(T.exit) + i * 100,
            "cubic-bezier(.5,0,.75,0)",
            "forwards",
          ),
        }}
      >
        <div
          className="size-full"
          style={{ animation: anim("hx-from-x", T.reveal, show, EASE_OUT) }}
        >
          <div
            className="size-full"
            style={{ animation: anim("hx-from-y", T.reveal, show, EASE_OUT) }}
          >
            {body}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Connecting paths for one scenario, in pixels from the measured box. */
function Lanes({
  scene,
  w,
  h,
  shift,
  still,
}: {
  scene: Scene;
  w: number;
  h: number;
  shift: number;
  still: boolean;
}) {
  const tok = w >= 440 ? 52 : 40;
  const mid = (h - CAPTION) / 2;
  const disc = tok * 0.75 + 2;
  const anchorPx = (n: number) =>
    Math.max(0.15 * w, tok * (0.5 + (SPREAD * (n - 1)) / 2) + 4);
  const point = (side: "in" | "out", i: number, n: number) => {
    const o = i - (n - 1) / 2;
    const a = side === "in" ? anchorPx(n) : w - anchorPx(n);
    return [a + o * tok * SPREAD, mid + o * tok * TILT] as const;
  };
  const curve = (x0: number, y0: number, x1: number, y1: number) => {
    const m = (x0 + x1) / 2;
    return `M${x0} ${y0} C${m} ${y0} ${m} ${y1} ${x1} ${y1}`;
  };
  const nIn = scene.inputs.length;
  const nOut = scene.outputs.length;
  const lanes = [
    ...scene.inputs.map((_, i) => {
      const [x, y] = point("in", i, nIn);
      return {
        d: curve(x + tok * 0.45, y, w / 2 - disc, mid),
        at: T.move + i * T.stagger,
        dur: T.moveDur,
      };
    }),
    ...scene.outputs.map((_, j) => {
      const [x, y] = point("out", j, nOut);
      return {
        d: curve(w / 2 + disc, mid, x - tok * 0.45, y),
        at: revealStart(nIn, nOut, j) - 150,
        dur: T.reveal,
      };
    }),
  ];
  const d = (t: number) => t - shift;
  return (
    <svg
      className="absolute inset-0 size-full"
      viewBox={`0 0 ${w} ${h}`}
      aria-hidden="true"
    >
      {lanes.map((l, k) => (
        <g
          key={k}
          style={
            still
              ? undefined
              : {
                  animation: `${anim("hx-fade-in", 700, d(k < nIn ? k * T.enterStagger : 400), "ease")}, ${anim("hx-fade-out", 700, d(T.exit), "ease", "forwards")}`,
                }
          }
        >
          <path
            d={l.d}
            fill="none"
            stroke="#d4d4d9"
            strokeWidth={1}
            strokeDasharray="2 4"
            strokeLinecap="round"
          />
          <path
            d={l.d}
            fill="none"
            stroke="#e60023"
            strokeOpacity={0.4}
            strokeWidth={1}
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray="100"
            style={
              still
                ? { strokeDashoffset: 0 }
                : { animation: anim("hx-draw", l.dur, d(l.at), EASE_X) }
            }
          />
        </g>
      ))}
    </svg>
  );
}

function Caption({
  scene,
  shift,
  still,
}: {
  scene: Scene;
  shift: number;
  still: boolean;
}) {
  return (
    <p
      className="absolute inset-x-0 bottom-0 flex h-[26px] items-center justify-center gap-1.5 whitespace-nowrap text-meta text-fg-2"
      style={
        still
          ? undefined
          : {
              animation: `${anim("hx-fade-in", 500, 500 - shift, "ease")}, ${anim("hx-fade-out", 350, T.exit - shift, "ease", "forwards")}`,
            }
      }
    >
      <span className="font-bold text-fg">{scene.verb}</span>
      <span aria-hidden="true" className="text-fg-3">
        ·
      </span>
      <span className="@max-[439px]:hidden">{scene.detail}</span>
      <span className="@min-[440px]:hidden">{scene.short}</span>
    </p>
  );
}

const MARK =
  "M89.1416 0C98.7735 0 108.011 3.82619 114.822 10.6369C121.632 17.4477 125.459 26.6851 125.459 36.3169V38.518C124.358 73.0741 98.3859 91.3426 63.8298 91.3426V79.8973L37.4175 102.788L63.8298 126.559V113.353C107.19 113.353 134.483 83.1988 135.363 45.3412L135.412 42.232C140.178 43.1234 144.604 45.4337 148.081 48.9107C152.622 53.4512 155.172 59.6096 155.172 66.0308V119.956C155.172 126.085 152.738 131.964 148.403 136.298C144.069 140.632 138.191 143.067 132.062 143.067H49.9633C43.4253 143.067 37.1551 140.47 32.532 135.847C28.6474 131.962 26.1934 126.914 25.5085 121.522L25.752 116.654C29.7139 78.1365 58.3272 58.7674 89.1416 58.7674V72.6339L117.315 46.8819L89.1416 21.5701V36.7572C48.6377 36.7572 17.2809 65.7224 14.3512 107.189C11.0969 106.316 8.09679 104.601 5.67302 102.177C2.04062 98.5449 0 93.6183 0 88.4813V23.1108C0 16.9814 2.43491 11.1031 6.76902 6.76902C11.1031 2.43491 16.9814 0 23.1108 0H89.1416Z";

interface Mounted {
  key: number;
  index: number;
  shift: number;
}

const subscribeMotion = (cb: () => void) => {
  const m = window.matchMedia("(prefers-reduced-motion: reduce)");
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

/**
 * Signature homepage visual. Files of several kinds travel into the Convero
 * mark and come out converted, compressed, merged or bundled, one scenario at
 * a time from HERO_SCENES (validated against the registry). Pauses off screen,
 * in hidden tabs, while the converter is in use, and on request; people who
 * prefer reduced motion see one complete still frame. Decorative for
 * assistive technology: the page states the same in text.
 */
export function HeroConversionAnimation({
  scenes = HERO_SCENES,
  className,
}: {
  scenes?: Scene[];
  className?: string;
}) {
  const list = useMemo(() => validScenes(scenes), [scenes]);
  const reduced = useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
  const [mounted, setMounted] = useState<Mounted[]>([
    { key: 0, index: 0, shift: T.firstOffset },
  ]);
  const [userPaused, setUserPaused] = useState(false);
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  const [busy, setBusy] = useState(false);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), {
      threshold: 0.2,
    });
    io.observe(el);
    const ro = new ResizeObserver(([e]) =>
      setBox({ w: e.contentRect.width, h: e.contentRect.height }),
    );
    ro.observe(el);
    const onVis = () => setTabVisible(document.visibilityState === "visible");
    const onWork = (e: Event) =>
      setBusy(!!(e as CustomEvent<{ active: boolean }>).detail?.active);
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("convero:workspace", onWork);
    return () => {
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("convero:workspace", onWork);
    };
  }, []);

  if (!list.length) return null;
  const running = !reduced && !userPaused && inView && tabVisible && !busy;
  const shown: Mounted[] = reduced
    ? [{ key: -1, index: 0, shift: 0 }]
    : mounted;
  const current = shown[shown.length - 1];

  // Scenario changes are driven by CSS clocks, so pausing the animation pauses the story too.
  const onClock = (e: React.AnimationEvent, m: Mounted) => {
    if (e.target !== e.currentTarget) return;
    if (e.animationName === "hx-next")
      setMounted((all) => [
        ...all,
        { key: m.key + 1, index: (m.index + 1) % list.length, shift: 0 },
      ]);
    if (e.animationName === "hx-life")
      setMounted((all) => all.filter((x) => x.key !== m.key));
  };

  return (
    // Collapses while the converter is in use, so the files get the room and nothing animates during work.
    <div
      className={cn(
        "grid w-full transition-[grid-template-rows,opacity] duration-300 ease-out",
        busy ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100",
      )}
    >
      <div className="min-h-0 overflow-hidden">
        <div className={cn("relative mx-auto w-full", className)}>
          <div
            ref={ref}
            aria-hidden="true"
            data-paused={!running || undefined}
            className="hx relative h-[116px] w-full select-none [container-type:size] sm:h-[152px]"
          >
            <div className="absolute inset-0 [--tok:40px] @min-[440px]:[--tok:52px]">
              {shown.map((m) => {
                const s = list[m.index];
                const still = reduced;
                return (
                  <div key={m.key} className="absolute inset-0">
                    {!still && (
                      <>
                        <span
                          className="hx-clock"
                          onAnimationEnd={(e) => onClock(e, m)}
                          style={{
                            animation: `hx-next ${ms(T.period - m.shift)} linear forwards`,
                          }}
                        />
                        <span
                          className="hx-clock"
                          onAnimationEnd={(e) => onClock(e, m)}
                          style={{
                            animation: `hx-life ${ms(T.life - m.shift)} linear forwards`,
                          }}
                        />
                      </>
                    )}
                    {box && (
                      <Lanes
                        scene={s}
                        w={box.w}
                        h={box.h}
                        shift={m.shift}
                        still={still}
                      />
                    )}
                    {s.inputs.map((f, i) => (
                      <Token
                        key={`i${i}`}
                        file={f}
                        side="in"
                        i={i}
                        n={s.inputs.length}
                        nIn={s.inputs.length}
                        nOut={s.outputs.length}
                        shift={m.shift}
                        still={still}
                      />
                    ))}
                    {s.outputs.map((f, j) => (
                      <Token
                        key={`o${j}`}
                        file={f}
                        side="out"
                        i={j}
                        n={s.outputs.length}
                        nIn={s.inputs.length}
                        nOut={s.outputs.length}
                        shift={m.shift}
                        still={still}
                      />
                    ))}
                    <Caption scene={s} shift={m.shift} still={still} />
                  </div>
                );
              })}

              {/* The mark: the official symbol on a white disc that masks files passing behind it. */}
              <div className="absolute left-1/2 top-[calc((100%-26px)/2)] z-30 grid size-[calc(var(--tok)*1.5)] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white shadow-[0_0_0_1px_#e7e7ea,0_10px_28px_-10px_rgb(17_17_17/0.22)]">
                {shown.map((m) => {
                  const s = list[m.index];
                  const start = T.move + T.moveDur - m.shift;
                  const end =
                    revealStart(
                      s.inputs.length,
                      s.outputs.length,
                      s.outputs.length - 1,
                    ) +
                    T.reveal -
                    m.shift;
                  return (
                    <svg
                      key={m.key}
                      className="absolute inset-[-4px]"
                      viewBox="0 0 100 100"
                      style={
                        reduced
                          ? undefined
                          : {
                              animation: anim(
                                "hx-fade-out",
                                500,
                                T.exit - m.shift,
                                "ease",
                                "forwards",
                              ),
                            }
                      }
                    >
                      <circle
                        cx="50"
                        cy="50"
                        r="48.5"
                        fill="none"
                        stroke="#e60023"
                        strokeWidth="1.6"
                        pathLength={100}
                        strokeDasharray="100"
                        strokeLinecap="round"
                        transform="rotate(-90 50 50)"
                        style={
                          reduced
                            ? { strokeDashoffset: 0 }
                            : {
                                animation: anim(
                                  "hx-draw",
                                  end - start,
                                  start,
                                  "cubic-bezier(.45,0,.4,1)",
                                ),
                              }
                        }
                      />
                    </svg>
                  );
                })}
                <svg
                  key={current.key}
                  viewBox="-1 -7 158 158"
                  className="size-[calc(var(--tok)*0.78)]"
                  style={
                    reduced
                      ? undefined
                      : {
                          animation: anim(
                            "hx-press",
                            700,
                            T.move + T.moveDur - 120 - current.shift,
                            "cubic-bezier(.3,0,.3,1)",
                            "none",
                          ),
                        }
                  }
                >
                  <path fill="#E60023" d={MARK} />
                </svg>
              </div>
            </div>
          </div>

          {!reduced && (
            <button
              type="button"
              onClick={() => setUserPaused((p) => !p)}
              tabIndex={busy ? -1 : undefined}
              aria-label={userPaused ? "Play animation" : "Pause animation"}
              className="absolute bottom-0 right-0 grid size-8 place-items-center rounded-btn text-fg-3 transition-colors duration-[120ms] hover:bg-sunken hover:text-fg"
            >
              {userPaused ? (
                <Play size={14} aria-hidden="true" />
              ) : (
                <Pause size={14} aria-hidden="true" />
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
