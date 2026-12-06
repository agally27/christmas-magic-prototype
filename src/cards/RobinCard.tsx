import { useId, useMemo } from "react";
import { CardBack, nameSize, seeded, type FaceProps } from "./shared";
import { SnowCanvas } from "./SnowCanvas";

/** A holly sprig: two spiky leaves and a cluster of berries. */
function Holly({ x, y, rot, scale, id, delay }: { x: number; y: number; rot: number; scale: number; id: string; delay: number }) {
  const leaf = "M0 0 C 8 -6, 14 -4, 18 -10 C 20 -4, 26 -4, 30 -8 C 30 -2, 36 0, 40 -2 C 34 6, 30 10, 22 10 C 22 14, 16 16, 12 12 C 8 14, 2 10, 0 0 Z";
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${scale})`}>
      <g className="fade-in" style={{ ["--delay" as string]: `${delay}s` }}>
        <path d={leaf} fill={`url(#holly-${id})`} />
        <path d="M2 1 C 14 2, 26 2, 38 -1" stroke="#a8c79a" strokeWidth="0.9" fill="none" opacity="0.6" />
        <g transform="scale(-1 1)">
          <path d={leaf} fill={`url(#holly-${id})`} />
          <path d="M2 1 C 14 2, 26 2, 38 -1" stroke="#a8c79a" strokeWidth="0.9" fill="none" opacity="0.6" />
        </g>
      </g>
      {[
        [-4, -4],
        [5, -6],
        [0, 4],
      ].map(([bx, by], i) => (
        <g key={i} className="pop-in" style={{ ["--delay" as string]: `${delay + 0.5 + i * 0.12}s` }}>
          <circle cx={bx} cy={by} r="6" fill={`url(#berry-${id})`} />
          <circle cx={bx - 2} cy={by - 2} r="1.6" fill="#fff" opacity="0.8" />
        </g>
      ))}
    </g>
  );
}

/**
 * Robin & Holly: a plump robin on a snowy branch against a soft winter dusk.
 * It hops, tilts its head and blinks while holly berries pop in and snow falls.
 */
