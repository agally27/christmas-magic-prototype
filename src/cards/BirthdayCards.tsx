import { useId, useMemo, type CSSProperties } from "react";
import { OCCASIONS } from "@/config/occasions";
import { CardBack, nameSize, seeded, type FaceProps } from "./shared";

/**
 * Birthday cards, drawn in code like the other animated cards: a cake whose
 * candles light one by one, balloons rising over the hills, a wish on a
 * starry hilltop, and a present that bursts open in confetti.
 */

const KICKER = OCCASIONS.birthday.kicker;
const v = (vars: Record<string, string | number>) => vars as CSSProperties;
const PARTY = ["#ff7aa2", "#ffd166", "#5ec8e5", "#8fd694", "#b69cff", "#ff9f68", "#ffffff"];

/** Paper confetti bursting from a point (in % of the card) at a given time. */
function Burst({ x, y, at, count = 46, seed = 1, spread = 46 }: { x: number; y: number; at: number; count?: number; seed?: number; spread?: number }) {
  const bits = useMemo(() => {
    const rng = seeded(seed);
    return Array.from({ length: count }, () => {
      const angle = -Math.PI / 2 + (rng() - 0.5) * Math.PI * 1.25;
      const dist = spread * (0.45 + rng() * 0.55);
      // Rounded, so the server and the browser write the same styles.
      const fix = (n: number) => Math.round(n * 100) / 100;
      return {
        dx: fix(Math.cos(angle) * dist),
        dy: fix(Math.sin(angle) * dist),
        r: fix((rng() - 0.5) * 900),
        w: fix(1 + rng() * 1.6),
        round: rng() < 0.3,
        c: PARTY[Math.floor(rng() * PARTY.length)],
        delay: fix(at + rng() * 0.25),
        dur: fix(2.6 + rng() * 1.6),
      };
    });
  }, [count, seed, spread, at]);
  return (
    <>
      {bits.map((b, i) => (
        <span
          key={i}
          className="burst absolute"
          style={{
            left: `${x}%`,
            top: `${y}%`,
            width: `${b.w}cqw`,
            height: b.round ? `${b.w}cqw` : `${Math.round(b.w * 45) / 100}cqw`,
            borderRadius: b.round ? "50%" : "1px",
            background: b.c,
            ...v({ "--dx": `${b.dx}cqw`, "--dy": `${b.dy}cqw`, "--r": `${b.r}deg`, "--delay": `${b.delay}s`, "--dur": `${b.dur}s` }),
          }}
        />
      ))}
    </>
  );
}

/** "Happy Birthday" and the recipient's name. */
function Title({ name, at, color, kickerColor, shadow, gilded = false, top = "6%" }: { name: string; at: number; color: string; kickerColor: string; shadow: string; gilded?: boolean; top?: string }) {
  return (
    <div className="pointer-events-none absolute inset-x-[7%] flex flex-col items-center text-center" style={{ top }}>
      <p className="fade-in font-serif text-[5.4cqw] tracking-[0.16em] italic" style={{ color: kickerColor, textShadow: shadow, ...v({ "--delay": `${at}s` }) }}>
        {KICKER}
      </p>
      <p
        className={`fade-in px-[2cqw] font-script leading-[1.25] ${gilded ? "text-gilded" : ""}`}
        style={{ fontSize: nameSize(name, 15, 7), ...(gilded ? {} : { color, textShadow: shadow }), ...v({ "--delay": `${at + 0.6}s`, "--dur": "2s" }) }}
      >
        {name}
      </p>
    </div>
  );
}

function Closing({ text, at, color }: { text?: string; at: number; color: string }) {
  if (!text) return null;
  return (
    <p className="fade-in absolute inset-x-[10%] bottom-[4.5%] text-center font-serif text-[4.4cqw] leading-snug italic" style={{ color, ...v({ "--delay": `${at}s` }) }}>
      {text}
    </p>
  );
}

/* ------------------------------------------------------------------ */
/* The Birthday Cake                                                   */
/* ------------------------------------------------------------------ */

const CANDLE_X = [190, 210, 230, 250, 270, 290, 310];

