import { useId, useMemo } from "react";
import { CardBack, nameSize, seeded, type FaceProps } from "./shared";
import { SnowCanvas } from "./SnowCanvas";

const BULB_COLORS = ["#ffd27a", "#ff6b5a", "#fff2cf", "#7fd6c2", "#ffb347"];

/** Point on a quadratic curve. */
function quad(a: number[], c: number[], b: number[], t: number) {
  const u = 1 - t;
  return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]];
}

/**
 * Starlit Pine: a snowy fir under a night sky. The string lights chase,
 * the star pulses, a shooting star crosses now and then, and it snows.
 */
export function PineFront({ config }: FaceProps) {
  const id = useId().replace(/:/g, "");
  const art = useMemo(() => {
    const rng = seeded(77);
    const stars = Array.from({ length: 70 }, () => ({
      x: rng() * 500,
      y: rng() * 420,
      r: 0.6 + Math.pow(rng(), 3) * 1.8,
      delay: rng() * 4,
      dur: 2 + rng() * 3,
    }));
    // Tiers, top to bottom: [top y, bottom y, half width].
    const tiers = [
      [222, 330, 62],
      [272, 410, 98],
      [330, 494, 134],
      [394, 580, 170],
    ];
    const tierPaths = tiers.map(([top, bottom, w]) => {
      const scallops = 4 + Math.round(w / 45);
      let d = `M250 ${top} C ${250 + w * 0.3} ${top + (bottom - top) * 0.35}, ${250 + w * 0.7} ${bottom - 30}, ${250 + w} ${bottom}`;
      let snow = `M${250 + w} ${bottom}`;
      for (let i = 1; i <= scallops; i++) {
        const x0 = 250 + w - ((i - 1) / scallops) * 2 * w;
        const x1 = 250 + w - (i / scallops) * 2 * w;
        const seg = `Q ${(x0 + x1) / 2} ${bottom - 16} ${x1} ${bottom}`;
        d += ` ${seg}`;
        snow += ` ${seg}`;
      }
      d += ` C ${250 - w * 0.7} ${bottom - 30}, ${250 - w * 0.3} ${top + (bottom - top) * 0.35}, 250 ${top} Z`;
      return { d, snow, top, bottom, w };
    });
    // Light strings swag across each tier.
    const bulbs: { x: number; y: number; color: string; delay: number }[] = [];
    let n = 0;
    tierPaths.forEach((t, i) => {
      const y = t.bottom - 26;
      const half = t.w * 0.86;
      const a = [250 - half, y - 34];
      const b = [250 + half, y - 8];
      const c = [250, y + 14];
      const count = 5 + i * 2;
      for (let k = 0; k <= count; k++) {
        const [x, yy] = quad(a, c, b, k / count);
        bulbs.push({ x, y: yy, color: BULB_COLORS[n % BULB_COLORS.length], delay: n * 0.14 });
        n++;
      }
    });
    const presents = [
      { x: 172, y: 596, w: 46, h: 36, fill: "#b3242f", ribbon: "#f3dca6" },
      { x: 286, y: 600, w: 38, h: 32, fill: "#e7c27a", ribbon: "#b3242f" },
      { x: 322, y: 610, w: 30, h: 22, fill: "#2f6a8a", ribbon: "#f3dca6" },
    ];
    return { stars, tierPaths, bulbs, presents };
  }, []);

  return (
    <div className="card-face" style={{ background: "linear-gradient(180deg, #081032 0%, #12245a 58%, #24407e 100%)" }}>
      <svg viewBox="0 0 500 700" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <radialGradient id={`halo-${id}`}>
            <stop offset="0" stopColor="#fff4cf" stopOpacity="0.9" />
            <stop offset="0.4" stopColor="#ffc865" stopOpacity="0.35" />
            <stop offset="1" stopColor="#ffc865" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`bulb-${id}`}>
            <stop offset="0" stopColor="#fff" stopOpacity="0.9" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`trail-${id}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity="1" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`tier-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1f6a49" />
            <stop offset="1" stopColor="#0f3b29" />
          </linearGradient>
        </defs>

        {art.stars.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" className="twinkle" style={{ ["--delay" as string]: `${s.delay}s`, ["--dur" as string]: `${s.dur}s` }} />
        ))}

        {/* Shooting star. */}
        <g className="shoot" style={{ ["--delay" as string]: "-4s" }}>
          <line x1="420" y1="70" x2="500" y2="30" stroke={`url(#trail-${id})`} strokeWidth="2" strokeLinecap="round" />
          <circle cx="420" cy="70" r="2.4" fill="#fff" />
        </g>

        {/* Hills of snow. */}
        <path d="M0 590 C 120 548, 220 572, 300 580 C 390 588, 450 556, 500 566 L500 700 L0 700 Z" fill="#c4d3ef" />
        <path d="M0 640 C 100 606, 210 622, 280 626 C 380 632, 440 612, 500 622 L500 700 L0 700 Z" fill="#eef3fc" />

        {/* Trunk and tree. */}
        <rect x="238" y="560" width="24" height="44" rx="3" fill="#4a2f22" />
        {art.tierPaths
          .slice()
          .reverse()
          .map((t, i) => (
            <g key={i} className="fade-in" style={{ ["--delay" as string]: `${0.3 + (3 - i) * 0.25}s` }}>
              <path d={t.d} fill={`url(#tier-${id})`} />
              <path d={t.snow} fill="none" stroke="#f4f8ff" strokeWidth="6" strokeLinecap="round" opacity="0.92" />
            </g>
          ))}

        {/* Light strings: wire, then twinkling bulbs. */}
        {art.bulbs.map((b, i) => (
          <g key={i} className="fade-in" style={{ ["--delay" as string]: `${1.6 + i * 0.03}s` }}>
            <circle cx={b.x} cy={b.y} r="11" fill={`url(#bulb-${id})`} opacity="0.35" className="twinkle" style={{ ["--delay" as string]: `${b.delay}s`, ["--dur" as string]: "2.6s" }} />
            <circle cx={b.x} cy={b.y} r="4.2" fill={b.color} className="twinkle" style={{ ["--delay" as string]: `${b.delay}s`, ["--dur" as string]: "2.6s" }} />
          </g>
        ))}

        {/* Presents under the tree. */}
        {art.presents.map((p, i) => (
          <g key={i} className="fade-in" style={{ ["--delay" as string]: `${1.2 + i * 0.2}s` }}>
            <rect x={p.x} y={p.y} width={p.w} height={p.h} rx="2" fill={p.fill} />
            <rect x={p.x + p.w / 2 - 3} y={p.y} width="6" height={p.h} fill={p.ribbon} />
            <rect x={p.x} y={p.y + p.h / 2 - 3} width={p.w} height="6" fill={p.ribbon} opacity="0.85" />
          </g>
        ))}

        {/* Star with a breathing halo. */}
        <circle cx="250" cy="210" r="46" fill={`url(#halo-${id})`} className="pulse" />
        <path
          d="M250 186 L256.5 202.5 L274 203 L260.5 214 L265.5 231 L250 221 L234.5 231 L239.5 214 L226 203 L243.5 202.5 Z"
          fill="#ffd77a"
          stroke="#fff3c4"
          strokeWidth="1"
        />
      </svg>

      <SnowCanvas className="absolute inset-0" density={0.6} />

      <div className="absolute inset-x-[8%] top-[6%] flex flex-col items-center text-center">
        <p className="fade-in font-sans text-[2.8cqw] tracking-[0.42em] text-gold-200 uppercase" style={{ ["--delay" as string]: "0.8s" }}>
          Merry Christmas
        </p>
        <p
          className="fade-in text-gilded mt-[0.5cqw] px-[2cqw] font-script leading-[1.2]"
          style={{ fontSize: nameSize(config.recipientName, 15, 7), ["--delay" as string]: "1.3s", ["--dur" as string]: "2s" }}
        >
          {config.recipientName}
        </p>
      </div>

      {config.subtitle && (
        <p
          className="fade-in absolute inset-x-[8%] bottom-[3.5%] text-center font-serif text-[4.4cqw] leading-snug text-[#1d2f5e] italic"
          style={{ ["--delay" as string]: "2.4s" }}
        >
          {config.subtitle}
        </p>
      )}
    </div>
  );
}

export function PineBack({ config }: FaceProps) {
  return (
    <CardBack
      config={config}
      theme={{ paper: "linear-gradient(170deg, #f7f9ff 0%, #e4ebfa 100%)", ink: "#1d2f5e", accent: "#2b4f9a", border: "#9fb4de" }}
      motif={
        <svg viewBox="0 0 100 40" aria-hidden>
          <path d="M50 4 L62 24 L56 24 L66 36 L34 36 L44 24 L38 24 Z" fill="#1f6a49" />
          <circle cx="50" cy="4" r="2.5" fill="#e7b64a" />
        </svg>
      }
    />
  );
}
