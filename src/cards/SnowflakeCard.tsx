import { useId, useMemo } from "react";
import { CardBack, nameSize, seeded, type FaceProps } from "./shared";

/** A paper-cut snowflake, as a stroked path centred on 0,0 with radius r. */
function paperFlake(r: number, seed: number) {
  const rng = seeded(seed);
  const branches = [0.3 + rng() * 0.1, 0.55 + rng() * 0.1, 0.78 + rng() * 0.08];
  const lens = branches.map((_, i) => (0.34 - i * 0.08) * (0.8 + rng() * 0.4));
  const angle = 0.55 + rng() * 0.35;
  const ring = 0.18 + rng() * 0.1;
  let d = "";
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    d += `M0 0 L ${(c * r).toFixed(1)} ${(s * r).toFixed(1)} `;
    branches.forEach((k, j) => {
      const bx = c * r * k;
      const by = s * r * k;
      for (const side of [1, -1]) {
        const ba = a + side * angle;
        d += `M${bx.toFixed(1)} ${by.toFixed(1)} l ${(Math.cos(ba) * r * lens[j]).toFixed(1)} ${(Math.sin(ba) * r * lens[j]).toFixed(1)} `;
      }
    });
    // Inner hexagon.
    const a2 = ((i + 1) / 6) * Math.PI * 2 - Math.PI / 2;
    d += `M${(c * r * ring).toFixed(1)} ${(s * r * ring).toFixed(1)} L ${(Math.cos(a2) * r * ring).toFixed(1)} ${(Math.sin(a2) * r * ring).toFixed(1)} `;
  }
  return d;
}

/**
 * Paper Snowflakes: hand-cut paper snowflakes on Scandinavian red. A large
 * one unfolds in the centre, smaller ones pop in around it, and they all
 * turn slowly and drift, casting soft paper shadows.
 */
export function SnowflakeFront({ config }: FaceProps) {
  const id = useId().replace(/:/g, "");
  const art = useMemo(() => {
    const rng = seeded(1206);
    const spots = [
      [80, 110, 44],
      [400, 90, 36],
      [440, 250, 26],
      [60, 300, 30],
      [130, 520, 34],
      [400, 560, 46],
      [270, 640, 22],
      [470, 420, 18],
      [30, 450, 16],
      [210, 60, 18],
      [330, 180, 14],
      [160, 200, 14],
    ];
    const flakes = spots.map(([x, y, r], i) => ({
      x,
      y,
      r,
      d: paperFlake(r, 100 + i * 17),
      sw: Math.max(2.2, r * 0.09),
      delay: 0.6 + rng() * 1.6,
      spin: 30 + rng() * 40,
      dir: rng() > 0.5 ? "normal" : "reverse",
      bob: 6 + rng() * 8,
      bobDur: 5 + rng() * 4,
    }));
    const dots = Array.from({ length: 40 }, () => ({ x: rng() * 500, y: rng() * 700, r: 1 + rng() * 2.4, delay: rng() * 3 }));
    return { flakes, big: paperFlake(118, 4242), dots };
  }, []);

  return (
    <div className="card-face" style={{ background: "radial-gradient(ellipse at 50% 40%, #d0303c 0%, #b01f2c 55%, #8a1220 100%)" }}>
      <svg viewBox="0 0 500 700" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <filter id={`paper-${id}`} x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="2" dy="4" stdDeviation="3" floodColor="#4a0610" floodOpacity="0.45" />
          </filter>
        </defs>

        {/* Linen-like dots in the card stock. */}
        {art.dots.map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r={d.r} fill="#fff" opacity="0.12" className="fade-in" style={{ ["--delay" as string]: `${d.delay}s` }} />
        ))}

        <rect x="18" y="18" width="464" height="664" rx="8" fill="none" stroke="#fff" strokeOpacity="0.8" strokeWidth="1.6" strokeDasharray="6 7" />

        {/* Small flakes: pop in, then turn and bob. */}
        <g filter={`url(#paper-${id})`}>
          {art.flakes.map((f, i) => (
            <g key={i} transform={`translate(${f.x} ${f.y})`}>
              <g className="bob" style={{ ["--bob" as string]: `${-f.bob}px`, ["--dur" as string]: `${f.bobDur}s`, ["--delay" as string]: `${-i}s` }}>
                <g className="pop-in" style={{ ["--delay" as string]: `${f.delay}s` }}>
                  <path
                    d={f.d}
                    stroke="#fffaf3"
                    strokeWidth={f.sw}
                    strokeLinecap="round"
                    fill="none"
                    className="spin-slow"
                    style={{ ["--dur" as string]: `${f.spin}s`, ["--dir" as string]: f.dir }}
                  />
                </g>
              </g>
            </g>
          ))}
        </g>

        {/* The big centre flake unfolds. */}
        <g transform="translate(250 330)" filter={`url(#paper-${id})`}>
          <g className="pop-in" style={{ ["--delay" as string]: "0.3s", ["--dur" as string]: "2.2s" }}>
            <g className="spin-slow" style={{ ["--dur" as string]: "80s" }}>
              <path d={art.big} stroke="#fffaf3" strokeWidth="7" strokeLinecap="round" fill="none" />
              <circle r="16" fill="#fffaf3" />
              <circle r="7" fill="#b01f2c" />
            </g>
          </g>
        </g>
      </svg>

      <div className="absolute inset-x-[8%] top-[71%] flex flex-col items-center text-center">
        <p className="fade-in font-sans text-[2.8cqw] tracking-[0.42em] text-[#fff1e6] uppercase" style={{ ["--delay" as string]: "1.4s" }}>
          God Jul &middot; Merry Christmas
        </p>
        <p
          className="fade-in mt-[0.5cqw] px-[2cqw] font-script leading-[1.2] text-[#fffaf3]"
          style={{ fontSize: nameSize(config.recipientName, 13, 7), ["--delay" as string]: "1.9s", ["--dur" as string]: "2s", textShadow: "0 3px 10px rgba(74,6,16,0.45)" }}
        >
          {config.recipientName}
        </p>
      </div>

      {config.subtitle && (
        <p
          className="fade-in absolute inset-x-[10%] bottom-[4%] text-center font-serif text-[4cqw] leading-snug text-[#fff1e6] italic"
          style={{ ["--delay" as string]: "2.6s" }}
        >
          {config.subtitle}
        </p>
      )}
    </div>
  );
}

export function SnowflakeBack({ config }: FaceProps) {
  return (
    <CardBack
      config={config}
      theme={{ paper: "linear-gradient(170deg, #fffaf4 0%, #f6e9e2 100%)", ink: "#4a0c16", accent: "#b01f2c", border: "#e2a6a8" }}
      motif={
        <svg viewBox="-50 -20 100 40" aria-hidden>
          <path d={paperFlake(17, 4242)} stroke="#b01f2c" strokeWidth="2" strokeLinecap="round" fill="none" />
        </svg>
      }
    />
  );
}
