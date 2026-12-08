import { useId } from "react";
import { CardBack, seeded, type FaceProps } from "./shared";
import { SnowCanvas } from "./SnowCanvas";
import { Choreography, Eye, INK, Layer, PaintedFir, Paper, Shadow, StoryFrame, StoryTitle, inked } from "./storybook/kit";

/** Points round an arc with alternating radii: a row of spines. */
function spines(cx: number, cy: number, r: number, depth: number, from: number, to: number, n: number, seed: number) {
  const rng = seeded(seed);
  const pts: string[] = [];
  for (let i = 0; i <= n * 2; i++) {
    const a = from + ((to - from) * i) / (n * 2);
    const rr = i % 2 ? r + depth * (0.75 + rng() * 0.5) : r;
    pts.push(`${(cx + Math.cos(a) * rr).toFixed(1)} ${(cy - Math.sin(a) * rr).toFixed(1)}`);
  }
  return pts.join(" L ");
}

const TREE = { x: 318, base: 600, w: 214, h: 272 };
const BULBS: [number, number, string][] = [
  [310, 392, "#ffd36b"], [338, 406, "#ff7a6b"], [294, 440, "#8fd3ff"], [334, 452, "#ffd36b"],
  [362, 470, "#ff9ad0"], [282, 494, "#ff7a6b"], [318, 500, "#a6ff9c"], [354, 518, "#ffd36b"],
  [384, 534, "#8fd3ff"], [266, 548, "#ffd36b"], [302, 556, "#ff9ad0"], [342, 564, "#ff7a6b"], [380, 574, "#a6ff9c"],
];

/** Story timing in seconds after the card appears. */
const T = { walk: 2, stop: 8, rabbitUp: 8.8, hops: 10.6, heart: 12.6, lights: 13.4, star: 16, title: 16.6 };

