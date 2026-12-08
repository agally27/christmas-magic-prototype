import { useId } from "react";
import { CardBack, seeded, type FaceProps } from "./shared";
import { Choreography, Eye, INK, Layer, Paper, Shadow, StoryFrame, StoryTitle, inked } from "./storybook/kit";

/** Story timing in seconds after the card appears. */
const T = { peek: 1.8, run: 3.6, arrive: 6.4, hang: 6.8, hung: 7.6, yawn: 8.6, sleep: 10, magic: 11.6, gift: 12.8, title: 14.4 };

const css = `
@keyframes ms-peek { 0% { transform: translateX(-34px); } 30%, 70% { transform: translateX(0); } 45% { transform: translateX(0) rotate(-6deg); } 60% { transform: translateX(0) rotate(5deg); } 100% { transform: translateX(0); } }
@keyframes ms-run { from { transform: translateX(0); } to { transform: translateX(104px); } }
.ms-travel { animation: ms-peek ${T.run - T.peek}s ease-out ${T.peek}s both, ms-run ${T.arrive - T.run}s cubic-bezier(.4,.05,.5,1) ${T.run}s forwards; }
@keyframes ms-scurry { from { transform: translateY(0); } to { transform: translateY(-3px); } }
.ms-scurry { animation: ms-scurry .14s ease-in-out ${T.run}s 20 alternate; }
@keyframes ms-feet { from { transform: rotate(-30deg); } to { transform: rotate(30deg); } }
.ms-foot-a, .ms-foot-b { transform-box: fill-box; transform-origin: 50% 0%; }
.ms-foot-a { animation: ms-feet .14s linear ${T.run}s 20 alternate; }
.ms-foot-b { animation: ms-feet .14s linear ${T.run}s 20 alternate-reverse; }
@keyframes ms-tail { from { transform: rotate(-8deg); } to { transform: rotate(8deg); } }
.ms-tail { transform-box: fill-box; transform-origin: 100% 0%; animation: ms-tail 1.4s ease-in-out infinite alternate; }
@keyframes ms-reach { 0% { transform: scale(1,1); } 40%, 70% { transform: scale(.94,1.14); } 100% { transform: scale(1,1); } }
.ms-reach { transform-box: fill-box; transform-origin: 50% 100%; animation: ms-reach ${T.hung - T.hang + 0.4}s ease-in-out ${T.hang}s both; }
@keyframes ms-carry-out { to { opacity: 0; } }
.ms-carried { animation: ms-carry-out .01s linear ${T.hung}s forwards; }
@keyframes ms-hung-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
.ms-hung { animation: ms-hung-in .3s ease-out ${T.hung}s both; }
@keyframes ms-yawn { 0%, 100% { transform: scaleY(0); } 20%, 75% { transform: scaleY(1); } }
.ms-yawn { transform-box: fill-box; transform-origin: 50% 0%; animation: ms-yawn 1.2s ease-in-out ${T.yawn}s both; }
@keyframes ms-stretch { 0%, 100% { transform: scale(1,1); } 30%, 70% { transform: scale(.95,1.1); } }
.ms-stretch { transform-box: fill-box; transform-origin: 50% 100%; animation: ms-stretch 1.2s ease-in-out ${T.yawn}s both; }
@keyframes ms-out { to { opacity: 0; transform: scale(1.1,.8); } }
.ms-awake { transform-box: fill-box; transform-origin: 50% 100%; animation: ms-out .4s ease-in ${T.sleep}s forwards; }
@keyframes ms-in { from { opacity: 0; transform: scale(.9,1.15); } to { opacity: 1; transform: scale(1,1); } }
.ms-asleep { transform-box: fill-box; transform-origin: 50% 100%; animation: ms-in .5s ease-out ${T.sleep + 0.2}s both, sb-breathe 3s ease-in-out ${T.sleep + 1}s infinite; }
@keyframes ms-z { 0% { opacity: 0; transform: translate(0,0) scale(.6); } 25% { opacity: 1; } 100% { opacity: 0; transform: translate(14px,-40px) scale(1.2); } }
.ms-z { transform-box: fill-box; transform-origin: 50% 50%; animation: ms-z 2.6s ease-out var(--delay) infinite; }
@keyframes ms-spark { 0% { opacity: 0; transform: translate(0,0) scale(.4); } 15% { opacity: 1; transform: scale(1.1); } 100% { opacity: 0; transform: translate(var(--dx), 150px) scale(.6); } }
.ms-spark { transform-box: fill-box; transform-origin: 50% 50%; animation: ms-spark 1.6s ease-in var(--delay) both; }
@keyframes ms-gift { 0% { opacity: 0; transform: translateY(10px) scale(.3); } 60% { opacity: 1; transform: translateY(-3px) scale(1.15); } 100% { opacity: 1; transform: translateY(0) scale(1); } }
.ms-gift { transform-box: fill-box; transform-origin: 50% 100%; animation: ms-gift .7s ease-out ${T.gift}s both; }
@keyframes ms-bulge { 0%, 100% { transform: scale(1); } 40% { transform: scale(1.18,1.08); } }
.ms-bulge { transform-box: fill-box; transform-origin: 50% 0%; animation: ms-bulge .7s ease-out ${T.gift}s both; }
@keyframes ms-flame { 0%, 100% { transform: scale(1,1) skewX(0); } 25% { transform: scale(1.04,.92) skewX(4deg); } 50% { transform: scale(.96,1.1) skewX(-3deg); } 75% { transform: scale(1.02,.95) skewX(2deg); } }
.ms-flame { transform-box: fill-box; transform-origin: 50% 100%; animation: ms-flame var(--dur) ease-in-out var(--delay) infinite; }
@keyframes ms-firelight { 0%, 100% { opacity: .85; } 30% { opacity: 1; } 55% { opacity: .75; } 80% { opacity: .95; } }
.ms-firelight { animation: ms-firelight 2.3s ease-in-out infinite; }
`;