export function RobinFront({ config }: FaceProps) {
  const id = useId().replace(/:/g, "");
  const art = useMemo(() => {
    const rng = seeded(311);
    const flakes = Array.from({ length: 26 }, () => ({ x: rng() * 500, y: 340 + rng() * 120, r: 1 + rng() * 2.2 }));
    const twigs = Array.from({ length: 7 }, (_, i) => {
      const t = 0.08 + i * 0.13;
      const x = 20 + t * 470;
      const y = 470 - t * 70 + Math.sin(t * 6) * 6;
      const up = i % 2 === 0;
      return { x, y, dx: 24 + rng() * 26, dy: (up ? -1 : 1) * (14 + rng() * 16) };
    });
    return { flakes, twigs };
  }, []);

  return (
    <div className="card-face" style={{ background: "linear-gradient(180deg, #e9eef3 0%, #d4dfe8 45%, #f4d9c4 100%)" }}>
      <svg viewBox="0 0 500 700" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <radialGradient id={`breast-${id}`} cx="0.45" cy="0.4" r="0.7">
            <stop offset="0" stopColor="#ffb36b" />
            <stop offset="0.55" stopColor="#e5652d" />
            <stop offset="1" stopColor="#b8401c" />
          </radialGradient>
          <linearGradient id={`body-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8a6a4f" />
            <stop offset="1" stopColor="#5c4330" />
          </linearGradient>
          <linearGradient id={`holly-${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#2f7a4a" />
            <stop offset="1" stopColor="#164a2c" />
          </linearGradient>
          <radialGradient id={`berry-${id}`} cx="0.35" cy="0.35" r="0.7">
            <stop offset="0" stopColor="#ff6b6b" />
            <stop offset="0.55" stopColor="#c41e2a" />
            <stop offset="1" stopColor="#6e0b14" />
          </radialGradient>
          <radialGradient id={`sun-${id}`}>
            <stop offset="0" stopColor="#fff3dc" stopOpacity="0.95" />
            <stop offset="1" stopColor="#ffd8b0" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Low winter sun and distant hazy trees. */}
        <circle cx="360" cy="430" r="150" fill={`url(#sun-${id})`} className="pulse" style={{ ["--dur" as string]: "8s" }} />
        {Array.from({ length: 14 }, (_, i) => {
          const x = 10 + i * 37;
          const h = 60 + ((i * 37) % 50);
          return <path key={i} d={`M${x} 560 L${x + 14} ${560 - h} L${x + 28} 560 Z`} fill="#b9c7d3" opacity="0.55" />;
        })}
        <path d="M0 540 C 120 520, 260 548, 500 528 L500 700 L0 700 Z" fill="#f7f9fb" />

        {/* The branch, with snow along its top. */}
        <g className="fade-in" style={{ ["--delay" as string]: "0.2s" }}>
          <path d="M-10 480 C 120 460, 300 430, 520 392" stroke="#5a4232" strokeWidth="14" strokeLinecap="round" fill="none" />
          {art.twigs.map((t, i) => (
            <path key={i} d={`M${t.x} ${t.y} q ${t.dx * 0.5} ${t.dy * 0.2} ${t.dx} ${t.dy}`} stroke="#5a4232" strokeWidth="5" strokeLinecap="round" fill="none" />
          ))}
          <path d="M-10 471 C 120 451, 300 421, 520 383" stroke="#fbfdff" strokeWidth="9" strokeLinecap="round" fill="none" />
          {art.flakes.map((f, i) => (
            <circle key={i} cx={f.x} cy={f.y} r={f.r} fill="#fff" opacity="0.7" />
          ))}
        </g>

        <Holly x={70} y={468} rot={-12} scale={1.25} id={id} delay={1.0} />
        <Holly x={420} y={400} rot={18} scale={1.05} id={id} delay={1.3} />

        {/* The robin. Hops as a whole; the head tilts on its own. */}
        <g transform="translate(250 345)">
          <g className="hop" style={{ ["--dur" as string]: "7s", ["--delay" as string]: "2s" }}>
            <g className="fade-in" style={{ ["--delay" as string]: "0.6s" }}>
              {/* Legs */}
              <path d="M-8 92 L-12 112 M2 94 L4 112" stroke="#6d4a36" strokeWidth="3" strokeLinecap="round" />
              {/* Tail */}
              <path d="M-58 50 L-112 30 L-104 46 L-116 52 L-62 72 Z" fill="#5c4330" />
              {/* Body */}
              <ellipse cx="-6" cy="50" rx="66" ry="56" fill={`url(#body-${id})`} />
              <ellipse cx="18" cy="56" rx="44" ry="42" fill={`url(#breast-${id})`} />
              <path d="M-10 92 C 10 104, 40 96, 52 76 C 44 98, 20 108, -8 102 Z" fill="#f3e6d6" opacity="0.9" />
              {/* Wing */}
              <path d="M-50 30 C -30 18, 0 28, 8 56 C -6 78, -46 76, -62 56 Z" fill="#6f5440" />
              <path d="M-48 46 C -30 46, -14 54, -4 64 M-50 56 C -34 58, -20 64, -12 70" stroke="#4a3526" strokeWidth="1.5" fill="none" opacity="0.7" />
              {/* Head */}
              <g className="tilt-head" style={{ transformOrigin: "20px 24px", ["--delay" as string]: "3s" }}>
                <circle cx="22" cy="-2" r="36" fill={`url(#body-${id})`} />
                <path d="M48 -10 C 58 6, 54 26, 36 34 C 20 30, 6 18, 10 4 C 24 10, 40 4, 48 -10 Z" fill={`url(#breast-${id})`} />
                <path d="M54 -6 L74 -2 L54 4 Z" fill="#3b2a1f" />
                <g className="blink" style={{ ["--delay" as string]: "1s" }}>
                  <circle cx="38" cy="-10" r="5.5" fill="#1c130d" />
                  <circle cx="40" cy="-12" r="1.6" fill="#fff" />
                </g>
              </g>
            </g>
          </g>
        </g>
      </svg>

      <SnowCanvas className="absolute inset-0" density={0.55} />

      <div className="absolute inset-x-[8%] top-[7%] flex flex-col items-center text-center">
        <p className="fade-in font-sans text-[2.8cqw] tracking-[0.42em] text-[#8e1f2b] uppercase" style={{ ["--delay" as string]: "0.8s" }}>
          Season&rsquo;s Greetings
        </p>
        <p
          className="fade-in mt-[1cqw] px-[2cqw] font-script leading-[1.2] text-[#6e1620]"
          style={{ fontSize: nameSize(config.recipientName, 15, 7), ["--delay" as string]: "1.3s", ["--dur" as string]: "2s" }}
        >
          {config.recipientName}
        </p>
      </div>

      {config.subtitle && (
        <p
          className="fade-in absolute inset-x-[8%] bottom-[5%] text-center font-serif text-[4.4cqw] leading-snug text-[#4a3526] italic"
          style={{ ["--delay" as string]: "2.4s" }}
        >
          {config.subtitle}
        </p>
      )}
    </div>
  );
}

export function RobinBack({ config }: FaceProps) {
  return (
    <CardBack
      config={config}
      theme={{ paper: "linear-gradient(170deg, #fbf8f2 0%, #f1e9dc 100%)", ink: "#3f2c20", accent: "#8e1f2b", border: "#d9c3a8" }}
      motif={
        <svg viewBox="0 0 100 40" aria-hidden>
          <path d="M30 20 C 38 14, 44 16, 48 12 C 48 18, 54 18, 56 16 C 54 24, 46 26, 40 24 C 36 28, 30 26, 30 20 Z" fill="#1f6a3c" />
          <path d="M70 20 C 62 14, 56 16, 52 12 C 52 18, 46 18, 44 16 C 46 24, 54 26, 60 24 C 64 28, 70 26, 70 20 Z" fill="#1f6a3c" />
          <circle cx="46" cy="22" r="3.2" fill="#c41e2a" />
          <circle cx="53" cy="21" r="3.2" fill="#c41e2a" />
          <circle cx="50" cy="26" r="3.2" fill="#c41e2a" />
        </svg>
      }
    />
  );
}
