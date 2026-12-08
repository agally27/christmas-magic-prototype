import { useId } from "react";
import { CardBack, seeded, type FaceProps } from "./shared";
import { SnowCanvas } from "./SnowCanvas";
import { Choreography, Eye, INK, Layer, PaintedFir, Paper, Shadow, StoryFrame, StoryTitle, inked } from "./storybook/kit";

/** Story timing in seconds after the card appears. */
const T = { flake: 2, land: 6, sneeze: 6.4, look: 7.4, crouch: 9.6, pounce: 10.4, burst: 11.3, tail: 12.2, head: 13.4, title: 15 };

const css = `
@keyframes fx-flake {
  0% { opacity: 0; transform: translate(0,0) rotate(0); }
  8% { opacity: 1; }
  30% { transform: translate(-40px,120px) rotate(60deg); }
  55% { transform: translate(10px,230px) rotate(120deg); }
  80% { transform: translate(-46px,330px) rotate(190deg); }
  98% { opacity: 1; transform: translate(-62px,382px) rotate(240deg) scale(.8); }
  100% { opacity: 0; transform: translate(-62px,384px) rotate(240deg) scale(.4); }
}
.fx-flake { transform-box: fill-box; transform-origin: 50% 50%; animation: fx-flake ${T.land - T.flake}s ease-in-out ${T.flake}s both; }
@keyframes fx-sleep-out { 0% { opacity: 1; transform: scale(1,1); } 40% { opacity: 1; transform: scale(1.08,.86); } 100% { opacity: 0; transform: scale(.96,1.08); } }
.fx-sleep { transform-box: fill-box; transform-origin: 50% 100%; animation: sb-breathe 3s ease-in-out 0s 2, fx-sleep-out .5s ease-in ${T.sneeze}s forwards; }
@keyframes fx-sit-in { 0% { opacity: 0; transform: scale(1.1,.82); } 50% { opacity: 1; transform: scale(.94,1.08); } 100% { opacity: 1; transform: scale(1,1); } }
@keyframes fx-crouch {
  0% { transform: scale(1,1) rotate(0); }
  20%, 70% { transform: scale(1.08,.84) rotate(0); }
  30% { transform: scale(1.08,.84) rotate(-3deg); } 40% { transform: scale(1.08,.84) rotate(3deg); }
  50% { transform: scale(1.08,.84) rotate(-3deg); } 60% { transform: scale(1.08,.84) rotate(3deg); }
  100% { transform: scale(.9,1.12) rotate(0); }
}
.fx-sit { transform-box: fill-box; transform-origin: 50% 100%; animation: fx-sit-in .7s ease-out ${T.sneeze + 0.25}s both, fx-crouch ${T.pounce - T.crouch}s ease-in-out ${T.crouch}s forwards; }
@keyframes fx-pounce {
  0% { opacity: 1; transform: translate(0,0) rotate(0); }
  45% { transform: translate(80px,-120px) rotate(-14deg); }
  80% { opacity: 1; transform: translate(146px,-20px) rotate(38deg); }
  100% { opacity: 0; transform: translate(158px,50px) rotate(64deg); }
}
.fx-pounce { transform-box: fill-box; transform-origin: 50% 70%; animation: fx-pounce ${T.burst - T.pounce}s cubic-bezier(.3,.2,.5,1) ${T.pounce}s both; }
@keyframes fx-head { 0%, 100% { transform: rotate(0); } 25% { transform: rotate(-16deg); } 55% { transform: rotate(10deg); } 80% { transform: rotate(-12deg); } }
.fx-head { transform-box: fill-box; transform-origin: 30% 80%; animation: fx-head ${T.crouch - T.look}s ease-in-out ${T.look}s both; }
@keyframes fx-sneeze { 0%, 100% { opacity: 0; transform: translate(0,0) scale(.3); } 20% { opacity: 1; } 100% { transform: translate(28px,-10px) scale(1.6); } }
.fx-sneeze { transform-box: fill-box; transform-origin: 50% 50%; animation: fx-sneeze .9s ease-out var(--delay) both; }
@keyframes fx-wag { from { transform: rotate(-10deg); } to { transform: rotate(12deg); } }
.fx-wag { transform-box: fill-box; transform-origin: 50% 100%; animation: fx-wag .45s ease-in-out infinite alternate; }
@keyframes fx-burst { 0% { opacity: 0; transform: translate(0,0) scale(.4); } 15% { opacity: 1; } 100% { opacity: 0; transform: translate(var(--dx), var(--dy)) scale(1.2); } }
.fx-burst { transform-box: fill-box; transform-origin: 50% 50%; animation: fx-burst 1.1s ease-out ${T.burst}s both; }
@keyframes fx-up { 0% { transform: translateY(130px); } 70% { transform: translateY(-6px); } 100% { transform: translateY(0); } }
.fx-tail-up { animation: fx-up .7s cubic-bezier(.3,.7,.4,1) ${T.tail}s both; }
.fx-head-up { animation: fx-up .9s cubic-bezier(.3,.7,.4,1) ${T.head}s both; }
@keyframes fx-earflick { 0%, 85%, 100% { transform: rotate(0); } 90% { transform: rotate(14deg); } 95% { transform: rotate(-6deg); } }
.fx-earflick { transform-box: fill-box; transform-origin: 50% 100%; animation: fx-earflick 3.6s ease-in-out ${T.head + 1}s infinite; }
@keyframes fx-cap { 0%, 80%, 100% { transform: rotate(0); } 88% { transform: rotate(-8deg); } }
.fx-cap { transform-box: fill-box; transform-origin: 50% 100%; animation: fx-cap 3.6s ease-in-out ${T.head + 1}s infinite; }
`;