export function CakeFront({ config }: FaceProps) {
  const id = useId().replace(/:/g, "");
  const sprinkles = useMemo(() => {
    const rng = seeded(41);
    return Array.from({ length: 60 }, () => {
      const top = rng() < 0.4;
      return {
        x: top ? 176 + rng() * 148 : 128 + rng() * 244,
        y: top ? 492 + rng() * 34 : 572 + rng() * 60,
        r: rng() * 180,
        c: PARTY[Math.floor(rng() * 6)],
      };
    });
  }, []);
  const flags = Array.from({ length: 11 }, (_, i) => i);
  return (
    <div className="card-face" style={{ background: "radial-gradient(ellipse at 50% 42%, #fffaf2 0%, #fbe9dc 62%, #f3d4c6 100%)" }}>
      <svg viewBox="0 0 500 700" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <radialGradient id={`glow-${id}`}>
            <stop offset="0" stopColor="#ffd88a" stopOpacity="0.7" />
            <stop offset="1" stopColor="#ffb347" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`tier-${id}`} x1="0" x2="1">
            <stop offset="0" stopColor="#f6c9d4" />
            <stop offset="0.4" stopColor="#ffe4ea" />
            <stop offset="1" stopColor="#efb3c3" />
          </linearGradient>
          <linearGradient id={`cream-${id}`} x1="0" x2="1">
            <stop offset="0" stopColor="#f4e3cf" />
            <stop offset="0.45" stopColor="#fffaf1" />
            <stop offset="1" stopColor="#ead4bb" />
          </linearGradient>
        </defs>

        {/* Bunting strung across the top. */}
        <path d="M-10 26 Q 250 92 510 26" fill="none" stroke="#c79a7a" strokeWidth="2" pathLength={1} className="draw" style={v({ "--dur": "1.4s" })} />
        {flags.map((i) => {
          const t = (i + 0.5) / flags.length;
          const x = -10 + t * 520;
          const y = 26 + 4 * t * (1 - t) * 66;
          return (
            <path
              key={i}
              d={`M${x - 17} ${y - 2} L ${x + 17} ${y + 2} L ${x + 1} ${y + 40} Z`}
              fill={PARTY[i % 6]}
              className="pop-in"
              style={v({ "--delay": `${0.3 + i * 0.07}s`, "--dur": "0.8s" })}
            />
          );
        })}

        <g transform="translate(0 -40)">
        {/* Warm glow once the candles are lit. */}
        <circle cx="250" cy="380" r="190" fill={`url(#glow-${id})`} className="fade-in" style={v({ "--delay": "3.4s", "--dur": "2s" })} />

        <g className="fade-in" style={v({ "--delay": "0.6s" })}>
          {/* Cake stand. */}
          <ellipse cx="250" cy="650" rx="170" ry="16" fill="#e6d2c0" />
          <rect x="236" y="652" width="28" height="30" fill="#dcc6b2" />
          <ellipse cx="250" cy="684" rx="70" ry="8" fill="#d6bfa9" />
          {/* Bottom tier with cream drips. */}
          <rect x="120" y="556" width="260" height="92" rx="10" fill={`url(#tier-${id})`} />
          <path d="M120 566 Q120 552 136 552 L364 552 Q380 552 380 566 L380 580 Q370 598 360 580 Q350 604 338 580 Q326 596 314 580 Q300 610 288 580 Q276 596 262 580 Q250 604 238 580 Q224 596 212 580 Q200 606 186 580 Q174 596 162 580 Q150 600 138 580 Q128 594 120 580 Z" fill={`url(#cream-${id})`} />
          {/* Top tier. */}
          <rect x="172" y="474" width="156" height="84" rx="8" fill={`url(#cream-${id})`} />
          <path d="M172 484 Q172 470 186 470 L314 470 Q328 470 328 484 L328 494 Q318 512 306 494 Q294 516 280 494 Q268 508 254 494 Q240 516 226 494 Q214 510 200 494 Q188 514 178 494 L172 494 Z" fill="#ff8fab" />
          {sprinkles.map((s, i) => (
            <rect key={i} x={s.x} y={s.y} width="7" height="2.4" rx="1.2" fill={s.c} transform={`rotate(${s.r} ${s.x} ${s.y})`} />
          ))}
          {/* Strawberries on the lower tier. */}
          {[136, 158, 342, 364].map((x, i) => (
            <g key={i}>
              <path d={`M${x} 532 q 11 2 9 13 q -4 10 -9 12 q -5 -2 -9 -12 q -2 -11 9 -13 Z`} fill="#e23a4e" />
              <path d={`M${x - 6} 532 l 6 -6 l 6 6`} fill="none" stroke="#4f9a4a" strokeWidth="3" strokeLinecap="round" />
            </g>
          ))}
        </g>

        {/* Candles, then their flames light one by one. */}
        {CANDLE_X.map((x, i) => (
          <g key={i}>
            <g className="pop-in" style={v({ "--delay": `${1.2 + i * 0.12}s`, "--dur": "0.7s" })}>
              <rect x={x - 5} y="404" width="10" height="56" rx="3" fill="#fff8f0" />
              {[0, 1, 2, 3].map((k) => (
                <path key={k} d={`M${x - 5} ${412 + k * 13} l 10 -7`} stroke={PARTY[(i + 1) % 6]} strokeWidth="4" />
              ))}
              <path d={`M${x} 404 l 0 -8`} stroke="#3a2a1c" strokeWidth="2" strokeLinecap="round" />
            </g>
            <g className="fade-in" style={v({ "--delay": `${2.4 + i * 0.26}s`, "--dur": "0.5s" })}>
              <g className="flicker" style={v({ "--dur": `${1.1 + i * 0.23}s` })}>
                <path d={`M${x} 360 C ${x + 10} 376, ${x + 9} 392, ${x} 398 C ${x - 9} 392, ${x - 10} 376, ${x} 360 Z`} fill="#ffb53a" />
                <path d={`M${x} 374 C ${x + 4} 382, ${x + 4} 390, ${x} 394 C ${x - 4} 390, ${x - 4} 382, ${x} 374 Z`} fill="#fff6c8" />
              </g>
            </g>
          </g>
        ))}
        </g>
      </svg>

      <Burst x={50} y={50} at={4.4} seed={7} />
      <Title name={config.recipientName} at={4.6} color="#b8325a" kickerColor="#a8654a" shadow="0 2px 10px rgba(255,255,255,0.8)" top="15%" />
      <Closing text={config.subtitle} at={5.6} color="#7a4a3a" />
    </div>
  );
}

