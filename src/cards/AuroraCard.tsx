import { useId, useMemo } from "react";
import { CardBack, nameSize, seeded, type FaceProps } from "./shared";
import { SnowCanvas } from "./SnowCanvas";

/**
 * Northern Lights: ribbons of green and violet aurora ripple over snowy
 * peaks. Below, a red cabin glows, its chimney smokes, and the stars twinkle.
 */
export function AuroraFront({ config }: FaceProps) {
  const id = useId().replace(/:/g, "");
  const art = useMemo(() => {
    const rng = seeded(66);
    const stars = Array.from({ length: 90 }, () => ({
      x: rng() * 500,
      y: rng() * 470,
      r: 0.5 + Math.pow(rng(), 3) * 1.6,
      delay: rng() * 4,
      dur: 2 + rng() * 3,
    }));
    // Each curtain is a wavy ribbon: a top edge and a lower edge further down.
    const curtain = (y: number, amp: number, depth: number, seed: number) => {
      const r = seeded(seed);
      const pts = Array.from({ length: 9 }, (_, i) => [-40 + i * 72, y + Math.sin(i * 1.3 + seed) * amp + (r() - 0.5) * amp]);
      let top = `M${pts[0][0]} ${pts[0][1]}`;
      for (let i = 1; i < pts.length; i++) {
        const [px, py] = pts[i - 1];
        const [x, yy] = pts[i];
        top += ` Q ${px + 36} ${py}, ${(px + x) / 2} ${(py + yy) / 2}`;
      }
      const last = pts[pts.length - 1];
      let bottom = ` L ${last[0]} ${last[1] + depth}`;
      for (let i = pts.length - 2; i >= 0; i--) {
        const [x, yy] = pts[i];
        bottom += ` L ${x} ${yy + depth * (0.7 + 0.3 * Math.sin(i * 2.1 + seed))}`;
      }
      return top + bottom + " Z";
    };
    const curtains = [
      { d: curtain(150, 40, 190, 1), fill: "green", dur: 11, delay: 0, lo: 0.4, hi: 0.85 },
      { d: curtain(110, 50, 150, 4), fill: "violet", dur: 14, delay: -4, lo: 0.25, hi: 0.6 },
      { d: curtain(210, 30, 140, 7), fill: "green", dur: 9, delay: -2, lo: 0.35, hi: 0.75 },
    ];
    // Vertical rays give the curtains their streaky, folded look.
    const rays = Array.from({ length: 46 }, (_, i) => {
      const x = -10 + i * 11.5 + rng() * 6;
      const top = 110 + Math.sin(i * 0.35) * 40 + rng() * 30;
      return { x, top, h: 90 + rng() * 130, w: 2 + rng() * 5, violet: rng() > 0.78, delay: rng() * 6, dur: 3 + rng() * 4 };
    });
    const pines = Array.from({ length: 26 }, (_, i) => ({ x: -10 + i * 20 + rng() * 8, h: 34 + rng() * 54, front: i % 3 === 0 }));
    return { stars, curtains, rays, pines };
  }, []);

  return (
    <div className="card-face" style={{ background: "linear-gradient(180deg, #040a1c 0%, #0b1d36 50%, #183b55 100%)" }}>
      <svg viewBox="0 0 500 700" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <linearGradient id={`green-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#7cffc4" stopOpacity="0" />
            <stop offset="0.25" stopColor="#5dffb0" stopOpacity="0.85" />
            <stop offset="0.7" stopColor="#1fd39a" stopOpacity="0.35" />
            <stop offset="1" stopColor="#1fd39a" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`violet-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#d08bff" stopOpacity="0" />
            <stop offset="0.3" stopColor="#b06bff" stopOpacity="0.7" />
            <stop offset="1" stopColor="#5d4bff" stopOpacity="0" />
          </linearGradient>
          <filter id={`soft-${id}`} x="-10%" y="-20%" width="120%" height="140%">
            <feGaussianBlur stdDeviation="9" />
          </filter>
          <radialGradient id={`window-${id}`}>
            <stop offset="0" stopColor="#ffd890" stopOpacity="0.7" />
            <stop offset="1" stopColor="#ffd890" stopOpacity="0" />
          </radialGradient>
        </defs>

        {art.stars.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" className="twinkle" style={{ ["--delay" as string]: `${s.delay}s`, ["--dur" as string]: `${s.dur}s` }} />
        ))}

        {/* Aurora curtains. */}
        <g filter={`url(#soft-${id})`} style={{ mixBlendMode: "screen" }}>
          {art.curtains.map((c, i) => (
            <g key={i} className="fade-in" style={{ ["--delay" as string]: `${0.4 + i * 0.5}s`, ["--dur" as string]: "3s" }}>
              <path
                d={c.d}
                fill={`url(#${c.fill}-${id})`}
                className="aurora"
                style={{ ["--dur" as string]: `${c.dur}s`, ["--delay" as string]: `${c.delay}s`, ["--lo" as string]: String(c.lo), ["--hi" as string]: String(c.hi) }}
              />
            </g>
          ))}
        </g>
        <g className="fade-in" style={{ mixBlendMode: "screen", ["--delay" as string]: "1.4s", ["--dur" as string]: "3s" }}>
          {art.rays.map((r, i) => (
            <rect
              key={i}
              x={r.x}
              y={r.top}
              width={r.w}
              height={r.h}
              rx={r.w / 2}
              fill={`url(#${r.violet ? "violet" : "green"}-${id})`}
              className="twinkle"
              style={{ ["--delay" as string]: `${r.delay}s`, ["--dur" as string]: `${r.dur}s` }}
            />
          ))}
        </g>

        {/* Mountains with snowy caps. */}
        <path d="M-20 520 L 90 380 L 150 440 L 230 340 L 330 470 L 400 400 L 520 520 Z" fill="#20364f" />
        <path d="M90 380 L 112 408 L 100 404 L 84 420 L 70 404 Z M230 340 L 262 382 L 244 376 L 228 394 L 212 372 L 200 380 Z M400 400 L 424 424 L 410 420 L 396 432 L 384 420 Z" fill="#e8f1ff" opacity="0.9" />
        <path d="M0 560 C 120 530, 220 552, 320 540 C 410 530, 460 524, 500 530 L500 700 L0 700 Z" fill="#c7d8ee" />

        {/* Pines behind the cabin. */}
        {art.pines.filter((p) => !p.front).map((p, i) => (
          <path key={i} d={`M${p.x} 566 L ${p.x + 10} ${566 - p.h} L ${p.x + 20} 566 Z`} fill="#11263d" />
        ))}

        {/* The cabin. */}
        <g transform="translate(206 528)" className="fade-in" style={{ ["--delay" as string]: "0.8s" }}>
          <circle cx="44" cy="40" r="80" fill={`url(#window-${id})`} className="pulse" style={{ ["--dur" as string]: "5s" }} />
          <rect x="0" y="12" width="90" height="56" fill="#9e2a2b" />
          <path d="M0 24 L 90 24 M0 38 L 90 38 M0 52 L 90 52" stroke="#7a1f22" strokeWidth="1.2" />
          <path d="M-12 16 L 45 -22 L 102 16 Z" fill="#2a1a1a" />
          <path d="M-14 18 L 45 -24 L 104 18 L 96 20 L 45 -14 L -6 20 Z" fill="#f4f8ff" />
          <rect x="64" y="-16" width="12" height="20" fill="#3c2a28" />
          <rect x="14" y="30" width="20" height="18" fill="#ffcf73" />
          <path d="M24 30 L 24 48 M14 39 L 34 39" stroke="#7a1f22" strokeWidth="1.6" />
          <rect x="52" y="36" width="18" height="32" fill="#5a1a1c" />
          {[0, 1, 2].map((i) => (
            <circle key={i} cx="70" cy="-20" r={6 + i * 2} fill="#cdd7e6" opacity="0.5" className="smoke" style={{ ["--delay" as string]: `${i * 1.5}s`, ["--dur" as string]: "4.5s" }} />
          ))}
        </g>

        <path d="M0 600 C 130 584, 240 598, 330 594 C 420 588, 470 582, 500 586 L500 700 L0 700 Z" fill="#eef4fc" />
        {art.pines.filter((p) => p.front).map((p, i) => (
          <path key={i} d={`M${p.x} 610 L ${p.x + 12} ${610 - p.h * 1.2} L ${p.x + 24} 610 Z`} fill="#0d1e31" />
        ))}
      </svg>

      <SnowCanvas className="absolute inset-0" density={0.35} />

      <div className="absolute inset-x-[8%] top-[5.5%] flex flex-col items-center text-center">
        <p className="fade-in font-sans text-[2.8cqw] tracking-[0.42em] text-[#bff5dc] uppercase" style={{ ["--delay" as string]: "0.8s" }}>
          Merry Christmas
        </p>
        <p
          className="fade-in mt-[0.5cqw] px-[2cqw] font-script leading-[1.2] text-[#eafff5]"
          style={{ fontSize: nameSize(config.recipientName, 14, 7), ["--delay" as string]: "1.3s", ["--dur" as string]: "2s", textShadow: "0 0 18px rgba(93,255,176,0.55)" }}
        >
          {config.recipientName}
        </p>
      </div>

      {config.subtitle && (
        <p
          className="fade-in absolute inset-x-[8%] bottom-[4.5%] text-center font-serif text-[4.4cqw] leading-snug text-[#183b55] italic"
          style={{ ["--delay" as string]: "2.4s" }}
        >
          {config.subtitle}
        </p>
      )}
    </div>
  );
}

export function AuroraBack({ config }: FaceProps) {
  return (
    <CardBack
      config={config}
      theme={{ paper: "linear-gradient(170deg, #f5fbf8 0%, #dfeef0 100%)", ink: "#12304a", accent: "#127a62", border: "#9ccfc0" }}
      motif={
        <svg viewBox="0 0 100 40" aria-hidden>
          <path d="M10 18 Q 30 4, 50 14 T 90 10" stroke="#3fd39b" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.8" />
          <path d="M10 26 Q 30 14, 50 22 T 90 18" stroke="#a46bff" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.6" />
          <path d="M40 38 L 50 30 L 60 38 Z" fill="#9e2a2b" />
        </svg>
      }
    />
  );
}
