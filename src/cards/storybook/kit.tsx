import type { CSSProperties, ReactNode } from "react";
import { nameSize, seeded } from "../shared";

/**
 * Shared pieces for the Storybook cards: hand-painted scenes in which a
 * little character acts out a short story when the card is opened, then
 * settles into a gentle loop while "Merry Christmas, <name>" appears.
 *
 * The look borrows from classic storybook animation: the background is
 * painted (soft gradients, brushy edges, no outlines, atmospheric depth)
 * and stays still in its own layer, while the characters are inked in warm
 * sepia with soft shading on a second, animated layer. Watercolour paper
 * and a vignette sit over both. Motion is plain CSS, so it stays smooth on
 * phones: the costly brush filter only runs on the still background.
 */

/** Warm sepia ink used for character outlines. */
export const INK = "#3a2417";

/** Common stroke props for inked shapes. */
export const inked = (w = 2) =>
  ({ stroke: INK, strokeWidth: w, strokeLinejoin: "round", strokeLinecap: "round" }) as const;

/** The paper grain and vignette over the painting. */
export function Paper({ tint = "rgba(50,24,10,0.32)" }: { tint?: string }) {
  return (
    <>
      <div
        className="pointer-events-none absolute inset-0 mix-blend-multiply"
        style={{ backgroundImage: "url(/textures/paper.png)", backgroundSize: "cover", opacity: 0.7 }}
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: `radial-gradient(ellipse 78% 72% at 50% 50%, transparent 52%, ${tint} 100%)` }}
      />
    </>
  );
}

/**
 * A layer of the scene. Static layers get the brush filter that roughens
 * edges like paint; animated layers stay crisp and cheap.
 */
export function Layer({ id, brush = false, children }: { id: string; brush?: boolean; children: ReactNode }) {
  return (
    <svg viewBox="0 0 500 700" className="absolute inset-0 h-full w-full" aria-hidden>
      {brush && (
        <defs>
          <filter id={`brush-${id}`} x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="7" result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="7" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      )}
      {brush ? <g filter={`url(#brush-${id})`}>{children}</g> : children}
    </svg>
  );
}

/**
 * "Merry Christmas" and the recipient's name, revealed when the story ends.
 * `at` is the moment (seconds after the card appears) it fades in.
 */
export function StoryTitle({
  name,
  at,
  top = "5%",
  kicker = "Merry Christmas",
  color = "#fff7e6",
  kickerColor = "#ffe2a8",
  glow = "rgba(40,20,10,0.5)",
  line,
}: {
  name: string;
  at: number;
  top?: string;
  kicker?: string;
  color?: string;
  kickerColor?: string;
  glow?: string;
  /** An optional line under the name. */
  line?: string;
}) {
  const style = (delay: number): CSSProperties => ({ ["--delay" as string]: `${delay}s`, ["--dur" as string]: "2.2s" });
  return (
    <div className="pointer-events-none absolute inset-x-[7%] flex flex-col items-center text-center" style={{ top }}>
      <p className="fade-in font-serif text-[5cqw] tracking-[0.16em] italic" style={{ ...style(at), color: kickerColor, textShadow: `0 2px 10px ${glow}` }}>
        {kicker}
      </p>
      <p
        className="fade-in px-[2cqw] font-script leading-[1.25]"
        style={{ ...style(at + 0.6), fontSize: nameSize(name, 15, 7), color, textShadow: `0 3px 16px ${glow}` }}
      >
        {name}
      </p>
      {line && (
        <p className="fade-in mt-[1cqw] font-serif text-[4.2cqw] tracking-[0.06em] italic" style={{ ...style(at + 1.6), color: kickerColor, textShadow: `0 2px 10px ${glow}` }}>
          {line}
        </p>
      )}
    </div>
  );
}

/**
 * A storybook eye: white, a big warm-brown iris and two highlights, with a
 * blink now and then. `look` moves the iris; `r` is the eye's radius.
 */
