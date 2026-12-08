import { useId } from "react";
import { CardBack, seeded, type FaceProps } from "./shared";
import { SnowCanvas } from "./SnowCanvas";
import { Choreography, Eye, INK, Layer, PaintedFir, Paper, Shadow, StoryFrame, StoryTitle, inked } from "./storybook/kit";

/** Story timing in seconds after the card appears. */
const T = { papa: 2, papaLand: 4.4, mama: 4.8, mamaLand: 6.8, owlet: 7.2, owletLand: 9, book: 9.5, sing: 10.2, title: 14.6 };

const css = `
@keyframes ow-fly-l { 0% { transform: translate(-260px,-300px) rotate(-14deg); } 60% { transform: translate(-60px,-90px) rotate(-6deg); } 100% { transform: translate(0,0) rotate(0); } }
@keyframes ow-fly-r { 0% { transform: translate(260px,-320px) rotate(14deg); } 60% { transform: translate(60px,-80px) rotate(6deg); } 100% { transform: translate(0,0) rotate(0); } }
@keyframes ow-flutter {
  0% { transform: translate(380px,-420px) rotate(10deg); } 30% { transform: translate(150px,-120px) rotate(-6deg); }
  55% { transform: translate(60px,10px) rotate(8deg); } 80% { transform: translate(14px,-50px) rotate(-4deg); } 100% { transform: translate(0,0) rotate(0); }
}
.ow-papa-fly { animation: ow-fly-l ${T.papaLand - T.papa}s cubic-bezier(.2,.6,.4,1) ${T.papa}s both; }
.ow-mama-fly { animation: ow-fly-r ${T.mamaLand - T.mama}s cubic-bezier(.2,.6,.4,1) ${T.mama}s both; }
.ow-owlet-fly { animation: ow-flutter ${T.owletLand - T.owlet}s ease-in-out ${T.owlet}s both; }
@keyframes ow-flap { 0%, 100% { transform: rotate(0); } 50% { transform: rotate(var(--up)); } }
.ow-wing { transform-box: fill-box; transform-origin: 50% 8%; animation: ow-flap var(--rate) ease-in-out var(--delay) var(--count); }
@keyframes ow-wobble { 0%, 100% { transform: rotate(0); } 20% { transform: rotate(-14deg); } 45% { transform: rotate(10deg); } 70% { transform: rotate(-5deg); } }
.ow-wobble { transform-box: fill-box; transform-origin: 50% 100%; animation: ow-wobble 1s ease-in-out ${T.owletLand}s both; }
@keyframes ow-dip { 0%, 100% { transform: translateY(0) rotate(0); } 30% { transform: translateY(9px) rotate(.6deg); } 60% { transform: translateY(-3px); } }
.ow-branch { transform-box: fill-box; transform-origin: 0% 50%; animation: ow-dip .8s ease-out ${T.papaLand}s, ow-dip .8s ease-out ${T.mamaLand}s, ow-dip .7s ease-out ${T.owletLand}s; }
@keyframes ow-fall { 0% { opacity: 0; transform: translateY(0); } 10% { opacity: 1; } 100% { opacity: 0; transform: translateY(120px); } }
.ow-fall { animation: ow-fall 1.4s ease-in var(--delay) both; }
@keyframes ow-book { 0% { opacity: 0; transform: scale(.2,.2); } 60% { opacity: 1; transform: scale(1.15,1.15); } 100% { opacity: 1; transform: scale(1,1); } }
.ow-book { transform-box: fill-box; transform-origin: 50% 100%; animation: ow-book .6s ease-out ${T.book}s both; }
@keyframes ow-sway { from { transform: rotate(-5deg); } to { transform: rotate(5deg); } }
.ow-sway { transform-box: fill-box; transform-origin: 50% 100%; animation: ow-sway 1.6s ease-in-out ${T.sing}s infinite alternate; }
@keyframes ow-sing { 0%, 100% { transform: scaleY(.15); } 40%, 60% { transform: scaleY(1); } }
.ow-sing { transform-box: fill-box; transform-origin: 50% 0%; animation: ow-sing .8s ease-in-out var(--delay) infinite; transform: scaleY(.15); }
@keyframes ow-note { 0% { opacity: 0; transform: translate(0,0) rotate(0) scale(.6); } 15% { opacity: 1; } 100% { opacity: 0; transform: translate(var(--dx), -150px) rotate(var(--rot)) scale(1.1); } }
.ow-note { transform-box: fill-box; transform-origin: 50% 50%; animation: ow-note 3.2s ease-out var(--delay) infinite; opacity: 0; }
`;