const ORANGE = "url(#fx-orange)";

/** The fox's head, facing right, its neck at 0,0. */
function FoxHead({ awake = true }: { awake?: boolean }) {
  return (
    <g>
      <g className={awake ? "fx-earflick" : undefined}>
        <path d="M-22 -38 L -30 -82 L 2 -50 Z" fill={ORANGE} {...inked()} />
        <path d="M-22 -44 L -27 -72 L -6 -50 Z" fill="#fbe2c4" />
        <path d="M-30 -82 L -26 -66 L -18 -70 Z" fill="#3a2016" />
      </g>
      <path d="M6 -46 L 20 -88 L 30 -42 Z" fill={ORANGE} {...inked()} />
      <path d="M11 -48 L 20 -78 L 25 -46 Z" fill="#fbe2c4" />
      <path d="M20 -88 L 17 -72 L 25 -74 Z" fill="#3a2016" />
      {/* Head shape with white cheek ruffs and a long muzzle. */}
      <path d="M-30 -30 C -36 -52, -14 -62, 8 -58 C 30 -54, 42 -42, 62 -30 C 72 -24, 70 -16, 58 -14 C 40 -12, 26 -8, 12 -2 C -6 4, -26 -6, -30 -30 Z" fill={ORANGE} {...inked()} />
      <path d="M-26 -18 C -20 -2, 2 6, 18 -2 C 30 -8, 44 -12, 58 -14 C 48 -20, 34 -18, 22 -22 C 8 -24, -10 -20, -26 -18 Z" fill="#fff6ea" />
      <ellipse cx={66} cy={-26} rx={7} ry={5.6} fill="#20120c" />
      <circle cx={64} cy={-28} r={1.8} fill="#fff" opacity="0.85" />
      {awake ? (
        <>
          <Eye x={22} y={-38} r={8} look={[2, 0.5]} iris="#a35a14" delay={0.8} />
          <path d="M12 -52 q 9 -6, 19 -1" stroke={INK} strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d="M44 -14 q 6 5, 12 0" stroke={INK} strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <path d="M14 -38 q 8 6, 16 0" stroke={INK} strokeWidth="2.2" fill="none" strokeLinecap="round" />
      )}
      <ellipse cx={34} cy={-22} rx={7} ry={4} fill="#ff8a7a" opacity="0.45" />
    </g>
  );
}

/** A big bushy tail with a white tip, rooted at 0,0 and sweeping left. */
function Tail() {
  return (
    <g>
      <path d="M0 0 C -30 6, -62 -6, -70 -40 C -76 -66, -62 -90, -44 -96 C -50 -76, -46 -52, -30 -36 C -20 -26, -8 -20, 4 -16 Z" fill={ORANGE} {...inked()} />
      <path d="M-44 -96 C -60 -88, -72 -70, -70 -52 C -64 -64, -56 -72, -46 -76 C -50 -84, -48 -92, -44 -96 Z" fill="#fff6ea" {...inked(1.6)} />
    </g>
  );
}