const css = `
@keyframes hg-walk { from { transform: translateX(-200px); } to { transform: translateX(0); } }
.hg-walk { animation: hg-walk ${T.stop - T.walk}s cubic-bezier(.3,.1,.4,1) ${T.walk}s both; }
@keyframes hg-bob { from { transform: translateY(0) rotate(-1.6deg); } to { transform: translateY(-4px) rotate(1.6deg); } }
.hg-bob { transform-box: fill-box; transform-origin: 50% 100%; animation: hg-bob .3s ease-in-out ${T.walk}s 20 alternate; }
@keyframes hg-step { from { transform: translateX(-4px) rotate(-18deg); } to { transform: translateX(4px) rotate(18deg); } }
.hg-step-a, .hg-step-b { transform-box: fill-box; transform-origin: 50% 0%; }
.hg-step-a { animation: hg-step .3s ease-in-out ${T.walk}s 20 alternate; }
.hg-step-b { animation: hg-step .3s ease-in-out ${T.walk}s 20 alternate-reverse; }
@keyframes hg-scarf { from { transform: rotate(-7deg); } to { transform: rotate(9deg); } }
.hg-scarf { transform-box: fill-box; transform-origin: 100% 0%; animation: hg-scarf .6s ease-in-out ${T.walk}s 10 alternate, hg-scarf 3.4s ease-in-out ${T.stop + 1}s infinite alternate; }
@keyframes hg-puff { 0% { opacity: 0; transform: translate(0,0) scale(.3); } 25% { opacity: .95; } 100% { opacity: 0; transform: translate(22px,-26px) scale(1.5); } }
.hg-puff { transform-box: fill-box; transform-origin: 50% 50%; animation: hg-puff 1.6s ease-out var(--delay) both; }
@keyframes hg-look { 0%, 100% { transform: rotate(0); } 40%, 70% { transform: rotate(-6deg); } }
.hg-look { transform-box: fill-box; transform-origin: 30% 90%; animation: hg-look 2.4s ease-in-out ${T.rabbitUp + 0.6}s both; }
@keyframes hg-rise { 0% { transform: translateY(100px); } 70% { transform: translateY(-8px); } 100% { transform: translateY(0); } }
.hg-rise { animation: hg-rise 1.1s cubic-bezier(.3,.7,.4,1) ${T.rabbitUp}s both; }
@keyframes hg-ears { 0%, 40% { transform: scaleY(.3); } 75% { transform: scaleY(1.14); } 100% { transform: scaleY(1); } }
.hg-ears { transform-box: fill-box; transform-origin: 50% 100%; animation: hg-ears 1.2s ease-out ${T.rabbitUp + 0.4}s both; }
@keyframes hg-flick { 0%, 88%, 100% { transform: rotate(0); } 92% { transform: rotate(-16deg); } 96% { transform: rotate(5deg); } }
.hg-flick { transform-box: fill-box; transform-origin: 50% 100%; animation: hg-flick 5s ease-in-out ${T.title}s infinite; }
@keyframes hg-hops {
  0% { transform: translate(0,0); } 20% { transform: translate(-14px,-38px); } 40%, 50% { transform: translate(-26px,0); }
  70% { transform: translate(-34px,-24px); } 90%, 100% { transform: translate(-40px,0); }
}
.hg-hops { animation: hg-hops 1.8s ease-in-out ${T.hops}s both; }
@keyframes hg-squash { 0%, 36%, 46%, 86%, 100% { transform: scale(1,1); } 40%, 90% { transform: scale(1.12,.88); } 20%, 70% { transform: scale(.93,1.07); } }
.hg-squash { transform-box: fill-box; transform-origin: 50% 100%; animation: hg-squash 1.8s ease-in-out ${T.hops}s both; }
@keyframes hg-nose { 0%, 70%, 100% { transform: translateY(0); } 75%, 85% { transform: translateY(-1.5px); } 80%, 90% { transform: translateY(.5px); } }
.hg-nose { animation: hg-nose 2.2s ease-in-out ${T.rabbitUp + 2}s infinite; }
@keyframes hg-heart { 0% { opacity: 0; transform: translateY(10px) scale(.2); } 18% { opacity: 1; transform: translateY(0) scale(1.15); } 30% { transform: scale(1); } 75% { opacity: 1; } 100% { opacity: 0; transform: translateY(-60px) scale(.9); } }
.hg-heart { transform-box: fill-box; transform-origin: 50% 100%; animation: hg-heart 3.2s ease-out ${T.heart}s both; }
@keyframes hg-on { 0% { opacity: 0; transform: scale(.4); } 60% { opacity: 1; transform: scale(1.4); } 100% { opacity: 1; transform: scale(1); } }
.hg-on { transform-box: fill-box; transform-origin: 50% 50%; animation: hg-on .5s ease-out var(--delay) both, sb-twinkle var(--dur) ease-in-out calc(var(--delay) + .6s) infinite; }
@keyframes hg-star { 0% { opacity: 0; transform: scale(.2) rotate(-90deg); } 70% { opacity: 1; transform: scale(1.3) rotate(10deg); } 100% { opacity: 1; transform: scale(1) rotate(0); } }
.hg-star { transform-box: fill-box; transform-origin: 50% 50%; animation: hg-star .9s ease-out ${T.star}s both; }
@keyframes hg-glow { from { opacity: 0; } to { opacity: 1; } }
.hg-glow { animation: hg-glow 3s ease-out ${T.lights}s both; }
`;