export function CakeBack({ config }: FaceProps) {
  return (
    <CardBack
      config={config}
      theme={{ paper: "linear-gradient(170deg, #fffaf3 0%, #fbe8de 100%)", ink: "#5a2a2a", accent: "#c23a63", border: "#efc2c9" }}
      motif={
        <svg viewBox="0 0 100 50" aria-hidden>
          <rect x="30" y="26" width="40" height="18" rx="3" fill="#ffc2d1" />
          <rect x="30" y="24" width="40" height="6" rx="3" fill="#fff4ea" />
          <rect x="48" y="12" width="4" height="12" fill="#fff" stroke="#ff8fab" />
          <path d="M50 3 C 53 7, 53 10, 50 11 C 47 10, 47 7, 50 3 Z" fill="#ffb53a" />
        </svg>
      }
    />
  );
}

/* ------------------------------------------------------------------ */
/* Up, Up and Away                                                     */
/* ------------------------------------------------------------------ */

const BALLOONS = [
  { x: 120, y: 330, c: "#ff6b81", d: 0.4 },
  { x: 200, y: 268, c: "#ffd166", d: 0.9 },
  { x: 282, y: 300, c: "#5ec8e5", d: 0.2 },
  { x: 360, y: 250, c: "#8fd694", d: 1.3 },
  { x: 160, y: 420, c: "#b69cff", d: 1.6 },
  { x: 330, y: 402, c: "#ff9f68", d: 0.7 },
  { x: 248, y: 410, c: "#ff8fd0", d: 1.9 },
];

