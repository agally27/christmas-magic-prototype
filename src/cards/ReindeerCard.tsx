import { useId, useMemo } from "react";
import { CardBack, nameSize, seeded, type FaceProps } from "./shared";
import { SnowCanvas } from "./SnowCanvas";

const INK = "#0c1430";

/** A leaping reindeer silhouette, facing left, about 60 units long. */
function Reindeer({ x, y, phase }: { x: number; y: number; phase: number }) {
  const stretch = phase % 2 === 0;
  return (
    <g transform={`translate(${x} ${y})`} fill={INK} stroke={INK} strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="0" cy="0" rx="22" ry="9" stroke="none" />
      {/* Neck and head */}
      <path d="M-16 -4 L-26 -18 L-22 -21 L-12 -8 Z" stroke="none" />
      <ellipse cx="-29" cy="-20" rx="8" ry="4.5" transform="rotate(-18 -29 -20)" stroke="none" />
      {/* Antlers */}
      <path d="M-24 -24 L-20 -36 L-14 -40 M-20 -36 L-24 -42 M-27 -24 L-28 -38 L-24 -44 M-28 -38 L-33 -42" strokeWidth="1.8" fill="none" />
      {/* Legs: stretched or tucked, so the team gallops in turn. */}
      {stretch ? (
        <path d="M-14 4 L-28 12 L-34 10 M-8 5 L-22 16 M14 4 L30 10 L36 8 M18 3 L32 4" strokeWidth="3" fill="none" />
      ) : (
        <path d="M-14 5 L-18 16 L-24 18 M-8 6 L-6 18 M14 5 L20 16 L16 22 M18 4 L28 14" strokeWidth="3" fill="none" />
      )}
      <path d="M20 -4 L28 -8 L26 -2 Z" stroke="none" />
    </g>
  );
}

/**
 * Reindeer Moon: a sleigh and its team fly across a huge full moon above a
 * sleeping snowy forest, trailing sparkles, while stars twinkle and it snows.
 */