interface OwlLook {
  body: [string, string];
  belly: string;
  face: string;
  iris: string;
}

const PAPA: OwlLook = { body: ["#9a7350", "#5e4128"], belly: "#e8d2b0", face: "#f3e3c8", iris: "#e8a23a" };
const MAMA: OwlLook = { body: ["#b8a38a", "#7a6650"], belly: "#f3e6d2", face: "#fbf1e0", iris: "#d98a2a" };
const OWLET: OwlLook = { body: ["#e6d6bc", "#b49a7a"], belly: "#fbf4e6", face: "#fffaf0", iris: "#e0a030" };

/**
 * An owl perched with feet at 0,0. Wings flap while `flight` is set (the
 * number of flaps and when they start); the beak opens to sing from `sing`.
 */
function Owl({ id, look, flight, sing, accessory }: { id: string; look: OwlLook; flight?: { from: number; flaps: number; rate: number }; sing: number; accessory?: "scarf" | "holly" | "book" }) {
  const g = `ow-${id}`;
  const wing = (side: 1 | -1) => (
    <g
      className={flight ? "ow-wing" : undefined}
      style={flight ? { ["--up" as string]: `${side * -78}deg`, ["--rate" as string]: `${flight.rate}s`, ["--delay" as string]: `${flight.from}s`, ["--count" as string]: String(flight.flaps) } : undefined}
    >
      <path d={`M${side * 30} -72 C ${side * 52} -58, ${side * 50} -24, ${side * 32} -8 C ${side * 24} -30, ${side * 24} -54, ${side * 30} -72 Z`} fill={`url(#${g}-wing)`} {...inked(1.8)} />
      <path d={`M${side * 36} -52 q ${side * 6} 10, ${side * 2} 22 M${side * 42} -46 q ${side * 4} 10, 0 20`} stroke={look.body[1]} strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.8" />
    </g>
  );
  return (
    <g>
      <defs>
        <linearGradient id={`${g}-body`} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0" stopColor={look.body[0]} />
          <stop offset="1" stopColor={look.body[1]} />
        </linearGradient>
        <linearGradient id={`${g}-wing`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={look.body[1]} />
          <stop offset="1" stopColor={look.body[0]} />
        </linearGradient>
      </defs>
      {/* Feet gripping the branch. */}
      <path d="M-16 -4 l -5 7 M-12 -4 l 0 8 M-8 -4 l 5 7 M8 -4 l -5 7 M12 -4 l 0 8 M16 -4 l 5 7" stroke="#e39a3a" strokeWidth="3.6" strokeLinecap="round" />
      <path d="M-34 -10 C -44 -50, -32 -96, 0 -98 C 32 -96, 44 -50, 34 -10 C 26 2, -26 2, -34 -10 Z" fill={`url(#${g}-body)`} {...inked()} />
      <path d="M-22 -14 C -28 -40, -16 -60, 0 -60 C 16 -60, 28 -40, 22 -14 C 14 -6, -14 -6, -22 -14 Z" fill={look.belly} />
      <path d="M-12 -46 l 4 4 l 4 -4 M4 -46 l 4 4 l 4 -4 M-16 -32 l 4 4 l 4 -4 M0 -32 l 4 4 l 4 -4 M-8 -20 l 4 4 l 4 -4 M8 -20 l 4 4 l 4 -4" stroke={look.body[1]} strokeWidth="1.5" fill="none" strokeLinecap="round" opacity="0.7" />
      {wing(-1)}
      {wing(1)}
      {accessory === "scarf" && (
        <g>
          <path d="M-26 -62 C -10 -54, 10 -54, 26 -62 L 26 -52 C 10 -44, -10 -44, -26 -52 Z" fill="#c8323a" {...inked(1.6)} />
          <path d="M14 -52 L 22 -30 L 12 -30 L 6 -50 Z" fill="#c8323a" {...inked(1.4)} />
          <path d="M-20 -58 l 0 8 M-10 -55 l 0 8 M0 -54 l 0 8 M10 -55 l 0 8 M20 -58 l 0 8" stroke="#9d1f28" strokeWidth="1.2" />
        </g>
      )}
      {/* The head sways while they sing. */}
      <g className="ow-sway" style={{ animationDelay: `${sing}s` }}>
        <path d="M-30 -86 L -28 -112 L -14 -96 Z M30 -86 L 28 -112 L 14 -96 Z" fill={look.body[1]} {...inked(1.6)} />
        <circle cx={-15} cy={-80} r={18} fill={look.face} {...inked(1.6)} />
        <circle cx={15} cy={-80} r={18} fill={look.face} {...inked(1.6)} />
        <path d="M-33 -80 C -33 -90, -26 -98, -15 -98 L 15 -98 C 26 -98, 33 -90, 33 -80" fill="none" stroke={look.body[1]} strokeWidth="2" opacity="0.5" />
        <Eye x={-15} y={-80} r={11} look={[1.5, 0.5]} iris={look.iris} delay={id === "papa" ? 0.3 : id === "mama" ? 1.9 : 3.1} />
        <Eye x={15} y={-80} r={11} look={[-1.5, 0.5]} iris={look.iris} delay={id === "papa" ? 0.3 : id === "mama" ? 1.9 : 3.1} />
        <path d="M-26 -96 q 10 -6, 20 0 M6 -96 q 10 -6, 20 0" stroke={INK} strokeWidth="1.8" fill="none" strokeLinecap="round" />
        {/* Beak: the lower half opens to sing. */}
        <g className="ow-sing" style={{ ["--delay" as string]: `${sing}s` }}>
          <path d="M-6 -66 L 6 -66 L 0 -54 Z" fill="#7a2a2a" {...inked(1.2)} />
        </g>
        <path d="M-6 -70 L 6 -70 L 0 -60 Z" fill="#e8a23a" {...inked(1.4)} />
        <ellipse cx={-26} cy={-70} rx={5} ry={3} fill="#ff9a8a" opacity="0.45" />
        <ellipse cx={26} cy={-70} rx={5} ry={3} fill="#ff9a8a" opacity="0.45" />
        {accessory === "holly" && (
          <g transform="translate(18 -102) rotate(18)">
            <path d="M0 0 C -6 -10, -18 -10, -22 -2 C -16 -2, -10 2, 0 0 Z M0 0 C 6 -10, 18 -10, 22 -2 C 16 -2, 10 2, 0 0 Z" fill="#2f6b4a" {...inked(1.2)} />
            <circle cx={-3} cy={-3} r={4} fill="#d83b43" {...inked(1)} />
            <circle cx={4} cy={-4} r={4} fill="#d83b43" {...inked(1)} />
          </g>
        )}
      </g>
      {accessory === "book" && (
        <g className="ow-book">
          <path d="M0 -44 C -10 -50, -26 -48, -30 -42 L -30 -14 C -24 -20, -10 -20, 0 -14 C 10 -20, 24 -20, 30 -14 L 30 -42 C 26 -48, 10 -50, 0 -44 Z" fill="#fbf4e6" {...inked(1.5)} />
          <path d="M0 -44 L 0 -14" stroke={INK} strokeWidth="1.2" />
          <path d="M-24 -38 q 9 -3, 18 0 M-24 -32 q 9 -3, 18 0 M6 -38 q 9 -3, 18 0 M6 -32 q 9 -3, 18 0" stroke="#7a6a5a" strokeWidth="1.2" fill="none" />
          <path d="M-30 -14 C -24 -18, -10 -18, 0 -12 C 10 -18, 24 -18, 30 -14 L 30 -10 C 24 -14, 10 -14, 0 -8 C -10 -14, -24 -14, -30 -10 Z" fill="#c8323a" {...inked(1.2)} />
        </g>
      )}
    </g>
  );
}

/** A quaver, drawn so it can float and turn. */
function Note({ x, y, c }: { x: number; y: number; c: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx={0} cy={0} rx={9} ry={6.6} transform="rotate(-20)" fill={c} />
      <path d="M8 -3 L 8 -38 C 15 -32, 24 -30, 24 -18" stroke={c} strokeWidth="3.6" fill="none" strokeLinecap="round" />
    </g>
  );
}

/**
 * The Owls' Carol: under a great winter moon, a family of owls flies in to a
 * snowy branch one by one (the branch dips as each lands, shaking off snow).
 * The owlet lands last with a wobble and opens a little songbook, and the
 * three sing a carol together, swaying, as notes float up into the night.
 */
export function OwlsFront({ config }: FaceProps) {
  const uid = useId().replace(/:/g, "");
  const rng = seeded(1225);
  const stars = Array.from({ length: 50 }, () => ({ x: rng() * 500, y: rng() * 420, r: 0.6 + rng() * 1.4, d: rng() * 3 }));
  const falls = [T.papaLand, T.mamaLand, T.owletLand].flatMap((t, k) =>
    Array.from({ length: 5 }, (_, i) => ({ x: [130, 368, 250][k] + (rng() - 0.5) * 80, y: 470 + rng() * 10, r: 2 + rng() * 3, delay: t + 0.1 + i * 0.05 })),
  );
  const notes = Array.from({ length: 9 }, (_, i) => ({
    x: [130, 368, 250][i % 3] + (rng() - 0.5) * 30,
    y: [300, 320, 360][i % 3],
    dx: (rng() - 0.5) * 80,
    rot: (rng() - 0.5) * 50,
    delay: T.sing + 0.3 + i * 0.55,
    c: ["#ffe6a8", "#fff6e0", "#ffd0d6"][i % 3],
  }));

  return (
    <StoryFrame background="#1a2350">
      <Choreography css={css} />

      <Layer id={`ow-bg-${uid}`} brush>
        <defs>
          <linearGradient id="ow-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0e1638" />
            <stop offset="0.55" stopColor="#253a78" />
            <stop offset="0.85" stopColor="#5a6fa8" />
          </linearGradient>
          <radialGradient id="ow-moon" cx="0.45" cy="0.42" r="0.6">
            <stop offset="0" stopColor="#fffbea" />
            <stop offset="0.8" stopColor="#f6e9c4" />
            <stop offset="1" stopColor="#e8d4a2" />
          </radialGradient>
          <radialGradient id="ow-halo">
            <stop offset="0.5" stopColor="#fff2cc" stopOpacity="0.3" />
            <stop offset="1" stopColor="#fff2cc" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="ow-snow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#e8ecfa" />
            <stop offset="1" stopColor="#9fb0d8" />
          </linearGradient>
        </defs>
        <rect x="-20" y="-20" width="540" height="740" fill="url(#ow-sky)" />
        {stars.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={0.5 + (i % 3) * 0.2} />
        ))}
        <circle cx="250" cy="330" r="200" fill="url(#ow-halo)" />
        <circle cx="250" cy="330" r="132" fill="url(#ow-moon)" />
        <circle cx="210" cy="300" r="20" fill="#d9c492" opacity="0.35" />
        <circle cx="292" cy="368" r="28" fill="#d9c492" opacity="0.3" />
        <circle cx="300" cy="280" r="12" fill="#d9c492" opacity="0.3" />
        <path d="M-20 600 C 90 570, 200 590, 300 580 C 400 570, 450 584, 520 576 L 520 720 L -20 720 Z" fill="url(#ow-snow)" />
        {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <PaintedFir key={i} x={-10 + i * 64} base={640 + (i % 2) * 14} w={80} h={120 + ((i * 29) % 60)} tiers={3} seed={120 + i} dark="#13224a" light="#2c4170" snow="#d4dcf2" snowShade="#7f92c0" trunk="#13224a" />
        ))}
        <path d="M-20 660 C 120 640, 260 656, 380 648 C 440 644, 480 650, 520 646 L 520 720 L -20 720 Z" fill="#dfe5f6" />
      </Layer>

      <svg viewBox="0 0 500 700" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <linearGradient id="ow-bark" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#6a4a34" />
            <stop offset="1" stopColor="#3a261a" />
          </linearGradient>
        </defs>
        {/* Snow knocked off the branch as each owl lands. */}
        {falls.map((f, i) => (
          <circle key={i} cx={f.x} cy={f.y} r={f.r} fill="#fff" className="ow-fall" style={{ ["--delay" as string]: `${f.delay}s` }} />
        ))}
        <g className="ow-branch">
          {/* The branch, with snow along the top and a sprig of holly. */}
          <path d="M-20 486 C 80 470, 180 478, 280 470 C 360 464, 440 452, 520 446 L 520 466 C 440 472, 360 484, 280 490 C 180 498, 80 494, -20 508 Z" fill="url(#ow-bark)" {...inked(2)} />
          <path d="M420 458 C 444 440, 470 430, 500 428" stroke="#4a3222" strokeWidth="8" strokeLinecap="round" fill="none" />
          <path d="M-20 486 C 80 468, 180 474, 280 466 C 360 460, 440 448, 520 442 L 520 448 C 440 450, 360 470, 280 474 C 180 482, 80 478, -20 494 Z" fill="#f7f8ff" {...inked(1.2)} />
          <g transform="translate(64 486)">
            <path d="M0 0 C -10 -16, -30 -16, -36 -4 C -26 -4, -16 2, 0 0 Z M0 0 C 4 -18, 22 -24, 32 -14 C 22 -10, 12 -4, 0 0 Z" fill="#2f6b4a" {...inked(1.2)} />
            <circle cx={-2} cy={-4} r={5} fill="#d83b43" {...inked(1)} />
            <circle cx={7} cy={-6} r={5} fill="#d83b43" {...inked(1)} />
          </g>

          {/* Papa, mama and the owlet. */}
          <g transform="translate(130 480) scale(1.5)">
            <g className="ow-papa-fly">
              <Shadow x={0} y={4} rx={30} opacity={0.2} />
              <Owl id="papa" look={PAPA} flight={{ from: T.papa, flaps: 8, rate: 0.3 }} sing={T.sing} accessory="scarf" />
            </g>
          </g>
          <g transform="translate(368 466) scale(1.36)">
            <g className="ow-mama-fly">
              <Owl id="mama" look={MAMA} flight={{ from: T.mama, flaps: 7, rate: 0.28 }} sing={T.sing + 0.2} accessory="holly" />
            </g>
          </g>
          <g transform="translate(250 474) scale(1.0)">
            <g className="ow-owlet-fly">
              <g className="ow-wobble">
                <Owl id="owlet" look={OWLET} flight={{ from: T.owlet, flaps: 12, rate: 0.15 }} sing={T.sing + 0.1} accessory="book" />
              </g>
            </g>
          </g>
        </g>

        {notes.map((n, i) => (
          <g key={i} className="ow-note" style={{ ["--delay" as string]: `${n.delay}s`, ["--dx" as string]: `${n.dx}px`, ["--rot" as string]: `${n.rot}deg` }}>
            <Note x={n.x} y={n.y} c={n.c} />
          </g>
        ))}
      </svg>

      <SnowCanvas className="absolute inset-0" density={0.25} />
      <Paper tint="rgba(6,10,30,0.45)" />
      <StoryTitle name={config.recipientName} at={T.title} top="5%" kicker="Merry Christmas" kickerColor="#ffe9b8" glow="rgba(6,10,30,0.7)" />
    </StoryFrame>
  );
}

export function OwlsBack({ config }: FaceProps) {
  return (
    <CardBack
      config={config}
      theme={{ paper: "linear-gradient(170deg, #f8f6f0 0%, #e6e8f2 100%)", ink: "#1c2448", accent: "#a8303a", border: "#c2c8dc" }}
      motif={
        <svg viewBox="-60 -118 120 124" aria-hidden>
          <Owl id="back" look={MAMA} sing={0} accessory="holly" />
        </svg>
      }
    />
  );
}