export function BalloonsFront({ config }: FaceProps) {
  const id = useId().replace(/:/g, "");
  return (
    <div className="card-face" style={{ background: "linear-gradient(180deg, #7cc8f0 0%, #b6e3fb 48%, #fdf3df 100%)" }}>
      <svg viewBox="0 0 500 700" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <radialGradient id={`shine-${id}`} cx="0.32" cy="0.3" r="0.7">
            <stop offset="0" stopColor="#fff" stopOpacity="0.75" />
            <stop offset="0.3" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* Sun and drifting clouds. */}
        <circle cx="400" cy="120" r="46" fill="#fff4c2" opacity="0.9" />
        {[
          [90, 150, 1, 0],
          [330, 210, 0.8, 3],
          [180, 250, 0.6, 6],
        ].map(([x, y, s, d], i) => (
          <g key={i} className="drift" style={v({ "--dur": `${18 + i * 6}s`, "--delay": `-${d}s` })}>
            <g transform={`translate(${x} ${y}) scale(${s})`} fill="#fff" opacity="0.92">
              <ellipse cx="0" cy="0" rx="58" ry="22" />
              <ellipse cx="-26" cy="-14" rx="28" ry="22" />
              <ellipse cx="18" cy="-20" rx="34" ry="28" />
            </g>
          </g>
        ))}
        {/* Rolling hills with a little village far away. */}
        <path d="M0 560 Q 120 500 250 540 T 500 520 L 500 700 L 0 700 Z" fill="#9fd48a" />
        <g fill="#f3e2c8">
          <rect x="300" y="514" width="14" height="14" />
          <path d="M298 516 l 9 -9 l 9 9 Z" fill="#c9675a" />
          <rect x="322" y="510" width="10" height="20" />
          <path d="M320 512 l 7 -14 l 7 14 Z" fill="#8a6f9e" />
          <rect x="338" y="516" width="14" height="12" />
          <path d="M336 518 l 9 -8 l 9 8 Z" fill="#c9675a" />
        </g>
        <path d="M0 610 Q 150 560 300 600 T 500 590 L 500 700 L 0 700 Z" fill="#7cc06a" />
        <path d="M0 660 Q 200 620 500 650 L 500 700 L 0 700 Z" fill="#5fa857" />
        {/* Flowers in the front field. */}
        {Array.from({ length: 26 }, (_, i) => {
          const rng = seeded(100 + i);
          const x = rng() * 500;
          const y = 640 + rng() * 55;
          return <circle key={i} cx={x} cy={y} r={3 + rng() * 2} fill={i % 3 ? "#fff6a8" : "#ff8fab"} />;
        })}

        {/* Balloons float up from below, then bob on the breeze. */}
        {BALLOONS.map((b, i) => (
          <g key={i} className="rise" style={v({ "--delay": `${b.d}s`, "--dur": `${4.2 + (i % 3) * 0.6}s`, "--from": "760px" })}>
            <g className="bob" style={v({ "--dur": `${3.6 + (i % 4) * 0.7}s`, "--delay": `${-i}s`, "--bob": "-12px" })}>
              <path d={`M${b.x} ${b.y + 46} q -10 40 4 80 q 12 40 -6 90`} fill="none" stroke="#ffffff" strokeOpacity="0.85" strokeWidth="1.6" />
              <ellipse cx={b.x} cy={b.y} rx="34" ry="42" fill={b.c} />
              <ellipse cx={b.x} cy={b.y} rx="34" ry="42" fill={`url(#shine-${id})`} />
              <path d={`M${b.x - 5} ${b.y + 44} l 5 -4 l 5 4 Z`} fill={b.c} />
            </g>
          </g>
        ))}
      </svg>

      <Title name={config.recipientName} at={2.6} color="#24508a" kickerColor="#2f6fb0" shadow="0 1px 10px rgba(255,255,255,0.9)" />
      <Closing text={config.subtitle} at={3.8} color="#2f5a2c" />
    </div>
  );
}

