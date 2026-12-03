import { useId, useMemo } from "react";
import { Lines, nameSize, seeded, type FaceProps } from "./shared";

const INK = "#ad2230";
const PAPER = "#f4ecd9";

/** Line-art village along the foot of the postcard, drawn in order. */
const SKYLINE = [
  // House, left.
  "M60 440 L60 382 L100 342 L140 382 L140 440",
  "M54 386 L100 338 L146 386",
  "M118 360 L118 340 L128 340 L128 370",
  // Church with steeple.
  "M200 440 L200 378 L232 350 L232 440",
  "M232 440 L232 318 L262 318 L262 440",
  "M228 322 L247 272 L266 322",
  "M247 272 L247 252 M240 260 L254 260",
  "M262 440 L262 372 L300 372 L300 440",
  "M258 376 L281 350 L304 376",
  // Tall house, middle.
  "M330 440 L330 350 L380 306 L430 350 L430 440",
  "M324 354 L380 300 L436 354",
  "M404 330 L404 304 L416 304 L416 342",
  // Cottage, right.
  "M500 440 L500 392 L540 360 L580 392 L580 440",
  "M494 396 L540 354 L586 396",
  "M512 380 L512 360 L522 360 L522 372",
  // Snowy ground.
  "M28 440 C 120 432, 180 446, 260 440 C 340 434, 420 448, 500 440 C 560 435, 620 444, 672 438",
];

const TREES = [
  [168, 440, 46],
  [186, 440, 30],
  [452, 440, 52],
  [474, 440, 34],
  [612, 440, 50],
  [640, 440, 36],
];

const WINDOWS = [
  [74, 396, 18, 18],
  [108, 396, 18, 18],
  [92, 418, 14, 22],
  [240, 340, 14, 18],
  [272, 392, 18, 16],
  [344, 366, 20, 20],
  [396, 366, 20, 20],
  [344, 404, 20, 20],
  [372, 412, 16, 28],
  [396, 404, 20, 20],
  [514, 404, 18, 16],
  [548, 404, 18, 16],
];

const CHIMNEYS = [
  [123, 338],
  [410, 302],
  [517, 358],
];

/**
 * Winter Postcard: cream card stock and red ink. The village draws itself
 * along the bottom, its windows warm up, the chimneys smoke and ink-drawn
 * snowflakes drift down past the stamp and postmark.
 */