function Hedgehog() {
  // Facing right, feet at 0,0.
  return (
    <g>
      <Shadow x={6} y={2} rx={64} />
      <g fill="#5a3a24" {...inked(1.6)}>
        <g className="hg-step-a"><ellipse cx={-34} cy={-4} rx={10} ry={6} /></g>
        <g className="hg-step-b"><ellipse cx={-14} cy={-3} rx={10} ry={6} /></g>
      </g>
      <g className="hg-bob">
        <g className="hg-look">
          {/* Body, then two rows of spines. */}
          <path d="M-58 -8 C -64 -40, -30 -74, 8 -74 C 40 -74, 62 -54, 62 -32 C 62 -14, 46 -2, 20 0 L -40 0 C -52 0, -58 -2, -58 -8 Z" fill="#6e4329" {...inked()} />
          <path d={`M ${spines(-8, -30, 42, 20, Math.PI * 1.06, Math.PI * 0.3, 13, 3)} Z`} fill="url(#hg-spines-dark)" {...inked(1.8)} />
          <path d={`M ${spines(-6, -32, 32, 15, Math.PI * 0.98, Math.PI * 0.36, 11, 9)} Z`} fill="url(#hg-spines)" />
          <g stroke="#f3d7ae" strokeWidth="1.4" strokeLinecap="round" opacity="0.6">
            <path d="M-44 -52 l-7 -9 M-30 -62 l-4 -11 M-14 -68 l0 -12 M2 -66 l5 -10 M-52 -36 l-10 -5 M-36 -46 l-7 -7 M-20 -54 l-3 -8 M-4 -56 l3 -8" />
          </g>
          {/* Face and snout. */}
          <path d="M18 -70 C 44 -72, 62 -54, 64 -38 C 66 -26, 58 -10, 40 -6 C 24 -4, 12 -14, 9 -28 C 5 -46, 4 -64, 18 -70 Z" fill="url(#hg-face)" {...inked()} />
          <path d="M52 -48 C 66 -51, 79 -45, 83 -38 C 85 -31, 76 -27, 64 -27 C 57 -27, 52 -31, 50 -36 Z" fill="#f4dcb6" {...inked()} />
          <circle cx={83} cy={-39} r={6.6} fill="#24140d" />
          <circle cx={81} cy={-41.5} r={2} fill="#fff" opacity="0.85" />
          <circle cx={21} cy={-66} r={8.5} fill="#c48d66" {...inked(1.6)} />
          <circle cx={22} cy={-65} r={4} fill="#e9a7a0" />
          <Eye x={44} y={-49} r={7.6} look={[2.2, 0.5]} delay={1.3} />
          <path d="M36 -63 q 8 -6, 16 -1" stroke={INK} strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <ellipse cx={54} cy={-30} rx={8} ry={4.6} fill="#ff8a86" opacity="0.5" />
          <path d="M63 -28 q 6 6, 13 0" stroke={INK} strokeWidth="1.6" fill="none" strokeLinecap="round" />
          {/* Red knitted scarf; its tail streams back over the spines. */}
          <g className="hg-scarf">
            <path d="M18 -32 C 2 -30, -22 -26, -44 -12 L -38 -2 C -20 -14, 0 -18, 22 -22 Z" fill="#c8323a" {...inked(1.6)} />
            <path d="M-42 -9 l-4 7 M-38 -6 l-2 8 M-34 -9 l-1 8" stroke="#f3e3c6" strokeWidth="1.8" strokeLinecap="round" />
          </g>
          <path d="M8 -68 C 22 -52, 26 -30, 18 -10 L 32 -8 C 40 -30, 36 -54, 22 -72 Z" fill="#d83b43" {...inked(1.6)} />
          <path d="M14 -60 l7 3 M19 -50 l7 2 M22 -40 l7 1 M22 -30 l7 0 M21 -20 l7 -1" stroke="#9d1f28" strokeWidth="1.3" strokeLinecap="round" />
        </g>
      </g>
      {/* Front feet and a little arm pushing the present. */}
      <g fill="#6b4630" {...inked(1.6)}>
        <g className="hg-step-b"><ellipse cx={24} cy={-4} rx={9} ry={6} /></g>
        <g className="hg-step-a"><ellipse cx={42} cy={-3} rx={9} ry={6} /></g>
        <ellipse cx={66} cy={-14} rx={11} ry={6.5} transform="rotate(-12 66 -14)" />
      </g>
    </g>
  );
}

function Present() {
  // Bottom centre at 0,0.
  return (
    <g>
      <Shadow x={0} y={2} rx={36} />
      <rect x={-28} y={-46} width={56} height={46} rx={3} fill="url(#hg-box)" {...inked()} />
      <path d="M-28 -46 L 28 -46 L 22 -54 L -22 -54 Z" fill="#e8625b" {...inked()} />
      <rect x={-6} y={-54} width={12} height={54} fill="url(#hg-ribbon)" {...inked(1.4)} />
      <path d="M-28 -26 L 28 -26 L 28 -18 L -28 -18 Z" fill="url(#hg-ribbon)" {...inked(1.4)} />
      <path d="M0 -56 C -14 -78, -36 -70, -22 -58 C -16 -54, -8 -55, 0 -56 Z M0 -56 C 14 -78, 36 -70, 22 -58 C 16 -54, 8 -55, 0 -56 Z" fill="#f4c64f" {...inked(1.6)} />
      <circle cx={0} cy={-56} r={5} fill="#e8a92e" {...inked(1.4)} />
      <path d="M-23 -40 q 6 -3, 10 0" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" opacity="0.5" fill="none" />
    </g>
  );
}