export function BalloonsBack({ config }: FaceProps) {
  return (
    <CardBack
      config={config}
      theme={{ paper: "linear-gradient(170deg, #f6fbff 0%, #e4f2fb 100%)", ink: "#23405e", accent: "#2f6fb0", border: "#b9d9ef" }}
      motif={
        <svg viewBox="0 0 100 50" aria-hidden>
          {[
            [36, "#ff6b81"],
            [50, "#ffd166"],
            [64, "#5ec8e5"],
          ].map(([x, c], i) => (
            <g key={i}>
              <ellipse cx={x as number} cy={18 - (i % 2) * 4} rx="8" ry="10" fill={c as string} />
              <path d={`M${x} ${28 - (i % 2) * 4} q -3 10 0 20`} stroke="#9ab" fill="none" />
            </g>
          ))}
        </svg>
      }
    />
  );
}

/* ------------------------------------------------------------------ */
/* Make a Wish                                                         */
/* ------------------------------------------------------------------ */

export function WishFront({ config }: FaceProps) {
  const id = useId().replace(/:/g, "");
  const stars = useMemo(() => {
    const rng = seeded(77);
    return Array.from({ length: 70 }, () => ({ x: rng() * 500, y: rng() * 470, r: 0.6 + rng() * 1.8, d: rng() * 4, dur: 1.8 + rng() * 3 }));
  }, []);
  const flies = useMemo(() => {
    const rng = seeded(78);
    return Array.from({ length: 14 }, () => ({ left: 8 + rng() * 84, top: 70 + rng() * 22, delay: rng() * 6, dur: 5 + rng() * 4, drift: (rng() - 0.5) * 10 }));
  }, []);
  return (
    <div className="card-face" style={{ background: "radial-gradient(ellipse at 50% 30%, #2d3a7a 0%, #161d48 58%, #0a0d26 100%)" }}>
      <svg viewBox="0 0 500 700" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <radialGradient id={`moon-${id}`}>
            <stop offset="0.55" stopColor="#fff6da" />
            <stop offset="0.62" stopColor="#ffe9a8" stopOpacity="0.35" />
            <stop offset="1" stopColor="#ffe9a8" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`candle-${id}`}>
            <stop offset="0" stopColor="#ffd98a" stopOpacity="0.6" />
            <stop offset="1" stopColor="#ffb347" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`trail-${id}`} x1="0" x2="1">
            <stop offset="0" stopColor="#fff2b0" stopOpacity="0" />
            <stop offset="1" stopColor="#fff8d8" />
          </linearGradient>
        </defs>
        {stars.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" className="twinkle" style={v({ "--delay": `${s.d}s`, "--dur": `${s.dur}s` })} />
        ))}
        <circle cx="96" cy="150" r="80" fill={`url(#moon-${id})`} />
        {/* A shooting star once the wish is made. */}
        <g className="fade-in" style={v({ "--delay": "6.2s", "--dur": "0.2s" })}>
          <g className="shoot-once" style={v({ "--delay": "6.2s" })}>
            <path d="M470 60 L 560 20" stroke={`url(#trail-${id})`} strokeWidth="4" strokeLinecap="round" transform="rotate(180 470 60)" />
            <circle cx="470" cy="60" r="5" fill="#fffbe6" />
          </g>
        </g>
        {/* The village far below, and the hill. */}
        <path d="M0 540 Q 140 500 260 530 T 500 515 L 500 700 L 0 700 Z" fill="#1d2550" />
        {[40, 70, 110, 330, 370, 420, 455].map((x, i) => (
          <rect key={i} x={x} y={522 + (i % 3) * 4} width="5" height="5" fill="#ffd27a" className="twinkle" style={v({ "--dur": `${3 + i}s` })} />
        ))}
        <path d="M0 610 Q 250 520 500 610 L 500 700 L 0 700 Z" fill="#0f1534" />
        {/* The cupcake. */}
        <circle cx="250" cy="500" r="120" fill={`url(#candle-${id})`} className="flicker" style={v({ "--dur": "2.4s" })} />
        <g className="fade-in" style={v({ "--delay": "0.6s" })}>
          <path d="M206 560 L 294 560 L 284 616 L 216 616 Z" fill="#f7c59f" />
          {[0, 1, 2, 3, 4].map((k) => (
            <path key={k} d={`M${214 + k * 18} 560 L ${220 + k * 16} 616`} stroke="#e6a77c" strokeWidth="2" />
          ))}
          <path d="M198 562 Q 196 532 222 530 Q 226 508 250 510 Q 276 506 280 530 Q 306 532 302 562 Z" fill="#ff9fbf" />
          <path d="M222 530 Q 240 540 262 528" fill="none" stroke="#ffc4d8" strokeWidth="4" strokeLinecap="round" />
          <circle cx="250" cy="508" r="7" fill="#e23a4e" />
          <rect x="246" y="464" width="8" height="40" rx="2" fill="#fff8f0" />
          <path d="M246 474 l 8 -5 M246 486 l 8 -5 M246 498 l 8 -5" stroke="#5ec8e5" strokeWidth="3" />
          <path d="M250 464 l 0 -6" stroke="#3a2a1c" strokeWidth="2" strokeLinecap="round" />
        </g>
        {/* Lit until the wish, then blown out with a curl of smoke. */}
        <g className="fade-out" style={v({ "--delay": "5.6s", "--dur": "0.35s" })}>
          <g className="flicker" style={v({ "--dur": "1.3s" })}>
            <path d="M250 424 C 261 440, 260 452, 250 458 C 240 452, 239 440, 250 424 Z" fill="#ffb53a" />
            <path d="M250 438 C 254 446, 254 452, 250 455 C 246 452, 246 446, 250 438 Z" fill="#fff6c8" />
          </g>
        </g>
        <g className="fade-in" style={v({ "--delay": "5.7s", "--dur": "0.3s" })}>
          {[0, 1, 2].map((k) => (
            <circle key={k} cx="250" cy="452" r="6" fill="#c8cbe0" opacity="0.6" className="smoke" style={v({ "--delay": `${5.7 + k * 0.5}s`, "--dur": "3s" })} />
          ))}
        </g>
      </svg>

      {flies.map((f, i) => (
        <span
          key={i}
          className="dust absolute rounded-full bg-[#fff2a8]"
          style={{ left: `${f.left}%`, top: `${f.top}%`, width: "0.8cqw", height: "0.8cqw", boxShadow: "0 0 8px 2px rgba(255,236,150,0.7)", ...v({ "--delay": `${f.delay}s`, "--dur": `${f.dur}s`, "--drift": `${f.drift}cqw` }) }}
        />
      ))}
      <Burst x={50} y={64} at={6.1} seed={11} count={36} spread={40} />
      <Title name={config.recipientName} at={1.2} color="#fff" kickerColor="#ffe2a8" shadow="0 2px 14px rgba(0,0,0,0.5)" gilded />
      <Closing text={config.subtitle} at={7} color="#f6e6c4" />
    </div>
  );
}