export function ReindeerFront({ config }: FaceProps) {
  const id = useId().replace(/:/g, "");
  const art = useMemo(() => {
    const rng = seeded(2412);
    const stars = Array.from({ length: 80 }, () => ({
      x: rng() * 500,
      y: rng() * 440,
      r: 0.5 + Math.pow(rng(), 3) * 1.8,
      delay: rng() * 4,
      dur: 2 + rng() * 3,
    }));
    const craters = Array.from({ length: 9 }, () => {
      const a = rng() * Math.PI * 2;
      const r = rng() * 110;
      return { x: 250 + Math.cos(a) * r, y: 300 + Math.sin(a) * r, r: 8 + rng() * 22, o: 0.05 + rng() * 0.08 };
    });
    const pines = Array.from({ length: 22 }, (_, i) => ({ x: -10 + i * 24 + rng() * 10, h: 50 + rng() * 70 }));
    const trail = Array.from({ length: 16 }, (_, i) => ({ x: 236 + i * 13 + rng() * 6, y: 6 + i * 2.2 + (rng() - 0.5) * 10, r: 0.8 + rng() * 1.6, delay: rng() * 1.5 }));
    return { stars, craters, pines, trail };
  }, []);

  return (
    <div className="card-face" style={{ background: "linear-gradient(180deg, #070d26 0%, #142456 55%, #2c3f7c 100%)" }}>
      <svg viewBox="0 0 500 700" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <radialGradient id={`moon-${id}`} cx="0.42" cy="0.4" r="0.65">
            <stop offset="0" stopColor="#fffdf2" />
            <stop offset="0.7" stopColor="#f6edcf" />
            <stop offset="1" stopColor="#e3d3a6" />
          </radialGradient>
          <radialGradient id={`moonglow-${id}`}>
            <stop offset="0.55" stopColor="#fff3c9" stopOpacity="0.35" />
            <stop offset="1" stopColor="#fff3c9" stopOpacity="0" />
          </radialGradient>
        </defs>

        {art.stars.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" className="twinkle" style={{ ["--delay" as string]: `${s.delay}s`, ["--dur" as string]: `${s.dur}s` }} />
        ))}

        {/* The moon. */}
        <g className="fade-in" style={{ ["--delay" as string]: "0.2s", ["--dur" as string]: "2.4s" }}>
          <circle cx="250" cy="300" r="230" fill={`url(#moonglow-${id})`} className="pulse" style={{ ["--dur" as string]: "7s" }} />
          <circle cx="250" cy="300" r="140" fill={`url(#moon-${id})`} />
          {art.craters.map((c, i) => (
            <circle key={i} cx={c.x} cy={c.y} r={c.r} fill="#8a7a55" opacity={c.o} />
          ))}
        </g>

        {/* Sleigh and team, flying right to left across the moon. */}
        <g transform="translate(0 280)">
          <g className="fly" style={{ ["--from-x" as string]: "540px", ["--from-y" as string]: "50px", ["--to-x" as string]: "-400px", ["--to-y" as string]: "-60px", ["--dur" as string]: "10s", ["--delay" as string]: "-4s" }}>
           <g transform="scale(1.3)">
            {/* Sparkle trail behind the sleigh. */}
            {art.trail.map((t, i) => (
              <circle key={i} cx={t.x} cy={t.y} r={t.r} fill="#fff6d6" className="twinkle" style={{ ["--delay" as string]: `${t.delay}s`, ["--dur" as string]: "1.2s" }} />
            ))}
            {/* Reins */}
            <path d="M-8 -6 L 180 2" stroke={INK} strokeWidth="1.2" />
            {[0, 1, 2, 3].map((i) => (
              <Reindeer key={i} x={i * 48} y={(i % 2) * 4 - 4} phase={i} />
            ))}
            {/* Sleigh with Santa and his sack. */}
            <g transform="translate(206 4)" fill={INK}>
              <path d="M-14 -8 L 26 -8 L 30 -22 L 36 -22 L 34 6 L -10 6 Z" />
              <path d="M-22 12 L 34 12 Q 42 12, 42 4" stroke={INK} strokeWidth="2.6" fill="none" strokeLinecap="round" />
              <path d="M-8 6 L -10 12 M 24 6 L 24 12" stroke={INK} strokeWidth="2.4" />
              <circle cx="6" cy="-18" r="7" />
              <path d="M0 -12 L 14 -12 L 12 -2 L 2 -2 Z" />
              <path d="M4 -24 L 10 -34 L 14 -22 Z" />
              <ellipse cx="24" cy="-16" rx="9" ry="10" />
            </g>
           </g>
          </g>
        </g>

        {/* Snowy hills and a sleeping forest. */}
        <path d="M0 560 C 120 530, 220 548, 320 540 C 410 532, 460 520, 500 528 L500 700 L0 700 Z" fill="#9fb3de" />
        {art.pines.map((p, i) => (
          <path key={i} d={`M${p.x} 572 L ${p.x + 12} ${572 - p.h} L ${p.x + 24} 572 Z`} fill="#1b2a52" />
        ))}
        <path d="M0 600 C 130 578, 240 596, 330 590 C 420 584, 470 576, 500 582 L500 700 L0 700 Z" fill="#e7eefb" />
        {/* A cottage with a lit window. */}
        <g transform="translate(360 562)">
          <rect x="0" y="0" width="56" height="36" fill="#3d2a3c" />
          <path d="M-8 2 L 28 -24 L 64 2 Z" fill="#f4f8ff" />
          <rect x="20" y="12" width="14" height="12" fill="#ffd27a" className="pulse" style={{ ["--dur" as string]: "5s" }} />
        </g>
      </svg>

      <SnowCanvas className="absolute inset-0" density={0.45} />

      <div className="absolute inset-x-[8%] top-[5.5%] flex flex-col items-center text-center">
        <p className="fade-in font-sans text-[2.8cqw] tracking-[0.42em] text-gold-200 uppercase" style={{ ["--delay" as string]: "0.8s" }}>
          On Christmas Eve
        </p>
        <p
          className="fade-in text-gilded mt-[0.5cqw] px-[2cqw] font-script leading-[1.2]"
          style={{ fontSize: nameSize(config.recipientName, 14, 7), ["--delay" as string]: "1.3s", ["--dur" as string]: "2s" }}
        >
          {config.recipientName}
        </p>
      </div>

      {config.subtitle && (
        <p
          className="fade-in absolute inset-x-[8%] bottom-[4.5%] text-center font-serif text-[4.4cqw] leading-snug text-[#1d2f5e] italic"
          style={{ ["--delay" as string]: "2.4s" }}
        >
          {config.subtitle}
        </p>
      )}
    </div>
  );
}

export function ReindeerBack({ config }: FaceProps) {
  return (
    <CardBack
      config={config}
      theme={{ paper: "linear-gradient(170deg, #f6f8ff 0%, #e2e8f7 100%)", ink: "#16224a", accent: "#24407e", border: "#a9b8dc" }}
      motif={
        <svg viewBox="0 0 100 40" aria-hidden>
          <circle cx="50" cy="20" r="16" fill="#f3e6bd" />
          <path d="M30 26 L 72 16" stroke={INK} strokeWidth="1" />
          <ellipse cx="40" cy="24" rx="6" ry="2.6" fill={INK} />
          <ellipse cx="56" cy="20" rx="6" ry="2.6" fill={INK} />
          <path d="M68 18 L 76 14 L 78 20 L 66 22 Z" fill={INK} />
        </svg>
      }
    />
  );
}