function Rabbit() {
  // Sitting, facing left, feet at 0,0.
  return (
    <g>
      <Shadow x={4} y={2} rx={38} />
      <g className="hg-squash">
        <g className="hg-ears">
          <path d="M8 -80 C 12 -122, 32 -138, 32 -112 C 32 -98, 24 -88, 18 -78 Z" fill="#b3845d" {...inked()} />
          <path d="M12 -84 C 16 -114, 27 -124, 28 -110 C 28 -101, 22 -93, 17 -84 Z" fill="#e8999a" />
          <g className="hg-flick">
            <path d="M-10 -80 C -24 -124, -8 -148, 2 -126 C 7 -110, 4 -94, 2 -80 Z" fill="#cfa178" {...inked()} />
            <path d="M-6 -86 C -14 -116, -5 -132, 0 -120 C 2 -109, 1 -96, -1 -86 Z" fill="#f2a9a6" />
          </g>
        </g>
        <circle cx={32} cy={-16} r={12} fill="#fbf4ea" {...inked(1.6)} />
        <path d="M-26 -2 C -32 -32, -20 -58, 4 -60 C 30 -60, 38 -30, 32 -2 Z" fill="url(#hg-fur)" {...inked()} />
        <path d="M-18 -4 C -22 -24, -14 -40, -2 -40 C 10 -40, 12 -20, 8 -4 Z" fill="#f6ead8" />
        <path d="M-32 -72 C -36 -96, -6 -104, 9 -91 C 22 -80, 18 -57, 1 -53 C -14 -49, -31 -55, -32 -72 Z" fill="url(#hg-fur)" {...inked()} />
        <ellipse cx={-23} cy={-62} rx={10} ry={8} fill="#f8eee0" />
        <g className="hg-nose">
          <path d="M-33 -68 q 3.5 -3.5, 7 0 q -3.5 4.5, -7 0 Z" fill="#e57a86" {...inked(1)} />
        </g>
        <path d="M-30 -63 q 3 5, 7 1" stroke={INK} strokeWidth="1.4" fill="none" strokeLinecap="round" />
        <path d="M-36 -65 l-13 -3 M-36 -62 l-13 2" stroke={INK} strokeWidth="0.9" opacity="0.6" />
        <Eye x={-13} y={-76} r={7} look={[-2.2, 0.6]} delay={2.6} />
        <path d="M-21 -88 q 7 -4, 14 0" stroke={INK} strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <ellipse cx={-4} cy={-63} rx={6} ry={3.6} fill="#ff9a9a" opacity="0.5" />
        <ellipse cx={-14} cy={-3} rx={10} ry={5.4} fill="#f3e4cf" {...inked(1.4)} />
        <ellipse cx={5} cy={-3} rx={10} ry={5.4} fill="#f3e4cf" {...inked(1.4)} />
      </g>
    </g>
  );
}

/** Gradients the characters use; the back of the card reuses them. */
function CharacterPaints() {
  return (
    <defs>
      <linearGradient id="hg-spines-dark" x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#5b3820" />
        <stop offset="1" stopColor="#2e1a0e" />
      </linearGradient>
      <linearGradient id="hg-spines" x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#a8784e" />
        <stop offset="1" stopColor="#6a4428" />
      </linearGradient>
      <radialGradient id="hg-face" cx="0.55" cy="0.35" r="0.8">
        <stop offset="0" stopColor="#fbe7c6" />
        <stop offset="1" stopColor="#d9b083" />
      </radialGradient>
      <linearGradient id="hg-fur" x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#dcb088" />
        <stop offset="1" stopColor="#a0734e" />
      </linearGradient>
      <linearGradient id="hg-box" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#e4524f" />
        <stop offset="1" stopColor="#9a2230" />
      </linearGradient>
      <linearGradient id="hg-ribbon" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#f8d872" />
        <stop offset="1" stopColor="#d6962a" />
      </linearGradient>
    </defs>
  );
}

/**
 * Hedgehog's Gift: in a snowy clearing at dusk, a hedgehog in a red scarf
 * pushes a present through the snow to a little fir tree. A rabbit pops out
 * of its burrow and hops over to see; a heart rises between them and the
 * tree's lights come on one by one.
 */