export function WishBack({ config }: FaceProps) {
  return (
    <CardBack
      config={config}
      theme={{ paper: "linear-gradient(170deg, #f7f6ff 0%, #e8e6f8 100%)", ink: "#252a55", accent: "#4a4fa8", border: "#c9c8ea" }}
      motif={
        <svg viewBox="0 0 100 40" aria-hidden>
          <path d="M50 4 l 3 9 h 9 l -7 6 3 9 -8 -6 -8 6 3 -9 -7 -6 h 9 Z" fill="#e8b84a" />
        </svg>
      }
    />
  );
}

/* ------------------------------------------------------------------ */
/* The Present                                                         */
/* ------------------------------------------------------------------ */

export function PresentFront({ config }: FaceProps) {
  const sparkles = useMemo(() => {
    const rng = seeded(90);
    return Array.from({ length: 16 }, () => ({ x: 40 + rng() * 420, y: 260 + rng() * 260, s: 6 + rng() * 10, d: 3.1 + rng() * 1.2 }));
  }, []);
  return (
    <div className="card-face" style={{ background: "radial-gradient(ellipse at 50% 46%, #ffb199 0%, #ff7d95 52%, #d84a7e 100%)" }}>
      <svg viewBox="0 0 500 700" className="absolute inset-0 h-full w-full" aria-hidden>
        {/* Soft polka dots. */}
        {Array.from({ length: 40 }, (_, i) => (
          <circle key={i} cx={(i % 8) * 70 + ((i >> 3) % 2) * 35} cy={40 + (i >> 3) * 150} r="10" fill="#fff" opacity="0.12" />
        ))}
        {/* Streamers that fly out with the lid. */}
        {[
          ["M250 470 C 200 380, 120 400, 90 300", "#ffd166"],
          ["M250 470 C 300 380, 380 410, 420 310", "#5ec8e5"],
          ["M250 470 C 230 360, 280 330, 250 250", "#8fd694"],
          ["M250 470 C 180 420, 110 470, 60 420", "#b69cff"],
          ["M250 470 C 320 420, 400 470, 450 420", "#fff"],
        ].map(([d, c], i) => (
          <path key={i} d={d} fill="none" stroke={c} strokeWidth="6" strokeLinecap="round" pathLength={1} className="draw" style={v({ "--delay": `${3 + i * 0.08}s`, "--dur": "0.9s" })} />
        ))}
        {sparkles.map((s, i) => (
          <path
            key={i}
            d={`M${s.x} ${s.y - s.s} L ${s.x + s.s * 0.25} ${s.y - s.s * 0.25} L ${s.x + s.s} ${s.y} L ${s.x + s.s * 0.25} ${s.y + s.s * 0.25} L ${s.x} ${s.y + s.s} L ${s.x - s.s * 0.25} ${s.y + s.s * 0.25} L ${s.x - s.s} ${s.y} L ${s.x - s.s * 0.25} ${s.y - s.s * 0.25} Z`}
            fill="#fff8d0"
            className="pop-in"
            style={v({ "--delay": `${s.d}s`, "--dur": "0.8s" })}
          />
        ))}
        {/* The box. */}
        <g className="fade-in" style={v({ "--delay": "0.4s" })}>
          <ellipse cx="250" cy="632" rx="140" ry="14" fill="#000" opacity="0.15" />
          <rect x="140" y="470" width="220" height="160" rx="6" fill="#3fb6a8" />
          <rect x="140" y="470" width="220" height="18" fill="#2f9c90" />
          <rect x="236" y="470" width="28" height="160" fill="#ffd166" />
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <circle key={k} cx={165 + (k % 3) * 30 + (k > 2 ? 140 : 0)} cy={k % 2 ? 560 : 520} r="5" fill="#fff" opacity="0.5" />
          ))}
        </g>
        {/* The lid wobbles, then pops off. */}
        <g className="fade-in" style={v({ "--delay": "0.4s" })}>
          <g className="lid-pop" style={v({ "--delay": "2.9s" })}>
            <g className="shake" style={v({ "--delay": "1.4s" })}>
              <rect x="128" y="440" width="244" height="40" rx="6" fill="#4cc7b8" />
              <rect x="236" y="440" width="28" height="40" fill="#ffd166" />
              <path d="M250 440 C 210 400, 180 420, 200 440 Z M250 440 C 290 400, 320 420, 300 440 Z" fill="#ffd166" stroke="#e8b84a" strokeWidth="2" />
              <circle cx="250" cy="438" r="9" fill="#e8b84a" />
            </g>
          </g>
        </g>
      </svg>
      <Burst x={50} y={66} at={3} seed={3} count={60} spread={52} />
      <Title name={config.recipientName} at={3.5} color="#fff" kickerColor="#fff3d6" shadow="0 3px 14px rgba(120,20,60,0.45)" />
      <Closing text={config.subtitle} at={4.6} color="#fff3e8" />
    </div>
  );
}

export function PresentBack({ config }: FaceProps) {
  return (
    <CardBack
      config={config}
      theme={{ paper: "linear-gradient(170deg, #fff8f6 0%, #ffe6e4 100%)", ink: "#5a1f36", accent: "#d0446f", border: "#f4bccb" }}
      motif={
        <svg viewBox="0 0 100 50" aria-hidden>
          <rect x="34" y="20" width="32" height="26" rx="2" fill="#3fb6a8" />
          <rect x="31" y="14" width="38" height="8" rx="2" fill="#4cc7b8" />
          <rect x="47" y="14" width="6" height="32" fill="#ffd166" />
          <path d="M50 14 C 42 4, 36 8, 42 14 Z M50 14 C 58 4, 64 8, 58 14 Z" fill="#ffd166" />
        </svg>
      }
    />
  );
}