/** A tiny striped sock, hung from its top at 0,0. */
function TinySock() {
  return (
    <g>
      <path d="M-6 0 L 6 0 L 6 16 C 6 22, 12 24, 14 28 C 16 33, 10 36, 4 34 C -2 32, -6 26, -6 18 Z" fill="#3f8a5c" {...inked(1.3)} />
      <path d="M-6 8 L 6 8 M-6 14 L 6 14" stroke="#f4ead2" strokeWidth="2" />
      <rect x={-7.5} y={-4} width={15} height={6} rx={2} fill="#f4ead2" {...inked(1.1)} />
    </g>
  );
}

/** A little present, bottom centre at 0,0. */
function TinyGift() {
  return (
    <g>
      <rect x={-8} y={-12} width={16} height={12} rx={1.5} fill="#d83b43" {...inked(1.1)} />
      <rect x={-2} y={-12} width={4} height={12} fill="#f4c64f" />
      <path d="M0 -12 C -6 -20, -12 -16, -6 -13 Z M0 -12 C 6 -20, 12 -16, 6 -13 Z" fill="#f4c64f" {...inked(1)} />
    </g>
  );
}

/** The mouse standing, facing right, feet at 0,0. */
function StandingMouse({ carrying = false }: { carrying?: boolean }) {
  return (
    <g>
      <Shadow x={0} y={2} rx={26} color="#2a1208" />
      <g className="ms-tail">
        <path d="M-16 -10 C -34 -8, -48 -16, -50 -30 C -52 -42, -44 -48, -38 -44" stroke="#c78b84" strokeWidth="3" fill="none" strokeLinecap="round" />
      </g>
      <g fill="#ef9f9a" {...inked(1.2)}>
        <g className="ms-foot-a"><ellipse cx={-8} cy={-2} rx={7} ry={3.4} /></g>
        <g className="ms-foot-b"><ellipse cx={8} cy={-2} rx={7} ry={3.4} /></g>
      </g>
      <g className="ms-scurry">
        <g className="ms-stretch">
          {/* Body. */}
          <path d="M-20 -6 C -26 -26, -16 -44, 2 -46 C 20 -48, 26 -28, 20 -8 C 16 -2, -14 -2, -20 -6 Z" fill="url(#ms-fur)" {...inked(1.7)} />
          <path d="M4 -40 C 16 -36, 18 -20, 14 -8 C 8 -14, 4 -26, 4 -40 Z" fill="#efe4da" />
          {/* Head with big round ears and a nightcap. */}
          <circle cx={-2} cy={-66} r={13} fill="url(#ms-fur)" {...inked(1.7)} />
          <circle cx={-2} cy={-66} r={7.5} fill="#f2a9a6" />
          <path d="M-8 -52 C -12 -64, 4 -72, 18 -66 C 30 -60, 38 -52, 40 -48 C 34 -44, 22 -40, 8 -40 C -2 -40, -8 -44, -8 -52 Z" fill="url(#ms-fur)" {...inked(1.7)} />
          <circle cx={40} cy={-48.5} r={3.6} fill="#e77a86" {...inked(1)} />
          <circle cx={22} cy={-72} r={11} fill="url(#ms-fur)" {...inked(1.7)} />
          <circle cx={22} cy={-72} r={6.4} fill="#f2a9a6" />
          <Eye x={18} y={-54} r={5} look={[1.4, 0.3]} delay={0.4} />
          <ellipse cx={26} cy={-45} rx={4.4} ry={2.6} fill="#ff8f8f" opacity="0.5" />
          <path d="M36 -46 l 14 -3 M36 -44 l 14 2 M35 -42 l 12 5" stroke={INK} strokeWidth="0.8" opacity="0.55" />
          <g className="ms-yawn">
            <ellipse cx={32} cy={-41} rx={4} ry={4.5} fill="#7a2a2a" {...inked(1)} />
          </g>
          {/* Red nightcap with a white bobble. */}
          <path d="M-6 -66 C -2 -84, 18 -90, 30 -82 C 22 -80, 14 -74, 10 -64 Z" fill="#c8323a" {...inked(1.5)} />
          <path d="M30 -82 C 38 -86, 44 -80, 44 -72" stroke="#c8323a" strokeWidth="6" strokeLinecap="round" fill="none" />
          <circle cx={44} cy={-70} r={4.6} fill="#fbf6ee" {...inked(1.2)} />
          <path d="M-8 -64 C 0 -70, 10 -68, 14 -62" stroke="#fbf6ee" strokeWidth="5" strokeLinecap="round" fill="none" />
          {/* Little pink hands. */}
          <ellipse cx={16} cy={-26} rx={4.6} ry={3.2} fill="#ef9f9a" {...inked(1.1)} />
          {carrying && (
            <g className="ms-carried" transform="translate(40 -46) rotate(70)">
              <TinySock />
            </g>
          )}
        </g>
      </g>
    </g>
  );
}