export function HedgehogFront({ config }: FaceProps) {
  const uid = useId().replace(/:/g, "");
  const far = Array.from({ length: 11 }, (_, i) => ({ x: -20 + i * 52 + (i % 2) * 14, h: 90 + ((i * 37) % 60), base: 494 - (i % 3) * 5 }));

  return (
    <StoryFrame background="#5c4f86">
      <Choreography css={css} />

      {/* The painted backdrop: sky, misty forest, snow and the little fir. */}
      <Layer id={`hg-bg-${uid}`} brush>
        <defs>
          <linearGradient id="hg-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#222c5e" />
            <stop offset="0.38" stopColor="#5f5596" />
            <stop offset="0.6" stopColor="#bb87a8" />
            <stop offset="0.71" stopColor="#f0bd98" />
          </linearGradient>
          <linearGradient id="hg-snow-far" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#e9def0" />
            <stop offset="1" stopColor="#c7c2e2" />
          </linearGradient>
          <linearGradient id="hg-snow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fbf6fb" />
            <stop offset="0.6" stopColor="#e3e2f3" />
            <stop offset="1" stopColor="#bfc3e2" />
          </linearGradient>
          <radialGradient id="hg-moonhalo">
            <stop offset="0.3" stopColor="#fff2d6" stopOpacity="0.45" />
            <stop offset="1" stopColor="#fff2d6" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect x="-20" y="-20" width="540" height="740" fill="url(#hg-sky)" />
        <circle cx="96" cy="252" r="62" fill="url(#hg-moonhalo)" />
        <circle cx="96" cy="252" r="19" fill="#fff4dc" />
        <path d="M-20 478 C 70 440, 150 456, 240 444 C 330 432, 420 452, 520 436 L 520 540 L -20 540 Z" fill="#a593c3" />
        {far.map((f, i) => (
          <PaintedFir key={i} x={f.x} base={f.base} w={58} h={f.h} tiers={3} seed={40 + i} dark="#5f5b92" light="#857db3" snow="#e2dcf2" snowShade="#a49ccb" trunk="#5f5b92" />
        ))}
        <path d="M-20 512 C 90 486, 200 500, 290 494 C 380 488, 450 498, 520 490 L 520 620 L -20 620 Z" fill="url(#hg-snow-far)" />
        <PaintedFir x={44} base={556} w={120} h={250} tiers={5} seed={71} />
        <PaintedFir x={128} base={548} w={90} h={170} tiers={4} seed={72} />
        <PaintedFir x={476} base={552} w={130} h={270} tiers={5} seed={73} />
        <path d="M-20 572 C 110 548, 220 562, 310 556 C 400 550, 460 560, 520 552 L 520 720 L -20 720 Z" fill="url(#hg-snow)" />
        <PaintedFir x={TREE.x} base={TREE.base} w={TREE.w} h={TREE.h} tiers={5} seed={21} dark="#1b4637" light="#5a9873" trunk="#5a3d2b" />
        {/* The rabbit's burrow. */}
        <path d="M398 626 C 402 590, 470 574, 524 584 L 524 650 Z" fill="#e6e5f6" />
        <ellipse cx="448" cy="616" rx="30" ry="10" fill="#3b3350" />
        {/* Soft blue shadows and drifts in the foreground snow. */}
        <path d="M-10 660 C 80 640, 170 652, 250 650 C 330 648, 420 664, 520 652" stroke="#b7bbe0" strokeWidth="10" fill="none" opacity="0.5" />
        <path d="M30 694 C 120 680, 260 690, 380 684" stroke="#c4c8e8" strokeWidth="8" fill="none" opacity="0.5" />
        <path d="M14 640 l6 -16 l4 14 M22 642 l10 -12" stroke="#6a5a62" strokeWidth="2" strokeLinecap="round" fill="none" />
        <path d="M478 690 l-4 -18 l8 12 M486 690 l6 -14" stroke="#6a5a62" strokeWidth="2" strokeLinecap="round" fill="none" />
      </Layer>

      {/* The story. */}
      <svg viewBox="0 0 500 700" className="absolute inset-0 h-full w-full" aria-hidden>
        <CharacterPaints />
        <defs>
          <radialGradient id="hg-treeglow">
            <stop offset="0" stopColor="#ffcf7a" stopOpacity="0.85" />
            <stop offset="0.5" stopColor="#ffb86a" stopOpacity="0.32" />
            <stop offset="1" stopColor="#ffb86a" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="hg-bulb">
            <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
            <stop offset="0.3" stopColor="#fff7d6" stopOpacity="0.45" />
            <stop offset="1" stopColor="#fff7d6" stopOpacity="0" />
          </radialGradient>
          <clipPath id={`hg-burrow-${uid}`}>
            <rect x="0" y="0" width="500" height="620" />
          </clipPath>
        </defs>

        {/* Warm light from the tree, spilling onto the snow. */}
        <g className="hg-glow" style={{ mixBlendMode: "screen" }}>
          <ellipse cx={TREE.x} cy={TREE.base - 110} rx="190" ry="200" fill="url(#hg-treeglow)" />
          <ellipse cx={TREE.x} cy={TREE.base + 30} rx="200" ry="60" fill="url(#hg-treeglow)" />
        </g>
        {BULBS.map(([x, y, c], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r="5.4" fill="#2e2a3c" opacity="0.8" />
            <g className="hg-on" style={{ ["--delay" as string]: `${T.lights + i * 0.18}s`, ["--dur" as string]: `${1.3 + (i % 4) * 0.35}s` }}>
              <circle cx={x} cy={y} r="24" fill="url(#hg-bulb)" />
              <circle cx={x} cy={y} r="6.2" fill={c} {...inked(1.1)} />
              <circle cx={x - 1.8} cy={y - 2} r="1.8" fill="#fff" opacity="0.9" />
            </g>
          </g>
        ))}
        <g className="hg-star">
          <circle cx={TREE.x} cy={TREE.base - TREE.h - 2} r="30" fill="url(#hg-bulb)" />
          <path
            d={`M${TREE.x} ${TREE.base - TREE.h - 22} l 6 12 l 13 1.8 l -9.6 9 l 2.6 13 l -12 -6.3 l -12 6.3 l 2.6 -13 l -9.6 -9 l 13 -1.8 Z`}
            fill="#ffd968"
            {...inked(1.5)}
          />
        </g>

        {/* The rabbit rises out of its burrow, then hops over. */}
        <g clipPath={`url(#hg-burrow-${uid})`}>
          <g transform="translate(448 614) scale(1.45)">
            <g className="hg-hops">
              <g className="hg-rise">
                <Rabbit />
              </g>
            </g>
          </g>
        </g>
        <path d="M416 618 Q 448 630, 482 618 Q 488 632, 448 636 Q 410 634, 416 618 Z" fill="#f4f3fd" {...inked(1.4)} />

        {/* Hedgehog and his present. */}
        <g transform="translate(146 650) scale(1.45)">
          <g className="hg-walk">
            <g transform="translate(116 -4)">
              <Present />
            </g>
            <Hedgehog />
            {[0, 1, 2].map((i) => (
              <circle key={i} cx={88 + i * 6} cy={-44 - i * 3} r={4 + i * 1.8} fill="#fff" className="hg-puff" style={{ ["--delay" as string]: `${T.stop + 0.3 + i * 0.12}s` }} />
            ))}
          </g>
        </g>

        <path
          className="hg-heart"
          d="M342 480 C 342 466, 324 462, 320 474 C 316 462, 298 466, 298 480 C 298 496, 320 504, 320 512 C 320 504, 342 496, 342 480 Z"
          fill="#ff6f7d"
          {...inked(1.8)}
        />
      </svg>

      <SnowCanvas className="absolute inset-0" density={0.3} />
      <Paper />
      <StoryTitle name={config.recipientName} at={T.title} top="5.5%" />
    </StoryFrame>
  );
}

export function HedgehogBack({ config }: FaceProps) {
  return (
    <CardBack
      config={config}
      theme={{ paper: "linear-gradient(170deg, #fbf5ea 0%, #f1e6d2 100%)", ink: "#3a2417", accent: "#a8303a", border: "#d9c2a0" }}
      motif={
        <svg viewBox="-80 -90 190 100" aria-hidden>
          <CharacterPaints />
          <g transform="translate(-10 0) scale(0.95)">
            <Hedgehog />
          </g>
          <g transform="translate(110 0)">
            <Present />
          </g>
        </svg>
      }
    />
  );
}