function SittingFox() {
  return (
    <g>
      <Shadow x={-4} y={2} rx={62} />
      <g transform="translate(-26 -14)">
        <Tail />
      </g>
      {/* Body and chest. */}
      <path d="M-34 -2 C -44 -40, -30 -84, 0 -90 C 26 -94, 40 -64, 36 -30 C 34 -14, 30 -4, 26 0 Z" fill={ORANGE} {...inked()} />
      <path d="M2 -86 C 22 -80, 30 -56, 24 -30 C 18 -40, 8 -52, -2 -60 Z" fill="#fff6ea" />
      {/* Dark socks. */}
      <path d="M2 0 L 4 -34 L 16 -34 L 16 0 Z M18 0 L 20 -32 L 31 -30 L 30 0 Z" fill="#3a2016" {...inked(1.6)} />
      <ellipse cx={10} cy={-1} rx={9} ry={4.4} fill="#2a160e" />
      <ellipse cx={26} cy={-1} rx={8} ry={4.2} fill="#2a160e" />
      <path d="M-34 -4 C -36 -16, -28 -26, -18 -24 C -10 -22, -8 -10, -12 -2 Z" fill={ORANGE} {...inked(1.8)} />
      <g transform="translate(10 -84)">
        <g className="fx-head">
          <FoxHead />
          {[0, 1, 2].map((i) => (
            <circle key={i} cx={74 + i * 6} cy={-28 - i * 2} r={3 + i * 1.6} fill="#fff" className="fx-sneeze" style={{ ["--delay" as string]: `${T.sneeze + i * 0.06}s` }} />
          ))}
        </g>
      </g>
    </g>
  );
}

function SleepingFox() {
  return (
    <g>
      <Shadow x={0} y={2} rx={70} />
      <path d="M-62 -6 C -70 -42, -30 -66, 10 -62 C 48 -58, 66 -36, 60 -8 C 58 0, 40 2, 0 2 C -36 2, -58 2, -62 -6 Z" fill={ORANGE} {...inked()} />
      <path d="M-30 -40 q 14 -10, 30 -8 M -40 -26 q 16 -8, 30 -4" stroke="#a6461b" strokeWidth="1.6" fill="none" opacity="0.6" />
      {/* Head resting on the tail, eyes shut. */}
      <g transform="translate(10 -10) rotate(8) scale(0.92)">
        <FoxHead awake={false} />
      </g>
      {/* The tail wraps round the front like a scarf. */}
      <path d="M-62 -6 C -50 14, 10 14, 46 4 C 66 -2, 80 -10, 84 -20 C 70 -14, 56 -10, 40 -8 C 0 -2, -40 -4, -62 -6 Z" fill={ORANGE} {...inked()} />
      <path d="M84 -20 C 80 -8, 66 0, 50 3 C 58 -4, 62 -10, 64 -14 C 72 -15, 78 -17, 84 -20 Z" fill="#fff6ea" {...inked(1.5)} />
      <text x="70" y="-74" fill="#e8eeff" fontFamily="var(--font-serif)" fontStyle="italic" fontSize="20" className="sb-twinkle" style={{ ["--dur" as string]: "2.4s" }}>
        z
      </text>
    </g>
  );
}

function Snowflake({ r }: { r: number }) {
  const arm = `M0 0 L 0 ${-r} M0 ${-r * 0.55} l ${r * 0.28} ${-r * 0.22} M0 ${-r * 0.55} l ${-r * 0.28} ${-r * 0.22} M0 ${-r * 0.3} l ${r * 0.2} ${-r * 0.16} M0 ${-r * 0.3} l ${-r * 0.2} ${-r * 0.16}`;
  return (
    <g stroke="#fff" strokeWidth={r * 0.12} strokeLinecap="round" fill="none">
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <path key={a} d={arm} transform={`rotate(${a})`} />
      ))}
    </g>
  );
}

function FoxPaints() {
  return (
    <defs>
      <linearGradient id="fx-orange" x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#f08a45" />
        <stop offset="1" stopColor="#bf5220" />
      </linearGradient>
    </defs>
  );
}

