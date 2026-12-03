import { useId, useMemo } from "react";
import { CardBack, nameSize, seeded, type FaceProps } from "./shared";

const CX = 250;
const CY = 300;
const R = 148;

/**
 * Gilded Wreath: a wreath of gold leaves draws itself on deep green card,
 * berries glint, and gold dust drifts up past the name.
 */
export function WreathFront({ config }: FaceProps) {
  const id = useId().replace(/:/g, "");
  const art = useMemo(() => {
    const rng = seeded(1225);
    const leaves: { x: number; y: number; rot: number; len: number; w: number; delay: number }[] = [];
    const n = 64;
    for (let ring = 0; ring < 2; ring++) {
      for (let i = 0; i < n; i++) {
        const a = ((i + ring * 0.5) / n) * Math.PI * 2;
        const r = R + (ring === 0 ? -12 : 12) + (rng() - 0.5) * 10;
        const tangent = (a * 180) / Math.PI + 90;
        const splay = (ring === 0 ? -1 : 1) * (28 + rng() * 22);
        leaves.push({
          x: CX + Math.cos(a) * r,
          y: CY + Math.sin(a) * r,
          rot: tangent + splay,
          len: 30 + rng() * 16,
          w: 8 + rng() * 4,
          delay: 0.5 + (i / n) * 2.2 + ring * 0.15,
        });
      }
    }
    const berries: { x: number; y: number; r: number; delay: number }[] = [];
    for (let c = 0; c < 10; c++) {
      const a = (c / 10) * Math.PI * 2 + 0.3;
      if (Math.abs(a - Math.PI / 2) < 0.4) continue; // the bow sits here
      for (let k = 0; k < 3; k++) {
        const ba = a + (k - 1) * 0.05;
        const br = R + (k === 1 ? 8 : -4);
        berries.push({ x: CX + Math.cos(ba) * br, y: CY + Math.sin(ba) * br, r: 5 + rng() * 2, delay: 2.6 + c * 0.12 });
      }
    }
    const sparkles = Array.from({ length: 14 }, () => {
      const a = rng() * Math.PI * 2;
      const r = R + 30 + rng() * 40;
      return { x: CX + Math.cos(a) * r, y: CY + Math.sin(a) * r, s: 4 + rng() * 6, delay: rng() * 4, dur: 2 + rng() * 2.5 };
    });
    const dust = Array.from({ length: 26 }, () => ({
      left: 18 + rng() * 64,
      top: 30 + rng() * 60,
      size: 0.4 + rng() * 0.8,
      delay: rng() * 8,
      dur: 6 + rng() * 5,
      drift: (rng() - 0.5) * 6,
    }));
    return { leaves, berries, sparkles, dust };
  }, []);

  const gold = `url(#gold-${id})`;
  return (
    <div
      className="card-face"
      style={{ background: "radial-gradient(ellipse at 50% 40%, #1c4a37 0%, #10301f 55%, #0a2016 100%)" }}
    >
      <svg viewBox="0 0 500 700" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <linearGradient id={`gold-${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#b98a3a" />
            <stop offset="0.35" stopColor="#f6dfa3" />
            <stop offset="0.55" stopColor="#fff6dc" />
            <stop offset="0.75" stopColor="#e3b866" />
            <stop offset="1" stopColor="#a87a30" />
          </linearGradient>
          <radialGradient id={`berry-${id}`} cx="0.35" cy="0.35" r="0.7">
            <stop offset="0" stopColor="#f0606a" />
            <stop offset="0.5" stopColor="#b51f2d" />
            <stop offset="1" stopColor="#6a0d17" />
          </radialGradient>
        </defs>

        {/* Gilt double border. */}
        <rect x="18" y="18" width="464" height="664" rx="10" fill="none" stroke={gold} strokeWidth="2" pathLength={1} className="draw" style={{ ["--dur" as string]: "2.4s" }} />
        <rect x="28" y="28" width="444" height="644" rx="6" fill="none" stroke={gold} strokeWidth="0.8" opacity="0.6" pathLength={1} className="draw" style={{ ["--dur" as string]: "2.4s", ["--delay" as string]: "0.3s" }} />

        {/* Leaves. */}
        {art.leaves.map((l, i) => (
          <g key={i} transform={`translate(${l.x.toFixed(1)} ${l.y.toFixed(1)}) rotate(${l.rot.toFixed(1)})`}>
            <path
              d={`M0 0 Q ${l.len / 2} ${-l.w} ${l.len} 0 Q ${l.len / 2} ${l.w} 0 0 Z`}
              fill="#e7c27a"
              fillOpacity="0.1"
              stroke={gold}
              strokeWidth="1.5"
              strokeLinejoin="round"
              pathLength={1}
              className="draw"
              style={{ ["--delay" as string]: `${l.delay}s`, ["--dur" as string]: "1.2s" }}
            />
            <path d={`M2 0 L ${l.len * 0.82} 0`} stroke={gold} strokeWidth="0.8" pathLength={1} className="draw" style={{ ["--delay" as string]: `${l.delay + 0.5}s`, ["--dur" as string]: "0.9s" }} />
          </g>
        ))}

        {/* Berries. */}
        {art.berries.map((b, i) => (
          <g key={i} className="fade-in" style={{ ["--delay" as string]: `${b.delay}s` }}>
            <circle cx={b.x} cy={b.y} r={b.r} fill={`url(#berry-${id})`} stroke="#f3dca6" strokeWidth="0.6" />
            <circle
              cx={b.x - b.r * 0.35}
              cy={b.y - b.r * 0.35}
              r={b.r * 0.28}
              fill="#fff"
              className="twinkle"
              style={{ ["--delay" as string]: `${(i * 0.37) % 3}s`, ["--dur" as string]: "2.8s" }}
            />
          </g>
        ))}

        {/* Ribbon bow. */}
        <g stroke={gold} strokeWidth="2" fill="#e7c27a" fillOpacity="0.12" strokeLinejoin="round" strokeLinecap="round">
          {[
            "M250 452 C 214 420, 176 428, 186 456 C 194 478, 226 470, 250 452 Z",
            "M250 452 C 286 420, 324 428, 314 456 C 306 478, 274 470, 250 452 Z",
            "M244 456 C 232 490, 222 516, 206 540",
            "M256 456 C 268 490, 280 516, 296 538",
          ].map((d, i) => (
            <path key={i} d={d} pathLength={1} className="draw" style={{ ["--delay" as string]: `${2.4 + i * 0.25}s`, ["--dur" as string]: "1.4s" }} />
          ))}
          <circle cx="250" cy="453" r="8" className="fade-in" style={{ ["--delay" as string]: "3.2s" }} />
        </g>

        {/* Four-point sparkles. */}
        {art.sparkles.map((s, i) => (
          <path
            key={i}
            d={`M${s.x} ${s.y - s.s} Q ${s.x} ${s.y} ${s.x + s.s} ${s.y} Q ${s.x} ${s.y} ${s.x} ${s.y + s.s} Q ${s.x} ${s.y} ${s.x - s.s} ${s.y} Q ${s.x} ${s.y} ${s.x} ${s.y - s.s} Z`}
            fill="#fff3d0"
            className="twinkle"
            style={{ ["--delay" as string]: `${s.delay}s`, ["--dur" as string]: `${s.dur}s` }}
          />
        ))}

        {/* A little flourish beneath the subtitle. */}
        <path d="M190 640 C 220 626, 236 650, 250 636 C 264 650, 280 626, 310 640" fill="none" stroke={gold} strokeWidth="1.2" pathLength={1} className="draw" style={{ ["--delay" as string]: "3.4s" }} />
      </svg>

      {/* Rising gold dust. */}
      {art.dust.map((d, i) => (
        <span
          key={i}
          className="dust absolute rounded-full"
          style={{
            left: `${d.left}%`,
            top: `${d.top}%`,
            width: `${d.size}cqw`,
            height: `${d.size}cqw`,
            background: "radial-gradient(circle, #fff6dc 0%, #e7c27a 45%, transparent 70%)",
            ["--delay" as string]: `${d.delay}s`,
            ["--dur" as string]: `${d.dur}s`,
            ["--drift" as string]: `${d.drift}cqw`,
          }}
        />
      ))}

      {/* Name inside the wreath. */}
      <div className="absolute inset-x-[22%] flex flex-col items-center text-center" style={{ top: `${(CY / 700) * 100}%`, transform: "translateY(-50%)" }}>
        <p className="fade-in font-sans text-[2.6cqw] tracking-[0.42em] text-gold-200 uppercase" style={{ ["--delay" as string]: "1.6s" }}>
          Merry Christmas
        </p>
        <p
          className="fade-in text-gilded mt-[1cqw] px-[2cqw] font-script leading-[1.15]"
          style={{ fontSize: nameSize(config.recipientName, 12.5, 7), ["--delay" as string]: "2.2s", ["--dur" as string]: "2s" }}
        >
          {config.recipientName}
        </p>
      </div>

      {config.subtitle && (
        <p
          className="fade-in absolute inset-x-[10%] text-center font-serif text-[4.6cqw] leading-snug text-gold-100/90 italic"
          style={{ top: "82%", transform: "translateY(-50%)", ["--delay" as string]: "3s" }}
        >
          {config.subtitle}
        </p>
      )}
    </div>
  );
}

export function WreathBack({ config }: FaceProps) {
  return (
    <CardBack
      config={config}
      theme={{ paper: "linear-gradient(160deg, #fbf5e6 0%, #f1e6cc 100%)", ink: "#23402f", accent: "#9a6e24", border: "#c9a45a" }}
      motif={
        <svg viewBox="0 0 100 30" aria-hidden>
          <path d="M10 18 C 30 4, 40 28, 50 14 C 60 28, 70 4, 90 18" fill="none" stroke="#c9a45a" strokeWidth="1.2" />
          <circle cx="50" cy="14" r="3" fill="#b51f2d" />
        </svg>
      }
    />
  );
}