export function PostcardFront({ config }: FaceProps) {
  const id = useId().replace(/:/g, "");
  const flakes = useMemo(() => {
    const rng = seeded(25);
    return Array.from({ length: 22 }, () => ({
      x: rng() * 700,
      scale: 0.7 + rng() * 0.9,
      dur: 16 + rng() * 12,
      delay: -rng() * 28,
      drift: (rng() - 0.5) * 60,
    }));
  }, []);

  return (
    <div className="card-face" style={{ background: PAPER }}>
      <svg viewBox="0 0 700 500" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <filter id={`grain-${id}`}>
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" />
            <feColorMatrix values="0 0 0 0 0.45  0 0 0 0 0.35  0 0 0 0 0.25  0 0 0 0.5 0" />
          </filter>
          <radialGradient id={`age-${id}`} cx="0.5" cy="0.5" r="0.75">
            <stop offset="0.6" stopColor="#000" stopOpacity="0" />
            <stop offset="1" stopColor="#6b4a20" stopOpacity="0.18" />
          </radialGradient>
          <path id={`ring-${id}`} d="M 498 150 a 36 36 0 1 1 72 0 a 36 36 0 1 1 -72 0" />
        </defs>

        <rect width="700" height="500" filter={`url(#grain-${id})`} opacity="0.28" />
        <rect width="700" height="500" fill={`url(#age-${id})`} />

        {/* Ruled border. */}
        <rect x="16" y="16" width="668" height="468" fill="none" stroke={INK} strokeWidth="2" pathLength={1} className="draw" style={{ ["--dur" as string]: "2.2s" }} />
        <rect x="23" y="23" width="654" height="454" fill="none" stroke={INK} strokeWidth="0.8" opacity="0.6" pathLength={1} className="draw" style={{ ["--dur" as string]: "2.2s", ["--delay" as string]: "0.2s" }} />

        {/* Ink snowflakes. */}
        {flakes.map((f, i) => (
          <g key={i} transform={`translate(${f.x.toFixed(0)} 0) scale(${f.scale.toFixed(2)})`}>
            <g className="flake-fall" style={{ ["--dur" as string]: `${f.dur}s`, ["--delay" as string]: `${f.delay}s`, ["--drift" as string]: `${f.drift}px`, ["--fall" as string]: `${540 / f.scale}px` }}>
              <path d="M0 -5 L0 5 M-4.3 -2.5 L4.3 2.5 M-4.3 2.5 L4.3 -2.5" stroke={INK} strokeWidth="1.1" strokeLinecap="round" opacity="0.55" />
            </g>
          </g>
        ))}

        {/* Windows glow first, so the ink lines sit on top. */}
        {WINDOWS.map(([x, y, w, h], i) => (
          <rect
            key={i}
            x={x}
            y={y}
            width={w}
            height={h}
            fill="#f3b94a"
            className="twinkle"
            style={{ ["--delay" as string]: `${2.4 + (i % 5) * 0.7}s`, ["--dur" as string]: `${4 + (i % 3)}s` }}
          />
        ))}

        <g fill="none" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
          {SKYLINE.map((d, i) => (
            <path key={i} d={d} pathLength={1} className="draw" style={{ ["--delay" as string]: `${0.6 + i * 0.12}s`, ["--dur" as string]: "1.3s" }} />
          ))}
          {WINDOWS.map(([x, y, w, h], i) => (
            <path
              key={i}
              d={`M${x} ${y} h${w} v${h} h${-w} Z M${x + w / 2} ${y} v${h}`}
              strokeWidth="1.4"
              pathLength={1}
              className="draw"
              style={{ ["--delay" as string]: `${1.6 + i * 0.06}s`, ["--dur" as string]: "0.8s" }}
            />
          ))}
          {TREES.map(([x, y, h], i) => (
            <path
              key={i}
              d={`M${x} ${y - h} L${x + h * 0.28} ${y - h * 0.55} L${x + h * 0.14} ${y - h * 0.55} L${x + h * 0.4} ${y - h * 0.12} L${x - h * 0.4} ${y - h * 0.12} L${x - h * 0.14} ${y - h * 0.55} L${x - h * 0.28} ${y - h * 0.55} Z M${x} ${y - h * 0.12} L${x} ${y}`}
              pathLength={1}
              className="draw"
              style={{ ["--delay" as string]: `${1.2 + i * 0.15}s` }}
            />
          ))}
          {/* Church rose window. */}
          <circle cx="247" cy="344" r="7" pathLength={1} className="draw" style={{ ["--delay" as string]: "1.4s" }} />
        </g>

        {/* Chimney smoke. */}
        {CHIMNEYS.map(([x, y], c) => (
          <g key={c} transform={`translate(${x} ${y - 4})`}>
            {[0, 1, 2].map((k) => (
              <path
                key={k}
                d="M0 0 c -5 -6, 5 -10, 0 -16 c -5 -6, 5 -10, 0 -16"
                fill="none"
                stroke={INK}
                strokeWidth="1.6"
                strokeLinecap="round"
                className="smoke"
                style={{ ["--delay" as string]: `${3 + c * 0.6 + k * 1.5}s`, ["--dur" as string]: "4.5s", opacity: 0 }}
              />
            ))}
          </g>
        ))}

        {/* Stamp. */}
        <g transform="rotate(3 600 98)" className="fade-in" style={{ ["--delay" as string]: "1s" }}>
          <rect x="556" y="44" width="92" height="110" fill="#fbf6ea" />
          <rect x="556" y="44" width="92" height="110" fill="none" stroke={PAPER} strokeWidth="7" strokeDasharray="0.1 9" strokeLinecap="round" />
          <rect x="566" y="54" width="72" height="90" fill="none" stroke={INK} strokeWidth="1.4" />
          <path d="M602 72 L618 100 L610 100 L622 120 L582 120 L594 100 L586 100 Z" fill={INK} />
          <path d="M602 64 l2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z" fill="#d89b2b" />
          <text x="602" y="138" textAnchor="middle" fontFamily="var(--font-cormorant)" fontSize="13" letterSpacing="3" fill={INK}>
            NOËL
          </text>
          <text x="572" y="68" fontFamily="var(--font-cormorant)" fontSize="11" fill={INK}>
            25
          </text>
        </g>

        {/* Postmark. */}
        <g className="fade-in" style={{ ["--delay" as string]: "1.8s" }} opacity="0.72">
          <circle cx="534" cy="150" r="40" fill="none" stroke={INK} strokeWidth="1.6" />
          <circle cx="534" cy="150" r="27" fill="none" stroke={INK} strokeWidth="0.9" />
          <text fontFamily="var(--font-inter)" fontSize="7.4" letterSpacing="2.2" fill={INK}>
            <textPath href={`#ring-${id}`}>NORTH POLE · 24 DEC · WINTER POST ·</textPath>
          </text>
          <text x="534" y="155" textAnchor="middle" fontFamily="var(--font-cormorant)" fontSize="15" fontStyle="italic" fill={INK}>
            Xmas
          </text>
          {[0, 1, 2, 3].map((k) => (
            <path key={k} d={`M404 ${128 + k * 13} q 11 -6 22 0 t 22 0 t 22 0 t 22 0`} fill="none" stroke={INK} strokeWidth="1.4" />
          ))}
        </g>
      </svg>

      <div className="absolute top-[11%] left-[7%] max-w-[52%]" style={{ color: INK }}>
        <p className="fade-in font-sans text-[1.9cqw] tracking-[0.46em] uppercase" style={{ ["--delay" as string]: "0.6s" }}>
          Season&rsquo;s Greetings
        </p>
        <p className="fade-in font-script leading-[1.15]" style={{ fontSize: nameSize(config.recipientName, 10, 7), ["--delay" as string]: "1.1s", ["--dur" as string]: "2s" }}>
          {config.recipientName}
        </p>
        {config.subtitle && (
          <p className="fade-in mt-[0.6cqw] font-serif text-[2.8cqw] leading-snug italic opacity-85" style={{ ["--delay" as string]: "1.8s" }}>
            {config.subtitle}
          </p>
        )}
      </div>
    </div>
  );
}