/**
 * Little Fox's First Snow: under the birches at twilight a fox cub is fast
 * asleep. The first snowflake of winter drifts down and lands on its nose;
 * it sneezes awake, gazes up at the falling snow, wiggles, and pounces into
 * a snowdrift, then pops up with a cap of snow on its head.
 */
export function FoxFront({ config }: FaceProps) {
  const uid = useId().replace(/:/g, "");
  const rng = seeded(808);
  const birches = [
    { x: 30, w: 26, lean: -3 },
    { x: 92, w: 16, lean: 2 },
    { x: 438, w: 22, lean: 3 },
    { x: 482, w: 30, lean: -2 },
  ].map((b) => ({ ...b, marks: Array.from({ length: 9 }, () => ({ y: 150 + rng() * 420, w: 0.4 + rng() * 0.5, side: rng() > 0.5 })) }));
  const pines = Array.from({ length: 10 }, (_, i) => ({ x: 20 + i * 52 + (i % 2) * 12, h: 110 + ((i * 41) % 70) }));

  return (
    <StoryFrame background="#2c3c6c">
      <Choreography css={css} />

      <Layer id={`fx-bg-${uid}`} brush>
        <defs>
          <linearGradient id="fx-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#14214a" />
            <stop offset="0.45" stopColor="#35548c" />
            <stop offset="0.68" stopColor="#8aa6cf" />
            <stop offset="0.76" stopColor="#d8c3cf" />
          </linearGradient>
          <linearGradient id="fx-snow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f6f7ff" />
            <stop offset="1" stopColor="#b6c2e4" />
          </linearGradient>
          <linearGradient id="fx-birch" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.6" stopColor="#e2e4ee" />
            <stop offset="1" stopColor="#9aa3c4" />
          </linearGradient>
          <radialGradient id="fx-moon">
            <stop offset="0.25" stopColor="#fff6dd" stopOpacity="0.55" />
            <stop offset="1" stopColor="#fff6dd" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect x="-20" y="-20" width="540" height="740" fill="url(#fx-sky)" />
        <circle cx="380" cy="250" r="80" fill="url(#fx-moon)" />
        <circle cx="380" cy="250" r="26" fill="#fff6e0" />
        <path d="M-20 486 C 80 456, 170 470, 260 460 C 350 450, 430 470, 520 456 L 520 560 L -20 560 Z" fill="#7d8fbe" />
        {pines.map((p, i) => (
          <PaintedFir key={i} x={p.x} base={504 - (i % 3) * 6} w={60} h={p.h} tiers={3} seed={90 + i} dark="#4c5f93" light="#6f83b5" snow="#dbe2f6" snowShade="#93a2cc" trunk="#4c5f93" />
        ))}
        <path d="M-20 520 C 100 498, 220 512, 320 506 C 410 500, 460 508, 520 502 L 520 720 L -20 720 Z" fill="url(#fx-snow)" />
        {/* Birch trunks framing the clearing. */}
        {birches.map((b, i) => (
          <g key={i}>
            <path d={`M${b.x - b.w / 2} 640 L ${b.x - b.w / 2 + b.lean} -20 L ${b.x + b.w / 2 + b.lean} -20 L ${b.x + b.w / 2} 640 Z`} fill="url(#fx-birch)" />
            {b.marks.map((m, j) => (
              <path
                key={j}
                d={`M${b.x + (m.side ? -b.w / 2 : b.w / 2 - b.w * m.w)} ${m.y} q ${b.w * m.w * 0.5} -3, ${b.w * m.w} 0`}
                stroke="#3a3440"
                strokeWidth="2.6"
                strokeLinecap="round"
                fill="none"
              />
            ))}
          </g>
        ))}
        <path d="M118 520 q -20 -70, -60 -110 M118 520 q 6 -60, 30 -96" stroke="#5a4a4a" strokeWidth="3" fill="none" opacity="0.7" />
        {/* A holly bush with red berries. */}
        <g transform="translate(60 618)">
          <path d="M-50 0 C -56 -40, -20 -58, 6 -48 C 30 -60, 62 -36, 54 0 Z" fill="#2c5446" />
          <path d="M-30 -30 C -20 -46, 0 -48, 10 -40 C 0 -36, -16 -32, -30 -30 Z" fill="#e9eef8" />
          {[[-18, -22], [-6, -30], [8, -20], [24, -28], [-28, -12], [36, -14]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="5" fill="#c62833" />
          ))}
        </g>
        <path d="M-20 600 C 110 580, 240 596, 330 590 C 410 586, 460 594, 520 588 L 520 720 L -20 720 Z" fill="url(#fx-snow)" />
        {/* The snowdrift behind the fox's landing spot. */}
        <path d="M318 606 C 332 560, 382 536, 422 546 C 462 554, 486 578, 494 606 Z" fill="#e8edfb" />
        <path d="M-10 664 C 90 648, 200 660, 300 654" stroke="#aab6dc" strokeWidth="9" fill="none" opacity="0.55" />
      </Layer>

      <svg viewBox="0 0 500 700" className="absolute inset-0 h-full w-full" aria-hidden>
        <FoxPaints />
        {/* The first snowflake. */}
        <g transform="translate(300 230)">
          <g className="fx-flake">
            <Snowflake r={15} />
          </g>
        </g>

        {/* Asleep, then sitting up, then the pounce. */}
        <g transform="translate(186 632) scale(1.35)">
          <g className="fx-sleep">
            <SleepingFox />
          </g>
          <g className="fx-pounce">
            <g className="fx-sit">
              <SittingFox />
            </g>
          </g>
        </g>

        {/* Out of the drift: the tail wags first, then the head pops up wearing snow. */}
        <clipPath id={`fx-drift-clip-${uid}`}>
          <rect x="200" y="0" width="320" height="618" />
        </clipPath>
        <g clipPath={`url(#fx-drift-clip-${uid})`}>
        <g transform="translate(346 608) rotate(-6) scale(1.05)">
          <g className="fx-tail-up">
            <g className="fx-wag">
              <Tail />
            </g>
          </g>
        </g>
        <g transform="translate(380 596) scale(1.4)">
          <g className="fx-head-up">
            <FoxHead />
            <g className="fx-cap">
              <path d="M-24 -62 C -22 -84, 18 -88, 28 -68 C 34 -58, 18 -57, 4 -58 C -10 -55, -22 -54, -24 -62 Z" fill="#fbfcff" {...inked(1.4)} />
            </g>
          </g>
        </g>
        </g>
        {/* The front of the drift hides the fox as it dives in. */}
        <path d="M310 612 C 326 584, 362 570, 398 578 C 434 564, 476 576, 496 604 L 500 652 L 306 652 Z" fill="url(#fx-drift)" />
        <path d="M310 612 C 326 584, 362 570, 398 578 C 434 564, 476 576, 496 604" stroke={INK} strokeWidth="1.6" strokeLinecap="round" fill="none" opacity="0.5" />
        <defs>
          <linearGradient id="fx-drift" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="1" stopColor="#c9d3ef" />
          </linearGradient>
        </defs>
        {[[-40, -50], [-10, -70], [30, -64], [56, -40], [-60, -20], [70, -14]].map(([dx, dy], i) => (
          <circle key={i} cx={400} cy={584} r={6 + (i % 3) * 3} fill="#fff" className="fx-burst" style={{ ["--dx" as string]: `${dx}px`, ["--dy" as string]: `${dy}px` }} />
        ))}
      </svg>

      <SnowCanvas className="absolute inset-0" density={0.5} />
      <Paper tint="rgba(10,16,40,0.38)" />
      <StoryTitle name={config.recipientName} at={T.title} top="5.5%" kickerColor="#ffe9c4" glow="rgba(8,14,40,0.6)" />
    </StoryFrame>
  );
}

export function FoxBack({ config }: FaceProps) {
  return (
    <CardBack
      config={config}
      theme={{ paper: "linear-gradient(170deg, #fbf6ef 0%, #ece8f1 100%)", ink: "#26203a", accent: "#c0541f", border: "#c9c2d8" }}
      motif={
        <svg viewBox="-90 -100 180 110" aria-hidden>
          <FoxPaints />
          <g transform="scale(0.95)">
            <SleepingFox />
          </g>
        </svg>
      }
    />
  );
}