/** Curled up asleep, feet at 0,0. */
function SleepingMouse() {
  return (
    <g>
      <Shadow x={0} y={2} rx={30} color="#2a1208" />
      <path d="M-28 -4 C -34 -24, -10 -36, 8 -32 C 26 -28, 32 -12, 26 -2 C 10 2, -14 2, -28 -4 Z" fill="url(#ms-fur)" {...inked(1.7)} />
      <path d="M26 -4 C 16 6, -24 6, -34 -6 C -38 -14, -30 -16, -28 -10" stroke="#c78b84" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx={12} cy={-34} r={10} fill="url(#ms-fur)" {...inked(1.6)} />
      <circle cx={12} cy={-34} r={5.6} fill="#f2a9a6" />
      <path d="M10 -26 C 16 -32, 30 -28, 34 -18 C 30 -12, 18 -10, 10 -14 Z" fill="url(#ms-fur)" {...inked(1.6)} />
      <circle cx={34} cy={-18} r={3} fill="#e77a86" />
      <path d="M18 -22 q 4 3, 8 0" stroke={INK} strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <path d="M4 -30 C 6 -44, 22 -48, 30 -40 C 24 -38, 18 -34, 16 -28 Z" fill="#c8323a" {...inked(1.4)} />
      <circle cx={31} cy={-40} r={3.6} fill="#fbf6ee" {...inked(1)} />
    </g>
  );
}

function MousePaints() {
  return (
    <defs>
      <linearGradient id="ms-fur" x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#bdb2aa" />
        <stop offset="1" stopColor="#857a74" />
      </linearGradient>
    </defs>
  );
}