/** The writing side of the postcard: message on the left, address on the right. */
export function PostcardBack({ config }: FaceProps) {
  return (
    <div className="card-face" style={{ background: PAPER, color: INK }}>
      <div className="pointer-events-none absolute inset-[2.4cqw] border" style={{ borderColor: `${INK}66` }} />
      <div className="absolute top-[12%] bottom-[12%] left-[58%] w-px" style={{ background: `${INK}55` }} />
      <div className="absolute top-[9%] bottom-[9%] left-[6%] flex w-[48%] flex-col justify-center">
        <p className="font-script leading-none" style={{ fontSize: nameSize(`Dear ${config.recipientName},`, 6, 13) }}>
          Dear {config.recipientName},
        </p>
        <p className="mt-[2.4cqw] font-serif text-[2.9cqw] leading-[1.45] italic" style={{ color: "#5b2a22" }}>
          <Lines text={config.message} />
        </p>
        <p className="mt-[2.4cqw] font-sans text-[1.3cqw] tracking-[0.4em] uppercase opacity-70">With love from</p>
        <p className="font-script leading-tight" style={{ fontSize: nameSize(config.senderName, 5, 14) }}>
          {config.senderName}
        </p>
      </div>
      {/* Stamp box. */}
      <div
        className="absolute top-[8%] right-[6%] grid h-[24%] w-[14%] place-items-center border border-dashed text-center font-sans text-[1.1cqw] tracking-[0.2em] uppercase opacity-60"
        style={{ borderColor: INK }}
      >
        Place
        <br />
        stamp
        <br />
        here
      </div>
      {/* Address lines. */}
      <div className="absolute right-[6%] bottom-[16%] left-[62%]">
        <p className="font-script leading-[1.1]" style={{ fontSize: nameSize(config.recipientName, 5.2, 9) }}>
          {config.recipientName}
        </p>
        {[0, 1, 2].map((i) => (
          <div key={i} className="mt-[3.4cqw] h-px" style={{ background: `${INK}55` }} />
        ))}
      </div>
    </div>
  );
}