export function Eye({
  x,
  y,
  r,
  look = [0, 0],
  delay = 0,
  iris = "#3b2214",
  tilt = 0,
}: {
  x: number;
  y: number;
  r: number;
  look?: [number, number];
  delay?: number;
  iris?: string;
  tilt?: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
      <g className="sb-blink" style={{ ["--delay" as string]: `${delay}s` }}>
        <ellipse rx={r} ry={r * 1.22} fill="#fffdf6" {...inked(Math.max(1, r * 0.2))} />
        <ellipse cx={look[0]} cy={look[1]} rx={r * 0.7} ry={r * 0.86} fill={iris} />
        <ellipse cx={look[0]} cy={look[1] + r * 0.1} rx={r * 0.42} ry={r * 0.52} fill="#120a06" />
        <circle cx={look[0] - r * 0.25} cy={look[1] - r * 0.4} r={r * 0.27} fill="#fff" />
        <circle cx={look[0] + r * 0.28} cy={look[1] + r * 0.32} r={r * 0.11} fill="#fff" opacity="0.85" />
      </g>
    </g>
  );
}

/** A soft painted cast shadow. */
export function Shadow({ x, y, rx, ry = rx * 0.2, opacity = 0.3, color = "#2a3466" }: { x: number; y: number; rx: number; ry?: number; opacity?: number; color?: string }) {
  return <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={color} opacity={opacity} />;
}

/**
 * A painted fir: ragged tiers shaded from a lit side to a shadow side, each
 * with a snow cap and a cool blue shadow under it. No outlines, so it sits
 * in the background like a painted backdrop.
 */
export function PaintedFir({
  x,
  base,
  w,
  h,
  tiers = 4,
  seed = 1,
  dark = "#1f4136",
  light = "#4d8068",
  snow = "#f5f3ff",
  snowShade = "#b8bfe6",
  trunk = "#4a3426",
}: {
  x: number;
  base: number;
  w: number;
  h: number;
  tiers?: number;
  seed?: number;
  dark?: string;
  light?: string;
  snow?: string;
  snowShade?: string;
  trunk?: string;
}) {
  const rng = seeded(seed);
  const gid = `fir-${seed}-${Math.round(x)}`;
  const parts = Array.from({ length: tiers }, (_, t) => {
    const top = base - h + (h * t) / (tiers + 0.5);
    const bottom = base - (h * 0.06) - (h * 0.9 * (tiers - t - 1)) / (tiers + 0.9);
    const half = (w / 2) * (0.34 + (0.66 * (t + 1)) / tiers);
    const j = () => (rng() - 0.5) * half * 0.16;
    // The bottom edge droops in a few scallops.
    const mid = top + (bottom - top) * 0.45;
    const n = 4;
    let d = `M${x} ${top} Q ${x + half * 0.45} ${mid}, ${x + half} ${bottom}`;
    for (let i = n - 1; i >= 0; i--) {
      const ex = x - half + (2 * half * i) / n;
      const cx = x - half + (2 * half * (i + 0.5)) / n;
      d += ` Q ${cx.toFixed(1)} ${(bottom + h * 0.045 + j() * 0.3).toFixed(1)}, ${ex.toFixed(1)} ${(bottom - (i > 0 ? h * 0.012 : 0) + j() * 0.2).toFixed(1)}`;
    }
    d += ` Q ${x - half * 0.45} ${mid}, ${x} ${top} Z`;
    const sy = top + (bottom - top) * 0.5;
    const cap = `M${x - half * 0.55} ${sy + 4} Q ${x - half * 0.25} ${sy - 8}, ${x} ${top + 2} Q ${x + half * 0.3} ${sy - 6}, ${x + half * 0.6} ${sy + 6} Q ${x + half * 0.35} ${sy}, ${x + half * 0.15} ${sy + 5} Q ${x - half * 0.15} ${sy - 1}, ${x - half * 0.55} ${sy + 4} Z`;
    return { d, cap, top, bottom };
  });
  return (
    <g>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0" stopColor={light} />
          <stop offset="0.65" stopColor={dark} />
        </linearGradient>
      </defs>
      <rect x={x - w * 0.05} y={base - h * 0.1} width={w * 0.1} height={h * 0.12} fill={trunk} />
      {parts.map((p, i) => (
        <g key={i}>
          <path d={p.d} fill={`url(#${gid})`} />
          <path d={p.cap} fill={snowShade} transform="translate(2 4)" />
          <path d={p.cap} fill={snow} />
        </g>
      ))}
    </g>
  );
}

/** Scoped keyframes for one card's story. */
export function Choreography({ css }: { css: string }) {
  return <style>{css}</style>;
}

export function StoryFrame({ background, children }: { background: string; children: ReactNode }) {
  return (
    <div className="card-face storybook" style={{ background }}>
      {children}
    </div>
  );
}