const FLAMES = [
  { x: 304, h: 58, w: 26, c: "#ff8a3a", dur: 0.9, delay: 0 },
  { x: 340, h: 82, w: 34, c: "#ffa53a", dur: 1.1, delay: -0.3 },
  { x: 376, h: 62, w: 28, c: "#ff8a3a", dur: 0.8, delay: -0.5 },
  { x: 322, h: 46, w: 20, c: "#ffd36a", dur: 0.7, delay: -0.2 },
  { x: 356, h: 54, w: 22, c: "#ffe58a", dur: 0.75, delay: -0.6 },
];

/**
 * The Mouse's Christmas Eve: by a crackling fire, a little mouse in a
 * nightcap peeks out of its hole and scurries across the floor with a tiny
 * sock, hangs it on a tack by the fireplace, yawns and curls up to sleep.
 * A shower of golden sparkles leaves a tiny present in the sock.
 */
export function MouseFront({ config }: FaceProps) {
  const uid = useId().replace(/:/g, "");
  const rng = seeded(1224);
  const sparks = Array.from({ length: 14 }, (_, i) => ({ x: 226 + rng() * 20, y: 360 + rng() * 30, dx: (rng() - 0.5) * 30, delay: T.magic + i * 0.07 }));
  const winSnow = Array.from({ length: 16 }, () => ({ x: 52 + rng() * 116, y: 214 + rng() * 150, r: 1 + rng() * 1.8 }));

  return (
    <StoryFrame background="#4a1c18">
      <Choreography css={css} />

      <Layer id={`ms-bg-${uid}`} brush>
        <g transform="translate(250 700) scale(1.2) translate(-250 -700)">
        <defs>
          <linearGradient id="ms-wall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3c1416" />
            <stop offset="0.6" stopColor="#6e2a26" />
            <stop offset="1" stopColor="#7c3a2a" />
          </linearGradient>
          <linearGradient id="ms-night" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1a2550" />
            <stop offset="1" stopColor="#4c6aa2" />
          </linearGradient>
          <linearGradient id="ms-floor" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#7a4a2c" />
            <stop offset="1" stopColor="#4a2814" />
          </linearGradient>
          <linearGradient id="ms-stone" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#c9b49a" />
            <stop offset="1" stopColor="#9c8670" />
          </linearGradient>
        </defs>
        <rect x="-20" y="-20" width="540" height="740" fill="url(#ms-wall)" />
        {/* Wallpaper stripes. */}
        {Array.from({ length: 14 }, (_, i) => (
          <rect key={i} x={i * 38} y="-20" width="12" height="640" fill="#8a3a32" opacity="0.25" />
        ))}
        {/* A window onto a snowy night. */}
        <rect x="40" y="200" width="140" height="180" rx="4" fill="#5a3422" />
        <rect x="50" y="210" width="120" height="160" fill="url(#ms-night)" />
        <path d="M50 340 C 80 326, 120 334, 170 322 L 170 370 L 50 370 Z" fill="#d8e2f6" />
        <path d="M60 340 l 14 -40 l 14 40 Z M120 334 l 18 -52 l 18 52 Z" fill="#2c4a6a" />
        {winSnow.map((f, i) => (
          <circle key={i} cx={f.x} cy={f.y} r={f.r} fill="#fff" opacity="0.85" />
        ))}
        <path d="M110 210 L 110 370 M50 290 L 170 290" stroke="#5a3422" strokeWidth="8" />
        <path d="M34 380 L 186 380 L 180 392 L 40 392 Z" fill="#6e4430" />
        <path d="M40 380 C 70 372, 120 376, 180 372 L 180 382 L 40 382 Z" fill="#f2f4fb" />
        {/* The fireplace. */}
        <path d="M216 338 L 468 338 L 468 604 L 418 604 L 418 440 C 418 408, 386 392, 340 392 C 294 392, 262 408, 262 440 L 262 604 L 216 604 Z" fill="url(#ms-stone)" />
        <path d="M262 604 L 262 440 C 262 408, 294 392, 340 392 C 386 392, 418 408, 418 440 L 418 604 Z" fill="#1c0c08" />
        <path d="M216 380 L 262 380 M216 430 L 262 430 M216 480 L 262 480 M216 530 L 262 530 M216 580 L 262 580 M418 380 L 468 380 M418 430 L 468 430 M418 480 L 468 480 M418 530 L 468 530 M418 580 L 468 580" stroke="#8a7460" strokeWidth="2" />
        <rect x="196" y="318" width="292" height="22" rx="3" fill="#6a3c24" />
        <rect x="190" y="312" width="304" height="10" rx="3" fill="#7e4a2c" />
        {/* Pine garland and big stockings on the mantel. */}
        <path d="M196 322 C 240 352, 300 352, 342 330 C 384 352, 444 352, 488 322" stroke="#2c5a3e" strokeWidth="14" fill="none" strokeLinecap="round" />
        {[[222, 334], [262, 344], [300, 344], [342, 332], [384, 344], [424, 344], [462, 334]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="5" fill={i % 2 ? "#f4c64f" : "#d83b43"} />
        ))}
        <g transform="translate(286 340)">
          <path d="M-14 0 L 14 0 L 14 52 C 14 66, 30 70, 34 82 C 38 96, 22 102, 8 98 C -6 94, -14 80, -14 64 Z" fill="#c8323a" />
          <rect x="-17" y="-4" width="34" height="14" rx="4" fill="#f4ead2" />
        </g>
        <g transform="translate(398 340)">
          <path d="M-14 0 L 14 0 L 14 52 C 14 66, 30 70, 34 82 C 38 96, 22 102, 8 98 C -6 94, -14 80, -14 64 Z" fill="#2f6b4a" />
          <rect x="-17" y="-4" width="34" height="14" rx="4" fill="#f4ead2" />
        </g>
        {/* Candles on the mantel. */}
        {[214, 470].map((x) => (
          <g key={x}>
            <rect x={x - 7} y={270} width="14" height="42" fill="#f6ead2" />
            <path d={`M${x} 256 C ${x + 6} 264, ${x + 4} 270, ${x} 270 C ${x - 4} 270, ${x - 6} 264, ${x} 256 Z`} fill="#ffd36a" />
          </g>
        ))}
        {/* A holly wreath on the wall. */}
        <g transform="translate(116 468)">
          <circle r="30" fill="none" stroke="#2c5a3e" strokeWidth="16" />
          <circle r="30" fill="none" stroke="#3f7a52" strokeWidth="6" strokeDasharray="10 8" />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <circle key={i} cx={Math.cos(i * 0.785) * 30} cy={Math.sin(i * 0.785) * 30} r="4" fill="#d83b43" />
          ))}
          <path d="M-12 26 L 0 34 L 12 26 L 8 48 L 0 40 L -8 48 Z" fill="#c8323a" />
        </g>
        {/* Floor, skirting board and the mouse hole. */}
        <rect x="-20" y="566" width="540" height="48" fill="#5a2a1e" />
        <rect x="-20" y="612" width="540" height="110" fill="url(#ms-floor)" />
        {[640, 668, 698].map((y) => (
          <path key={y} d={`M-20 ${y} L 520 ${y + 2}`} stroke="#3a1c0c" strokeWidth="2" opacity="0.6" />
        ))}
        <path d="M200 604 L 484 604 L 492 622 L 192 622 Z" fill="#8c7a66" />
        <path d="M44 614 L 44 594 C 44 578, 96 578, 96 594 L 96 614 Z" fill="#160806" />
        {/* A rug. */}
        <ellipse cx="140" cy="664" rx="130" ry="24" fill="#2f5a4a" opacity="0.8" />
        <ellipse cx="140" cy="664" rx="112" ry="17" fill="none" stroke="#f4c64f" strokeWidth="3" strokeDasharray="6 6" opacity="0.7" />
        </g>
      </Layer>

      <svg viewBox="0 0 500 700" className="absolute inset-0 h-full w-full" aria-hidden>
        <MousePaints />
        <defs>
          <radialGradient id="ms-glow">
            <stop offset="0" stopColor="#ffb54a" stopOpacity="0.55" />
            <stop offset="0.6" stopColor="#ff8a3a" stopOpacity="0.14" />
            <stop offset="1" stopColor="#ff8a3a" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="ms-spark">
            <stop offset="0" stopColor="#fff6c8" />
            <stop offset="0.4" stopColor="#ffd86a" stopOpacity="0.8" />
            <stop offset="1" stopColor="#ffd86a" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="ms-fire" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#ff5a2a" />
            <stop offset="1" stopColor="#ffd86a" />
          </linearGradient>
          <clipPath id={`ms-hole-${uid}`}>
            <rect x="44" y="0" width="460" height="700" />
          </clipPath>
        </defs>

        <g transform="translate(250 700) scale(1.2) translate(-250 -700)">
        {/* The fire and its light on the room. */}
        <g className="ms-firelight" style={{ mixBlendMode: "screen" }}>
          <ellipse cx="340" cy="560" rx="260" ry="200" fill="url(#ms-glow)" />
        </g>
        <ellipse cx="340" cy="540" rx="74" ry="76" fill="url(#ms-glow)" className="ms-firelight" />
        <g>
          <path d="M290 600 L 392 600 L 384 588 L 298 588 Z" fill="#3a1c0c" />
          <rect x="296" y="580" width="90" height="12" rx="6" fill="#5a3018" transform="rotate(-6 340 586)" />
          {FLAMES.map((f, i) => (
            <path
              key={i}
              className="ms-flame"
              style={{ ["--dur" as string]: `${f.dur}s`, ["--delay" as string]: `${f.delay}s` }}
              d={`M${f.x} 590 C ${f.x - f.w} ${590 - f.h * 0.35}, ${f.x - f.w * 0.3} ${590 - f.h * 0.7}, ${f.x} ${590 - f.h} C ${f.x + f.w * 0.3} ${590 - f.h * 0.7}, ${f.x + f.w} ${590 - f.h * 0.35}, ${f.x} 590 Z`}
              fill={i < 3 ? "url(#ms-fire)" : f.c}
              opacity={i < 3 ? 0.95 : 0.9}
            />
          ))}
        </g>

        {/* The tack, the hung sock and the gift that appears in it. */}
        <circle cx="236" cy="514" r="2.6" fill="#d9c08a" {...inked(1)} />
        <g transform="translate(236 520) scale(1.35)">
          <g className="ms-hung">
            <g className="ms-bulge">
              <TinySock />
            </g>
            <g className="ms-gift" transform="translate(1 2)">
              <TinyGift />
            </g>
          </g>
        </g>
        {sparks.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={4 + (i % 3)} fill="url(#ms-spark)" className="ms-spark" style={{ ["--dx" as string]: `${s.dx}px`, ["--delay" as string]: `${s.delay}s` }} />
        ))}

        {/* The mouse: out of its hole, across the floor, then asleep. */}
        <g clipPath={`url(#ms-hole-${uid})`}>
          <g transform="translate(72 614) scale(1.35)">
            <g className="ms-travel">
              <g className="ms-awake">
                <g className="ms-reach">
                  <StandingMouse carrying />
                </g>
              </g>
            </g>
          </g>
        </g>
        <g transform="translate(204 616) scale(1.35)">
          <g className="ms-asleep">
            <SleepingMouse />
          </g>
          {[0, 1, 2].map((i) => (
            <text
              key={i}
              x={30}
              y={-50}
              fill="#fff2d6"
              fontFamily="var(--font-serif)"
              fontStyle="italic"
              fontSize={12 + i * 3}
              className="ms-z"
              style={{ ["--delay" as string]: `${T.sleep + 1 + i * 0.85}s` }}
            >
              z
            </text>
          ))}
        </g>
        </g>
      </svg>

      <Paper tint="rgba(30,8,4,0.45)" />
      <StoryTitle name={config.recipientName} at={T.title} top="5%" kicker="Merry Christmas" kickerColor="#ffd98a" glow="rgba(30,8,4,0.6)" />
    </StoryFrame>
  );
}

export function MouseBack({ config }: FaceProps) {
  return (
    <CardBack
      config={config}
      theme={{ paper: "linear-gradient(170deg, #fdf6ea 0%, #f3e4cf 100%)", ink: "#3a1c12", accent: "#a8303a", border: "#dcc1a0" }}
      motif={
        <svg viewBox="-50 -60 100 66" aria-hidden>
          <MousePaints />
          <SleepingMouse />
        </svg>
      }
    />
  );
}
