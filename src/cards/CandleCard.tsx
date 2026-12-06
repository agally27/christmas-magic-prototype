import { useId, useMemo } from "react";
import { CardBack, nameSize, seeded, type FaceProps } from "./shared";

const CANDLES = [
  { x: 168, top: 400, w: 54, color: "#f3e7d0" },
  { x: 250, top: 330, w: 62, color: "#fbf1de" },
  { x: 334, top: 430, w: 52, color: "#f3e7d0" },
];
const BASE = 560;

/**
 * Candlelight: three church candles on a pine garland with baubles. The
 * flames flicker, their warm light breathes on the card, and gold motes rise.
 */
export function CandleFront({ config }: FaceProps) {
  const id = useId().replace(/:/g, "");
  const art = useMemo(() => {
    const rng = seeded(1712);
    // Garland: overlapping needle sprays along a gentle curve.
    const needles: { x: number; y: number; rot: number; len: number; shade: string }[] = [];
    for (let i = 0; i < 150; i++) {
      const t = rng();
      const x = 40 + t * 420;
      const y = BASE + 10 + Math.sin(t * Math.PI) * -6 + (rng() - 0.5) * 34;
      needles.push({ x, y, rot: -90 + (rng() - 0.5) * 160, len: 16 + rng() * 18, shade: rng() > 0.5 ? "#1f5b3a" : "#2d7448" });
    }
    const baubles = [
      { x: 92, y: 584, r: 17, c: "#b3242f" },
      { x: 212, y: 596, r: 13, c: "#d9a84a" },
      { x: 298, y: 598, r: 15, c: "#b3242f" },
      { x: 410, y: 586, r: 16, c: "#d9a84a" },
      { x: 140, y: 606, r: 10, c: "#e9e2d2" },
      { x: 368, y: 608, r: 10, c: "#e9e2d2" },
    ];
    const motes = Array.from({ length: 22 }, () => ({
      left: 22 + rng() * 56,
      top: 30 + rng() * 40,
      size: 0.35 + rng() * 0.6,
      delay: rng() * 8,
      dur: 6 + rng() * 5,
      drift: (rng() - 0.5) * 8,
    }));
    return { needles, baubles, motes };
  }, []);

  return (
    <div className="card-face" style={{ background: "radial-gradient(ellipse at 50% 45%, #5a1420 0%, #3a0c15 55%, #22060c 100%)" }}>
      <svg viewBox="0 0 500 700" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <radialGradient id={`glow-${id}`}>
            <stop offset="0" stopColor="#ffd890" stopOpacity="0.55" />
            <stop offset="0.5" stopColor="#ff9f45" stopOpacity="0.14" />
            <stop offset="1" stopColor="#ff9f45" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`flame-${id}`} cx="0.5" cy="0.75" r="0.75">
            <stop offset="0" stopColor="#fffbe8" />
            <stop offset="0.35" stopColor="#ffe08a" />
            <stop offset="0.75" stopColor="#ff9b30" />
            <stop offset="1" stopColor="#ff6a1a" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`wax-${id}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#c9b590" />
            <stop offset="0.35" stopColor="#fff8ea" />
            <stop offset="0.7" stopColor="#efe1c4" />
            <stop offset="1" stopColor="#b8a27a" />
          </linearGradient>
          <radialGradient id={`ball-${id}`} cx="0.35" cy="0.35" r="0.75">
            <stop offset="0" stopColor="#fff" stopOpacity="0.85" />
            <stop offset="0.25" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Gold border draws itself. */}
        <rect x="20" y="20" width="460" height="660" rx="8" fill="none" stroke="#d4a548" strokeWidth="1.6" pathLength={1} className="draw" style={{ ["--dur" as string]: "2.4s" }} />

        {/* Warm light that breathes with the flames. */}
        {CANDLES.map((c, i) => (
          <circle key={i} cx={c.x} cy={c.top - 30} r="170" fill={`url(#glow-${id})`} className="pulse" style={{ ["--dur" as string]: `${2.6 + i * 0.5}s`, ["--delay" as string]: `${i * 0.4}s` }} />
        ))}

        {CANDLES.map((c, i) => (
          <g key={i} className="fade-in" style={{ ["--delay" as string]: `${0.4 + i * 0.25}s` }}>
            <rect x={c.x - c.w / 2} y={c.top} width={c.w} height={BASE - c.top + 6} rx="4" fill={`url(#wax-${id})`} />
            {/* Melted rim and drips. */}
            <path
              d={`M${c.x - c.w / 2} ${c.top + 4} Q ${c.x - c.w / 4} ${c.top + 22}, ${c.x - c.w / 6} ${c.top + 6} Q ${c.x} ${c.top + 34}, ${c.x + c.w / 8} ${c.top + 6} Q ${c.x + c.w / 3} ${c.top + 16}, ${c.x + c.w / 2} ${c.top + 4} L ${c.x + c.w / 2} ${c.top} L ${c.x - c.w / 2} ${c.top} Z`}
              fill="#fffaf0"
            />
            <ellipse cx={c.x} cy={c.top} rx={c.w / 2} ry="6" fill="#f6ead2" />
            <path d={`M${c.x} ${c.top} L ${c.x + 1} ${c.top - 12}`} stroke="#2b1c12" strokeWidth="2.4" strokeLinecap="round" />
            {/* Flame: an outer glow and a core, flickering at different rates. */}
            <g className="flicker" style={{ ["--dur" as string]: `${1.3 + i * 0.35}s`, ["--delay" as string]: `${i * 0.2}s` }}>
              <path
                d={`M${c.x} ${c.top - 62} C ${c.x + 14} ${c.top - 40}, ${c.x + 14} ${c.top - 18}, ${c.x} ${c.top - 10} C ${c.x - 14} ${c.top - 18}, ${c.x - 14} ${c.top - 40}, ${c.x} ${c.top - 62} Z`}
                fill={`url(#flame-${id})`}
              />
              <path
                d={`M${c.x} ${c.top - 38} C ${c.x + 5} ${c.top - 28}, ${c.x + 5} ${c.top - 18}, ${c.x} ${c.top - 14} C ${c.x - 5} ${c.top - 18}, ${c.x - 5} ${c.top - 28}, ${c.x} ${c.top - 38} Z`}
                fill="#fff"
                opacity="0.85"
              />
              <ellipse cx={c.x} cy={c.top - 14} rx="3.5" ry="5" fill="#5aa0ff" opacity="0.55" />
            </g>
          </g>
        ))}

        {/* Pine garland and baubles in front of the candles. */}
        <g className="fade-in" style={{ ["--delay" as string]: "1.2s" }}>
          {art.needles.map((n, i) => (
            <g key={i} transform={`translate(${n.x} ${n.y}) rotate(${n.rot})`}>
              <path d={`M0 0 L ${n.len} 0`} stroke={n.shade} strokeWidth="3" strokeLinecap="round" />
              {[0.3, 0.55, 0.8].map((k) => (
                <path key={k} d={`M${n.len * k} 0 l 5 -5 M${n.len * k} 0 l 5 5`} stroke={n.shade} strokeWidth="1.6" strokeLinecap="round" />
              ))}
            </g>
          ))}
        </g>
        {art.baubles.map((b, i) => (
          <g key={i} className="pop-in" style={{ ["--delay" as string]: `${1.8 + i * 0.12}s` }}>
            <circle cx={b.x} cy={b.y} r={b.r} fill={b.c} />
            <circle cx={b.x} cy={b.y} r={b.r} fill={`url(#ball-${id})`} />
            <rect x={b.x - 3} y={b.y - b.r - 4} width="6" height="5" rx="1" fill="#d4a548" />
          </g>
        ))}
      </svg>

      {/* Gold motes rising off the flames. */}
      {art.motes.map((m, i) => (
        <span
          key={i}
          className="dust absolute rounded-full bg-[#ffe3a3]"
          style={{
            left: `${m.left}%`,
            top: `${m.top}%`,
            width: `${m.size}cqw`,
            height: `${m.size}cqw`,
            boxShadow: "0 0 6px 1px rgba(255,210,130,0.7)",
            ["--delay" as string]: `${m.delay}s`,
            ["--dur" as string]: `${m.dur}s`,
            ["--drift" as string]: `${m.drift}cqw`,
          }}
        />
      ))}

      <div className="absolute inset-x-[8%] top-[8%] flex flex-col items-center text-center">
        <p className="fade-in font-sans text-[2.8cqw] tracking-[0.42em] text-gold-200 uppercase" style={{ ["--delay" as string]: "0.8s" }}>
          Peace &amp; Light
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
          className="fade-in absolute inset-x-[10%] bottom-[5.5%] text-center font-serif text-[4.4cqw] leading-snug text-gold-100/85 italic"
          style={{ ["--delay" as string]: "2.4s" }}
        >
          {config.subtitle}
        </p>
      )}
    </div>
  );
}

export function CandleBack({ config }: FaceProps) {
  return (
    <CardBack
      config={config}
      theme={{ paper: "linear-gradient(170deg, #fdf8ee 0%, #f3e6cf 100%)", ink: "#3d1219", accent: "#8a1d2c", border: "#d9b97a" }}
      motif={
        <svg viewBox="0 0 100 40" aria-hidden>
          <rect x="45" y="18" width="10" height="20" rx="1.5" fill="#e9d9b8" />
          <path d="M50 4 C 54 10, 54 14, 50 16 C 46 14, 46 10, 50 4 Z" fill="#f0a63a" />
        </svg>
      }
    />
  );
}
