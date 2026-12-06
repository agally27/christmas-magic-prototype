import { useId, useMemo } from "react";
import { CardBack, nameSize, seeded, type FaceProps } from "./shared";

const CX = 250;
const CY = 330;
const R = 128;

/** A six-armed snowflake drawn as a single path, centred on 0,0. */
function flakePath(r: number) {
  let d = "";
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const p = (k: number, side: number) => {
      const bx = c * r * k;
      const by = s * r * k;
      const ba = a + side * 0.7;
      return `M${bx.toFixed(1)} ${by.toFixed(1)} l ${(Math.cos(ba) * r * 0.3).toFixed(1)} ${(Math.sin(ba) * r * 0.3).toFixed(1)}`;
    };
    d += `M0 0 L ${(c * r).toFixed(1)} ${(s * r).toFixed(1)} ${p(0.55, 1)} ${p(0.55, -1)} `;
  }
  return d;
}

/**
 * Glass Bauble: a deep red glass ornament swings gently from its ribbon. Gold
 * bands and snowflakes draw themselves across it, light glides over the
 * glass, and glitter twinkles around it.
 */
export function BaubleFront({ config }: FaceProps) {
  const id = useId().replace(/:/g, "");
  const art = useMemo(() => {
    const rng = seeded(909);
    const glitter = Array.from({ length: 34 }, () => {
      const a = rng() * Math.PI * 2;
      const r = R + 24 + rng() * 90;
      return { x: CX + Math.cos(a) * r, y: CY + Math.sin(a) * r * 0.9, s: 3 + rng() * 6, delay: rng() * 4, dur: 1.8 + rng() * 2.4 };
    });
    const flakes = [
      { x: CX - 62, y: CY - 6, r: 22 },
      { x: CX, y: CY + 4, r: 30 },
      { x: CX + 62, y: CY - 6, r: 22 },
    ];
    const dots = Array.from({ length: 13 }, (_, i) => {
      const t = (i + 0.5) / 13;
      const x = CX - R * 0.9 + t * R * 1.8;
      const y = CY + 62 + Math.sin(t * Math.PI) * 14;
      return { x, y, delay: 2.4 + i * 0.06 };
    });
    return { glitter, flakes, dots };
  }, []);

  const band = (dy: number, bulge: number) => {
    const half = Math.sqrt(Math.max(0, R * R - dy * dy)) - 2;
    return `M${CX - half} ${CY + dy} Q ${CX} ${CY + dy + bulge}, ${CX + half} ${CY + dy}`;
  };

  return (
    <div className="card-face" style={{ background: "radial-gradient(ellipse at 50% 42%, #23324f 0%, #121a30 60%, #080c1a 100%)" }}>
      <svg viewBox="0 0 500 700" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <radialGradient id={`glass-${id}`} cx="0.38" cy="0.32" r="0.8">
            <stop offset="0" stopColor="#ff7b7f" />
            <stop offset="0.35" stopColor="#c8202f" />
            <stop offset="0.8" stopColor="#6c0815" />
            <stop offset="1" stopColor="#3a030b" />
          </radialGradient>
          <linearGradient id={`gold-${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#b98a3a" />
            <stop offset="0.4" stopColor="#f6dfa3" />
            <stop offset="0.6" stopColor="#fff6dc" />
            <stop offset="1" stopColor="#c8963f" />
          </linearGradient>
          <linearGradient id={`sheen-${id}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0.28" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <radialGradient id={`halo-${id}`}>
            <stop offset="0.6" stopColor="#ff5a64" stopOpacity="0.22" />
            <stop offset="1" stopColor="#ff5a64" stopOpacity="0" />
          </radialGradient>
          <clipPath id={`clip-${id}`}>
            <circle cx={CX} cy={CY} r={R} />
          </clipPath>
        </defs>

        {art.glitter.map((g, i) => (
          <path
            key={i}
            d={`M${g.x} ${g.y - g.s} L ${g.x + g.s * 0.22} ${g.y - g.s * 0.22} L ${g.x + g.s} ${g.y} L ${g.x + g.s * 0.22} ${g.y + g.s * 0.22} L ${g.x} ${g.y + g.s} L ${g.x - g.s * 0.22} ${g.y + g.s * 0.22} L ${g.x - g.s} ${g.y} L ${g.x - g.s * 0.22} ${g.y - g.s * 0.22} Z`}
            fill="#f6dfa3"
            className="twinkle"
            style={{ ["--delay" as string]: `${g.delay}s`, ["--dur" as string]: `${g.dur}s` }}
          />
        ))}

        {/* Everything below hangs from the hook at the top and swings together. */}
        <g className="swing" style={{ transformOrigin: `${CX}px 0px`, ["--amp" as string]: "3deg", ["--dur" as string]: "5.5s" }}>
          <g className="fade-in" style={{ ["--delay" as string]: "0.2s" }}>
            {/* Ribbon and bow. */}
            <path d={`M${CX} -10 L ${CX} ${CY - R - 26}`} stroke="#d4a548" strokeWidth="3" />
            <path d={`M${CX} 92 C ${CX - 40} 70, ${CX - 52} 112, ${CX - 8} 100 Z M${CX} 92 C ${CX + 40} 70, ${CX + 52} 112, ${CX + 8} 100 Z`} fill="#1e5a3c" />
            <circle cx={CX} cy="96" r="7" fill="#2a7a52" />
            {/* Cap */}
            <rect x={CX - 22} y={CY - R - 24} width="44" height="26" rx="4" fill={`url(#gold-${id})`} />
            <path d={`M${CX - 22} ${CY - R - 14} L ${CX + 22} ${CY - R - 14} M${CX - 22} ${CY - R - 6} L ${CX + 22} ${CY - R - 6}`} stroke="#9a7330" strokeWidth="1.2" />
            <circle cx={CX} cy={CY - R - 30} r="7" fill="none" stroke={`url(#gold-${id})`} strokeWidth="3" />

            {/* Glass. */}
            <circle cx={CX} cy={CY} r={R + 50} fill={`url(#halo-${id})`} className="pulse" style={{ ["--dur" as string]: "6s" }} />
            <circle cx={CX} cy={CY} r={R} fill={`url(#glass-${id})`} />
          </g>

          <g clipPath={`url(#clip-${id})`}>
            {/* Gold bands and snowflakes draw themselves on. */}
            {[
              [-58, -10],
              [-46, -10],
              [46, 10],
              [58, 10],
            ].map(([dy, bulge], i) => (
              <path key={i} d={band(dy, bulge)} fill="none" stroke={`url(#gold-${id})`} strokeWidth={i % 3 === 0 ? 2.4 : 1.2} pathLength={1} className="draw" style={{ ["--delay" as string]: `${0.9 + i * 0.2}s`, ["--dur" as string]: "1.6s" }} />
            ))}
            {art.flakes.map((f, i) => (
              <path key={i} transform={`translate(${f.x} ${f.y})`} d={flakePath(f.r)} fill="none" stroke={`url(#gold-${id})`} strokeWidth="1.8" strokeLinecap="round" pathLength={1} className="draw" style={{ ["--delay" as string]: `${1.6 + i * 0.25}s`, ["--dur" as string]: "2s" }} />
            ))}
            {art.dots.map((d, i) => (
              <circle key={i} cx={d.x} cy={d.y} r="2.6" fill="#f6dfa3" className="fade-in" style={{ ["--delay" as string]: `${d.delay}s` }} />
            ))}
            {/* A band of light glides across the glass. */}
            <g className="fly" style={{ ["--from-x" as string]: "-90px", ["--to-x" as string]: "330px", ["--from-y" as string]: "0px", ["--to-y" as string]: "0px", ["--dur" as string]: "7s", ["--delay" as string]: "1s" }}>
              <rect x={CX - R} y={CY - R} width="70" height={R * 2} fill={`url(#sheen-${id})`} transform={`skewX(-14) translate(${Math.tan((14 * Math.PI) / 180) * CY} 0)`} />
            </g>
          </g>

          {/* Window reflection and rim light. */}
          <ellipse cx={CX - 52} cy={CY - 62} rx="30" ry="18" transform={`rotate(-35 ${CX - 52} ${CY - 62})`} fill="#fff" opacity="0.5" />
          <ellipse cx={CX - 70} cy={CY - 30} rx="6" ry="4" fill="#fff" opacity="0.6" />
          <path d={`M${CX + R * 0.55} ${CY + R * 0.7} A ${R} ${R} 0 0 0 ${CX + R * 0.92} ${CY + R * 0.2}`} stroke="#ffb3b8" strokeWidth="3" fill="none" opacity="0.5" strokeLinecap="round" />
        </g>
      </svg>

      <div className="absolute inset-x-[8%] top-[72%] flex flex-col items-center text-center">
        <p className="fade-in font-sans text-[2.8cqw] tracking-[0.42em] text-gold-200 uppercase" style={{ ["--delay" as string]: "0.8s" }}>
          Merry Christmas
        </p>
        <p
          className="fade-in text-gilded mt-[0.5cqw] px-[2cqw] font-script leading-[1.2]"
          style={{ fontSize: nameSize(config.recipientName, 13, 7), ["--delay" as string]: "1.3s", ["--dur" as string]: "2s" }}
        >
          {config.recipientName}
        </p>
      </div>

      {config.subtitle && (
        <p
          className="fade-in absolute inset-x-[10%] bottom-[3.5%] text-center font-serif text-[4cqw] leading-snug text-gold-100/80 italic"
          style={{ ["--delay" as string]: "2.4s" }}
        >
          {config.subtitle}
        </p>
      )}
    </div>
  );
}

export function BaubleBack({ config }: FaceProps) {
  return (
    <CardBack
      config={config}
      theme={{ paper: "linear-gradient(170deg, #fbf7f0 0%, #efe4d2 100%)", ink: "#2b1218", accent: "#a01b2a", border: "#d6b77a" }}
      motif={
        <svg viewBox="0 0 100 40" aria-hidden>
          <rect x="46" y="2" width="8" height="5" rx="1" fill="#d4a548" />
          <circle cx="50" cy="22" r="15" fill="#b3202e" />
          <path d="M37 20 Q 50 24, 63 20" stroke="#e7c27a" strokeWidth="1.2" fill="none" />
          <ellipse cx="44" cy="16" rx="4" ry="2.4" fill="#fff" opacity="0.5" />
        </svg>
      }
    />
  );
}
