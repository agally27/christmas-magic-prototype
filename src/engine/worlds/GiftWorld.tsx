"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { sampleShot, type ShotList } from "../camera/shots";
import { worldUniforms } from "../materials/shared";
import type { QualitySettings } from "../quality";
import { Sky } from "../scene/Sky";
import { Snowfall } from "../scene/Snowfall";
import type { ChapterSpan } from "../timeline";
import { m4, paint } from "../utils/geometry";
import { mulberry32 } from "../utils/random";
import { WorldCanvas, type WorldProps } from "../WorldCanvas";
import { Firs, Motes, scatterFirs, SnowGround } from "./kit";

/*
 * The Gift: a red present waits in the snow between pine boughs. It
 * jiggles, its ribbon unties itself, the lid floats away and a fountain of
 * golden light pours out for the message.
 */

export const GIFT_CHAPTERS: ChapterSpan[] = [
  { id: "opening", start: 0, end: 12 },
  { id: "discovery", start: 12, end: 24 },
  { id: "exploration", start: 24, end: 38 },
  { id: "finale", start: 38, end: 48 },
];

const JIGGLES = [17.5, 20.5, 22.8];
const UNTIE: [number, number] = [24.5, 27.5];
const LID: [number, number] = [28.5, 33];
const POUR = 29.2;

const BOX = { w: 1, h: 0.7, lid: 0.17 };

const ground = (x: number, z: number) =>
  (Math.sin(x * 0.9 + 1) * Math.cos(z * 0.7) * 0.06 + Math.sin(x * 0.3 - z * 0.25) * 0.12) * THREE.MathUtils.smoothstep(Math.hypot(x, z), 1.2, 4);

const C = (x: number, y: number, z: number): [number, number, number] => [x, y, z];
const SHOTS: ShotList = {
  floor: (x, z) => ground(x, z),
  portraitDrop: 0.3,
  scale: 0.15,
  keyframes: [
    // Opening: drifting down through the snowy forest to the gift.
    { t: 0, pos: C(0.6, 3.4, 8), target: C(0, 1.4, -4), fov: 40 },
    { t: 6, pos: C(0.9, 1.9, 4.8), target: C(0, 0.6, 0), fov: 38 },
    { t: 12, pos: C(2.3, 1.1, 2.7), target: C(0, 0.5, 0), fov: 38 },
    // Discovery: around the gift as it starts to jiggle.
    { t: 18, pos: C(-2.5, 1.3, 1.6), target: C(0, 0.55, 0), fov: 38 },
    { t: 24, pos: C(-1.3, 1.95, 2.0), target: C(0, 0.85, 0), fov: 40 },
    // Exploration: the ribbon unties, the lid lifts, the light pours out.
    { t: 30, pos: C(0.5, 1.05, 3.0), target: C(0, 1.05, 0), fov: 42 },
    { t: 36, pos: C(1.9, 0.6, 2.3), target: C(0, 1.5, 0), fov: 46 },
    // Finale: step back to frame the glowing gift.
    { t: 42, pos: C(-0.7, 1.25, 3.7), target: C(0, 1.15, 0), fov: 42 },
    { t: 48, pos: C(0.4, 1.3, 4.5), target: C(0, 1.15, 0), fov: 42 },
  ],
  orbit: {
    radius: Math.hypot(0.4, 4.5),
    height: 1.3,
    target: new THREE.Vector3(0, 1.15, 0),
    startAngle: Math.atan2(0.4, 4.5),
    swing: 0.35,
    dragLimit: 0.6,
    speed: 0.06,
  },
};

/*
 * The Birthday Present's timing follows its song. Once the lid is off, the
 * lights fly out and up into the sky, the camera follows them up to the
 * stars and stays there for an interlude (special memories, shooting stars,
 * northern lights). Songs around 1.5 minutes come back down to the present
 * for the message; longer songs stay among the stars and fade to it.
 */
export interface StarPlan {
  length: number;
  chapters: ChapterSpan[];
  shots: ShotList;
  /** Song time -> the present's own 0–33 s routine (jiggles, ribbon, lid, light). */
  warp: (t: number) => number;
  /** When the lights leave the present, and when the last one is on its way. */
  ascent: [number, number];
  /** Fountain dims while we look at the sky (and, if the last two are set, comes back). */
  rest: [number, number, number, number];
  shooting: number[];
  aurora: (t: number) => number;
  memories: { start: number; end: number };
  /** Stay in the sky and fade the scene behind the message. */
  fadeOut: boolean;
}

const lerpPoints = (pts: [number, number][]) => (t: number) => {
  if (t <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    if (t <= x1) return y0 + ((t - x0) / (x1 - x0)) * (y1 - y0);
  }
  const [xl, yl] = pts[pts.length - 1];
  return yl + (t - xl);
};

export function starPlan(requested = 92): StarPlan {
  const D = Math.round(Math.min(Math.max(requested, 80), 420));
  if (D < 150) {
    // The original 92-second shape; a little longer songs stretch the interlude.
    const x = D - 92;
    return {
      length: D,
      chapters: [
        { id: "opening", start: 0, end: 12 },
        { id: "discovery", start: 12, end: 24 },
        { id: "exploration", start: 24, end: 46 },
        { id: "interlude", start: 46, end: 76 + x },
        { id: "finale", start: 76 + x, end: D },
      ],
      shots: {
        ...SHOTS,
        keyframes: [
          ...SHOTS.keyframes.filter((k) => k.t <= 30),
          // The lights burst out; follow them up out of the clearing.
          { t: 34, pos: C(1.3, 0.75, 2.8), target: C(0, 2.2, 0), fov: 46 },
          { t: 38, pos: C(0.9, 0.55, 2.5), target: C(0, 5.5, -1.5), fov: 52 },
          { t: 43, pos: C(0.4, 0.5, 2.3), target: C(0, 11, -5), fov: 58 },
          // A sky full of them: drift slowly among the stars.
          { t: 48, pos: C(0.2, 0.5, 2.2), target: C(-0.5, 14, -8), fov: 60 },
          { t: 60 + x / 2, pos: C(-0.2, 0.55, 2.2), target: C(1.2, 14.5, -8.5), fov: 60 },
          { t: 72 + x, pos: C(-0.4, 0.6, 2.4), target: C(0.2, 13, -7.5), fov: 58 },
          // Back down to the glowing present for the message.
          { t: 77 + x, pos: C(-0.8, 1.0, 3.4), target: C(0, 2.2, 0), fov: 46 },
          { t: 82 + x, pos: C(-0.7, 1.25, 3.7), target: C(0, 1.15, 0), fov: 42 },
          { t: D, pos: C(0.4, 1.3, 4.5), target: C(0, 1.15, 0), fov: 42 },
        ],
      },
      warp: (t) => t,
      ascent: [32.5, 43],
      rest: [36, 42, 73 + x, 79 + x],
      shooting: [50, 57.5, 65 + x / 2],
      aurora: (t) => 0.7 * phase(t, [47, 58]) * (1 - phase(t, [72 + x, 78 + x])),
      memories: { start: 46, end: 76 + x },
      fadeOut: false,
    };
  }
  // Long songs: moments placed as on a ~4-minute song with two big drops
  // (about a third of the way in, and about three quarters).
  const f = (s: number) => (s * D) / 232;
  const TL = f(76);
  const FIN = D - 28;
  const points: [number, number][] = [
    [0, 0],
    [f(24), 12],
    [f(48), 24],
    [f(60), 24.5],
    [f(68), 27.5],
    [f(72), 28.5],
    [f(73.2), 29.2],
    [f(80), 33],
  ];
  const warp = lerpPoints(points);
  const unwarp = lerpPoints(points.map(([a, b]) => [b, a]));
  const shower = [0, 2, 3.5, 6, 8.5, 11, 14, 17.5, 21, 25].map((s) => f(168) + s);
  return {
    length: D,
    chapters: [
      { id: "opening", start: 0, end: f(24) },
      { id: "discovery", start: f(24), end: f(48) },
      { id: "exploration", start: f(48), end: f(90) },
      { id: "interlude", start: f(90), end: FIN },
      { id: "finale", start: FIN, end: D },
    ],
    shots: {
      ...SHOTS,
      keyframes: [
        ...SHOTS.keyframes.filter((k) => k.t <= 30).map((k) => ({ ...k, t: unwarp(k.t) })),
        { t: TL + 2, pos: C(1.3, 0.75, 2.8), target: C(0, 2.2, 0), fov: 46 },
        { t: TL + 6, pos: C(0.9, 0.55, 2.5), target: C(0, 5.5, -1.5), fov: 52 },
        { t: TL + 11, pos: C(0.4, 0.5, 2.3), target: C(0, 11, -5), fov: 58 },
        { t: TL + 16, pos: C(0.2, 0.5, 2.2), target: C(-0.5, 14, -8), fov: 60 },
        { t: f(104), pos: C(0, 0.5, 2.2), target: C(1.5, 14.5, -8.5), fov: 60 },
        // Lower, toward the northern lights over the treetops.
        { t: f(118), pos: C(0, 0.6, 2.4), target: C(-1, 8, -14), fov: 62 },
        { t: f(140), pos: C(-0.2, 0.6, 2.4), target: C(2, 8.5, -14), fov: 62 },
        { t: f(162), pos: C(0, 0.6, 2.4), target: C(0, 10, -12), fov: 62 },
        // The second drop: sweep across a shower of shooting stars.
        { t: f(174), pos: C(0.3, 0.5, 2.2), target: C(-4, 13, -10), fov: 64 },
        { t: f(190), pos: C(0.3, 0.5, 2.2), target: C(4, 13, -10), fov: 64 },
        { t: f(200), pos: C(0.1, 0.6, 2.3), target: C(0, 10, -12), fov: 60 },
        // Settle on the northern lights and fade to the message.
        { t: FIN + 8, pos: C(0, 0.65, 2.4), target: C(0, 8, -14), fov: 58 },
        { t: D, pos: C(0, 0.7, 2.5), target: C(0, 7.5, -14), fov: 56 },
      ],
      orbit: {
        radius: 16.5,
        height: 0.7,
        target: new THREE.Vector3(0, 7.5, -14),
        startAngle: 0,
        swing: 0.08,
        dragLimit: 0.25,
        speed: 0.03,
      },
    },
    warp,
    ascent: [TL - 0.5, TL + 12],
    rest: [TL + 2, TL + 8, D + 100, D + 101],
    shooting: [f(96), f(132), f(146), f(155), ...shower, f(206), f(218)],
    aurora: (t) => 1.3 * phase(t, [f(104), f(126)]) + 0.6 * phase(t, [f(166), f(172)]),
    memories: { start: f(110), end: f(160) },
    fadeOut: true,
  };
}

/** The 92-second shape, for anything that needs the chapters without a song. */
export const BIRTHDAY_GIFT_CHAPTERS = starPlan(92).chapters;

const SKY = { zenith: "#070b1e", mid: "#141d42", horizon: "#1b2650", glow: "#2a3670", moon: 0, stars: 0.6, clouds: 0.3 };
/** Birthday dusk: a plum sky with a rosy glow low down. */
const PARTY_SKY = { zenith: "#0d0822", mid: "#2c1448", horizon: "#4a1f4f", glow: "#c25a7a", moon: 0, stars: 0.9, clouds: 0.25 };
export const PARTY_COLORS = ["#ff6fa8", "#ffd25e", "#6fd6ff", "#b48cff", "#7fe8a6", "#ff9a5e"];

/** What sits in the clearing: the present, or the birthday cake. */
type Centre = "gift" | "cake";
/** The cake's moments: candles light one by one, then the wish. */
const CANDLES = 7;
const CANDLE_LIGHT = (i: number) => 13.5 + i * 1.25;
const BLOW = 28.4;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => x * x * (3 - 2 * x);
const phase = (t: number, [a, b]: [number, number]) => (t <= 0 ? 0 : ease(clamp01((t - a) / (b - a))));

export function GiftWorld(props: WorldProps) {
  return (
    <WorldCanvas {...props} shots={SHOTS} background={SKY.horizon} fogDensity={0.075} environmentIntensity={0.6} bloom={{ intensity: 1.05, threshold: 0.8 }}>
      {(quality) => <GiftScene quality={quality} />}
    </WorldCanvas>
  );
}

/**
 * The Birthday Present: the same clearing on a summer dusk, a pink present
 * and rainbow confetti. Its lights fly up and become a sky full of stars.
 */
export function BirthdayGiftWorld(props: WorldProps) {
  const plan = useMemo(() => starPlan(props.length), [props.length]);
  return (
    <WorldCanvas {...props} shots={plan.shots} background={PARTY_SKY.horizon} fogDensity={0.06} environmentIntensity={0.6} bloom={{ intensity: 1.05, threshold: 0.8 }}>
      {(quality) => (
        <>
          <GiftScene quality={quality} party plan={plan} />
          <Ascent count={quality.tier === "high" ? 320 : 200} window={plan.ascent} />
          <ShootingStars times={plan.shooting} shots={plan.shots} />
        </>
      )}
    </WorldCanvas>
  );
}

/** The Birthday Cake: candles light one by one, then a wish and a burst of confetti. */
export function BirthdayCakeWorld(props: WorldProps) {
  return (
    <WorldCanvas {...props} shots={SHOTS} background={PARTY_SKY.horizon} fogDensity={0.06} environmentIntensity={0.6} bloom={{ intensity: 1.05, threshold: 0.8 }}>
      {(quality) => <GiftScene quality={quality} party centre="cake" />}
    </WorldCanvas>
  );
}

/** Meadow greens for the birthday ground, with a little variation. */
const MEADOW = [new THREE.Color("#2f5a35"), new THREE.Color("#466f3a"), new THREE.Color("#5c7d3e")];
function meadow(x: number, z: number): [number, number, number] {
  const n = 0.5 + 0.25 * Math.sin(x * 1.7 + z * 0.9) + 0.25 * Math.sin(x * 0.6 - z * 2.1);
  const a = MEADOW[n < 0.5 ? 0 : 1];
  const b = MEADOW[n < 0.5 ? 1 : 2];
  const k = n < 0.5 ? n * 2 : (n - 0.5) * 2;
  return [a.r + (b.r - a.r) * k, a.g + (b.g - a.g) * k, a.b + (b.b - a.b) * k];
}

function GiftScene({ quality, party = false, centre = "gift", plan }: { quality: QualitySettings; party?: boolean; centre?: Centre; plan?: StarPlan }) {
  const starry = !!plan;
  const warp = plan?.warp;
  const firs = useMemo(
    () =>
      scatterFirs({
        count: quality.tier === "high" ? 160 : 100,
        seed: 3,
        center: [0, 0],
        radius: [6, 60],
        ground,
        keepClear: (x, z) => z > -2 && Math.abs(x) < 9,
        scale: [0.6, 1.2],
      }),
    [quality.tier],
  );
  return (
    <>
      <Sky look={party ? (starry ? { ...PARTY_SKY, stars: 1.7, clouds: 0.1 } : PARTY_SKY) : SKY} auroraAt={plan?.aurora} />
      <GiftLighting quality={quality} party={party} pourAt={centre === "cake" ? BLOW + 0.5 : POUR} warp={warp} />
      {party ? (
        <SnowGround size={120} segments={quality.tier === "high" ? 160 : 100} height={ground} tint={meadow} sparkle={0.35} />
      ) : (
        <SnowGround size={120} segments={quality.tier === "high" ? 160 : 100} height={ground} sparkle={1.3} />
      )}
      <Firs spots={firs} nearShadows={0} snow={party ? 0 : 0.8} />
      {party ? <Balloons /> : <Boughs />}
      {centre === "cake" ? <Cake /> : <Present party={party} warp={warp} />}
      <Fountain
        count={quality.tier === "high" ? 900 : 500}
        party={party}
        burstAt={centre === "cake" ? BLOW + 0.1 : UNTIE[0]}
        pourAt={centre === "cake" ? BLOW + 0.5 : POUR}
        base={centre === "cake" ? 0.8 : 0.72}
        beam={centre !== "cake"}
        rest={plan?.rest}
        warp={warp}
      />
      {/* Out-of-focus lights in the forest behind. */}
      <Motes
        count={160}
        center={[0, 0, -7]}
        extent={[22, 6, 10]}
        colors={party ? PARTY_COLORS : ["#9fb8ff", "#ffd28a", "#ffffff", "#7f9cff"]}
        size={[0.15, 0.6]}
        rise={0.03}
        wander={0.3}
        intensity={1.1}
        seed={11}
      />
      {party ? (
        // Confetti drifting down instead of snow.
        <Motes count={quality.tier === "high" ? 320 : 180} center={[0, 0, 0]} extent={[12, 5, 12]} colors={PARTY_COLORS} size={[0.03, 0.07]} rise={-0.22} wander={0.35} intensity={1.4} seed={21} fadeIn={[BLOW, BLOW + 3]} />
      ) : (
        <Snowfall count={Math.round(quality.snowCount * 0.12)} />
      )}
    </>
  );
}

function GiftLighting({ quality, party, pourAt = POUR, warp }: { quality: QualitySettings; party?: boolean; pourAt?: number; warp?: (t: number) => number }) {
  const key = useRef<THREE.SpotLight>(null);
  const inner = useRef<THREE.PointLight>(null);
  const target = useMemo(() => new THREE.Object3D(), []);
  useEffect(() => {
    if (key.current) key.current.target = target;
  }, [target]);
  useFrame(() => {
    const raw = worldUniforms.uSeq.value;
    const t = warp && raw > 0 ? warp(raw) : raw;
    const open = phase(t, [pourAt - 0.5, pourAt + 2.5]);
    if (inner.current) inner.current.intensity = (0.6 + 9 * open) * (0.94 + 0.06 * Math.sin(worldUniforms.uTime.value * 5));
  });
  return (
    <>
      <hemisphereLight args={party ? ["#b98ad8", "#1e1230", 0.6] : ["#6f84d4", "#141a36", 0.55]} />
      <primitive object={target} position={[0, 0.4, 0]} />
      <spotLight
        ref={key}
        color="#ffd8b0"
        intensity={18}
        position={[-2.5, 4, 3]}
        angle={0.5}
        penumbra={0.8}
        decay={1.5}
        distance={12}
        castShadow={quality.shadows}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
      />
      <directionalLight color={party ? "#ff9cc8" : "#8ea6ff"} intensity={0.6} position={[2, 3, -5]} />
      <pointLight ref={inner} color={party ? "#ffc6e0" : "#ffbf62"} position={[0, 1.05, 0]} distance={5} decay={1.8} />
    </>
  );
}

/* ------------------------------------------------------------------------ */

/** Red wrapping paper with hand-drawn gold vines and leaves (or, for birthdays, pink with dots and stars). */
function wrappingTextures(party = false) {
  const size = 1024;
  const make = () => {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    return c;
  };
  const paper = make();
  const gold = make();
  const p = paper.getContext("2d")!;
  const g = gold.getContext("2d")!;
  const grad = p.createRadialGradient(size / 2, size / 2, 50, size / 2, size / 2, size * 0.75);
  grad.addColorStop(0, party ? "#f2649c" : "#c8222c");
  grad.addColorStop(1, party ? "#c23a76" : "#8f1018");
  p.fillStyle = grad;
  p.fillRect(0, 0, size, size);
  g.fillStyle = "#000";
  g.fillRect(0, 0, size, size);
  const rng = mulberry32(5);
  if (party) {
    // Polka dots in party colours, with a few gold stars that catch the light.
    for (let i = 0; i < 140; i++) {
      const x = rng() * size;
      const y = rng() * size;
      const r = 10 + rng() * 16;
      p.fillStyle = PARTY_COLORS[Math.floor(rng() * PARTY_COLORS.length)];
      p.beginPath();
      p.arc(x, y, r, 0, Math.PI * 2);
      p.fill();
    }
    for (let i = 0; i < 40; i++) {
      const x = rng() * size;
      const y = rng() * size;
      const r = 12 + rng() * 10;
      for (const ctx of [p, g]) {
        ctx.fillStyle = ctx === p ? "#ffd86b" : "#fff";
        ctx.beginPath();
        for (let k = 0; k < 10; k++) {
          const a = (k / 10) * Math.PI * 2 - Math.PI / 2;
          const rr = k % 2 ? r * 0.45 : r;
          ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
        }
        ctx.fill();
      }
    }
  }
  for (const ctx of [p, g]) {
    ctx.strokeStyle = ctx === p ? "#e6b65e" : "#fff";
    ctx.fillStyle = ctx === p ? "#efc56d" : "#fff";
    ctx.lineCap = "round";
  }
  // Curling vines with leaves and dots, drawn on both canvases at once.
  for (let v = 0; v < (party ? 0 : 26); v++) {
    let x = rng() * size;
    let y = rng() * size;
    let a = rng() * Math.PI * 2;
    const steps = 30 + Math.floor(rng() * 30);
    const curl = (rng() - 0.5) * 0.25;
    const w = 2 + rng() * 2.5;
    for (let s = 0; s < steps; s++) {
      const nx = x + Math.cos(a) * 9;
      const ny = y + Math.sin(a) * 9;
      for (const ctx of [p, g]) {
        ctx.lineWidth = w * (1 - s / steps) + 0.6;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(nx, ny);
        ctx.stroke();
      }
      if (s % 6 === 3) {
        const side = s % 12 === 3 ? 1 : -1;
        const la = a + side * 1.0;
        for (const ctx of [p, g]) {
          ctx.save();
          ctx.translate(nx, ny);
          ctx.rotate(la);
          ctx.beginPath();
          ctx.ellipse(10, 0, 11, 4, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      a += curl + Math.sin(s * 0.3) * 0.08;
      x = nx;
      y = ny;
    }
    for (const ctx of [p, g]) {
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = (c: HTMLCanvasElement, srgb: boolean) => {
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  return { map: tex(paper, true), emissive: tex(gold, false) };
}

const RIBBON = "#d01c2c";

function Present({ party = false, warp }: { party?: boolean; warp?: (t: number) => number }) {
  const mats = useMemo(() => {
    const { map, emissive } = wrappingTextures(party);
    return {
      paper: new THREE.MeshStandardMaterial({ map, emissiveMap: emissive, emissive: new THREE.Color("#ffb347"), emissiveIntensity: 0.12, roughness: 0.42, metalness: 0.05 }),
      ribbon: party
        ? new THREE.MeshStandardMaterial({ color: "#f3c34f", roughness: 0.25, metalness: 0.6, emissive: "#3a2604" })
        : new THREE.MeshStandardMaterial({ color: RIBBON, roughness: 0.28, metalness: 0.35, emissive: "#3a0308" }),
      seam: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.4, 0.5), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }),
      inside: new THREE.MeshBasicMaterial({ color: party ? new THREE.Color(2.6, 1.5, 2.0) : new THREE.Color(2.6, 1.7, 0.7) }),
    };
  }, [party]);

  const parts = useMemo(() => {
    const { w, h, lid } = BOX;
    const band = 0.15;
    const bodyBands = mergeGeometries([new THREE.BoxGeometry(band, h, w + 0.012), new THREE.BoxGeometry(w + 0.012, h, band)]);
    bodyBands.translate(0, h / 2, 0); // pivot at the base, so they can shrink downward
    const lw = w + 0.06;
    const lidBands = mergeGeometries([new THREE.BoxGeometry(band, lid + 0.012, lw + 0.012), new THREE.BoxGeometry(lw + 0.012, lid + 0.012, band)]);
    // The bow: four loops, a knot and two tails.
    const loops: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 4; i++) {
      const loop = new THREE.TorusGeometry(0.13, 0.03, 10, 28);
      loop.scale(1.25, 0.75, 0.45);
      loop.applyMatrix4(m4(0.15, 0.06, 0, 0, 0, 0.45));
      loop.applyMatrix4(m4(0, 0, 0, 0, (i * Math.PI) / 2 + 0.4, 0));
      loops.push(loop);
    }
    const knot = new THREE.SphereGeometry(0.065, 16, 12);
    knot.scale(1, 0.8, 1);
    for (const s of [-1, 1]) {
      const tail = new THREE.BoxGeometry(0.11, 0.012, 0.34);
      tail.translate(0, 0, 0.17);
      tail.applyMatrix4(m4(s * 0.05, 0.0, 0.05, -0.15, s * 0.5, 0));
      loops.push(tail);
    }
    loops.push(knot);
    const bow = mergeGeometries(loops.map((g) => (g.index ? g.toNonIndexed() : g)).map((g) => {
      for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(k)) g.deleteAttribute(k);
      return g;
    }));
    return { bodyBands, lidBands, bow };
  }, []);

  const gift = useRef<THREE.Group>(null);
  const lid = useRef<THREE.Group>(null);
  const bow = useRef<THREE.Mesh>(null);
  const lidBands = useRef<THREE.Mesh>(null);
  const bodyBands = useRef<THREE.Mesh>(null);
  const seam = useRef<THREE.Mesh>(null);
  const pad = useRef<THREE.Mesh>(null);

  useFrame(() => {
    const raw = worldUniforms.uSeq.value;
    const t = warp && raw > 0 ? warp(raw) : raw;
    const e = worldUniforms.uTime.value;
    // Jiggles: a hop and a wobble, as if something inside can't wait.
    let hop = 0;
    let wob = 0;
    for (const j of JIGGLES) {
      const k = t - j;
      if (k > 0 && k < 0.9) {
        hop += Math.sin((k / 0.9) * Math.PI) * 0.07 * (1 - k / 0.9);
        wob += Math.sin(k * 28) * 0.06 * (1 - k / 0.9);
      }
    }
    if (gift.current) {
      gift.current.position.y = hop;
      gift.current.rotation.z = wob;
      gift.current.rotation.x = wob * 0.5;
    }
    // Ribbon unties: the bow spins up and vanishes, the bands slip away.
    const u = phase(t, UNTIE);
    if (bow.current) {
      bow.current.visible = u < 0.999;
      bow.current.position.y = BOX.h + BOX.lid + 0.02 + u * 0.35;
      bow.current.rotation.y = u * 5;
      bow.current.scale.setScalar(Math.max(0.001, 1 - u * u));
    }
    const slide = phase(t, [UNTIE[0] + 0.8, UNTIE[1] + 0.6]);
    if (lidBands.current) {
      lidBands.current.visible = slide < 0.999;
      lidBands.current.scale.set(1, 1, 1).multiplyScalar(1 + slide * 0.08);
      (lidBands.current.material as THREE.MeshStandardMaterial).opacity = 1 - slide;
    }
    if (bodyBands.current) {
      bodyBands.current.visible = slide < 0.999;
      bodyBands.current.scale.set(1 + slide * 0.06, Math.max(0.001, 1 - slide), 1 + slide * 0.06);
    }
    // Light leaks from the seam as the moment nears.
    const leak = phase(t, [12, 24]) * 0.35 + phase(t, [UNTIE[1], POUR]) * 0.65;
    if (seam.current) (seam.current.material as THREE.MeshBasicMaterial).opacity = leak * (0.85 + 0.15 * Math.sin(e * 6));
    // The lid floats up, tilts away and settles leaning on the snow.
    const l = phase(t, LID);
    if (lid.current) {
      const lift = Math.sin(l * Math.PI) * 0.75;
      lid.current.position.set(l * 1.05, BOX.h + BOX.lid / 2 + lift - l * (BOX.h - 0.2), -l * 0.55);
      lid.current.rotation.set(-l * 1.2, l * 0.6, l * 0.25);
    }
    if (pad.current) pad.current.visible = l > 0.02;
  });

  const { w, h, lid: lh } = BOX;
  const ribbonFade = useMemo(() => {
    const m = mats.ribbon.clone();
    m.transparent = true;
    return m;
  }, [mats.ribbon]);

  return (
    <group ref={gift}>
      <mesh material={mats.paper} position={[0, h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h, w]} />
      </mesh>
      <mesh ref={bodyBands} geometry={parts.bodyBands} material={mats.ribbon} castShadow />
      {/* Glowing interior, revealed when the lid comes off. */}
      <mesh ref={pad} material={mats.inside} position={[0, h + 0.002, 0]} rotation-x={-Math.PI / 2} visible={false}>
        <planeGeometry args={[w * 0.96, w * 0.96]} />
      </mesh>
      <mesh ref={seam} material={mats.seam} position={[0, h + 0.01, 0]}>
        <boxGeometry args={[w + 0.07, 0.03, w + 0.07]} />
      </mesh>
      <group ref={lid} position={[0, h + lh / 2, 0]}>
        <mesh material={mats.paper} castShadow receiveShadow>
          <boxGeometry args={[w + 0.06, lh, w + 0.06]} />
        </mesh>
        <mesh ref={lidBands} geometry={parts.lidBands} material={ribbonFade} />
      </group>
      <mesh ref={bow} geometry={parts.bow} material={mats.ribbon} position={[0, h + lh + 0.02, 0]} castShadow />
    </group>
  );
}

/* ------------------------------------------------------------------------ */

/** A pine bough: a stem with side twigs, each thick with needles. */
function bough(seed: number, length: number) {
  const rng = mulberry32(seed);
  const parts: THREE.BufferGeometry[] = [];
  const needle = new THREE.CylinderGeometry(0.003, 0.006, 0.11, 3, 1, true);
  needle.translate(0, 0.055, 0);
  const greens = ["#1f4a2c", "#2a5c37", "#183f26", "#336b40"];
  const addTwig = (origin: THREE.Vector3, dir: THREE.Vector3, len: number, r: number) => {
    const stem = new THREE.CylinderGeometry(r * 0.6, r, len, 5);
    stem.translate(0, len / 2, 0);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    stem.applyQuaternion(q);
    stem.translate(origin.x, origin.y, origin.z);
    parts.push(paint(stem, "#4a3424"));
    const n = Math.round(len / 0.012);
    for (let i = 0; i < n; i++) {
      const k = i / n;
      const p = origin.clone().addScaledVector(dir, k * len);
      for (let j = 0; j < 4; j++) {
        const g = needle.clone();
        const spin = (j / 4) * Math.PI * 2 + rng() * 0.8;
        g.applyMatrix4(m4(0, 0, 0, 0.9 + rng() * 0.25, spin, 0, 1, 0.7 + (1 - k) * 0.5 + rng() * 0.2));
        g.applyQuaternion(q);
        g.translate(p.x, p.y, p.z);
        parts.push(paint(g, greens[Math.floor(rng() * greens.length)]));
      }
    }
  };
  const dir = new THREE.Vector3(1, 0, 0);
  addTwig(new THREE.Vector3(0, 0, 0), dir, length, 0.012);
  for (let i = 1; i < 7; i++) {
    const k = i / 7;
    const o = new THREE.Vector3(k * length, 0, 0);
    for (const s of [-1, 1]) {
      const d = new THREE.Vector3(0.7, (rng() - 0.3) * 0.25, s * 0.7).normalize();
      addTwig(o, d, (1 - k) * length * 0.45 + 0.08, 0.007);
    }
  }
  return mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)).map((g) => {
    for (const k of Object.keys(g.attributes)) if (!["position", "normal", "color"].includes(k)) g.deleteAttribute(k);
    return g;
  }));
}

/** Pine boughs and baubles framing the gift on both sides. */
function Boughs() {
  const built = useMemo(() => {
    const rng = mulberry32(17);
    const geos: THREE.BufferGeometry[] = [];
    const baubles: { p: THREE.Vector3; r: number; c: string }[] = [];
    const place = (x: number, z: number, ry: number, len: number, lift: number, seed: number) => {
      const g = bough(seed, len);
      g.applyMatrix4(m4(x, ground(x, z) + lift, z, 0, ry, -0.12));
      geos.push(g);
    };
    // Left cluster reaching toward the gift, right cluster reaching back.
    place(-2.6, 0.5, -0.25, 1.5, 0.15, 1);
    place(-2.4, -0.3, 0.3, 1.3, 0.25, 2);
    place(-2.8, 1.2, -0.6, 1.2, 0.1, 3);
    place(2.7, 0.3, Math.PI + 0.3, 1.5, 0.15, 4);
    place(2.5, -0.6, Math.PI - 0.25, 1.2, 0.25, 5);
    place(2.9, 1.1, Math.PI + 0.65, 1.2, 0.12, 6);
    place(-1.2, -2.4, 0.9, 1.3, 0.2, 7);
    place(1.4, -2.2, Math.PI - 0.9, 1.3, 0.2, 8);
    const spots: [number, number, number, number, string][] = [
      [-1.55, 0.3, 0.55, 0.085, "#b0121f"],
      [-1.75, 0.55, -0.05, 0.07, "#b0121f"],
      [-1.95, 0.25, 1.05, 0.06, "#d9a84a"],
      [-1.3, 0.3, -0.4, 0.075, "#b0121f"],
      [1.6, 0.32, 0.5, 0.09, "#b0121f"],
      [1.85, 0.5, -0.2, 0.07, "#b0121f"],
      [1.4, 0.26, 1.0, 0.06, "#d9a84a"],
      [2.1, 0.28, 0.9, 0.075, "#b0121f"],
      [-0.7, 0.3, -1.9, 0.07, "#b0121f"],
      [0.9, 0.32, -1.8, 0.08, "#b0121f"],
    ];
    for (const [x, y, z, r, c] of spots) baubles.push({ p: new THREE.Vector3(x, y + ground(x, z) + (rng() - 0.5) * 0.05, z), r, c });
    return { boughs: mergeGeometries(geos), baubles };
  }, []);
  const mats = useMemo(
    () => ({
      bough: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }),
      red: new THREE.MeshPhysicalMaterial({ color: "#b0121f", roughness: 0.12, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 }),
      gold: new THREE.MeshStandardMaterial({ color: "#d9a84a", roughness: 0.25, metalness: 0.9 }),
    }),
    [],
  );
  return (
    <group>
      <mesh geometry={built.boughs} material={mats.bough} castShadow receiveShadow />
      {built.baubles.map((b, i) => (
        <group key={i} position={b.p}>
          <mesh material={b.c === "#d9a84a" ? mats.gold : mats.red} castShadow>
            <sphereGeometry args={[b.r, 32, 24]} />
          </mesh>
          <mesh material={mats.gold} position={[0, b.r * 0.98, 0]}>
            <cylinderGeometry args={[b.r * 0.28, b.r * 0.28, b.r * 0.3, 12]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------------ */

/** Golden light pouring out of the open gift: a soft beam and spiralling sparkles. */
function Fountain({
  count,
  party = false,
  burstAt = UNTIE[0],
  pourAt = POUR,
  base = 0.72,
  beam = true,
  rest,
  warp,
}: {
  count: number;
  party?: boolean;
  burstAt?: number;
  pourAt?: number;
  /** Height the light pours from. */
  base?: number;
  /** The soft column of light above the open present. */
  beam?: boolean;
  /** Fade out between the first two seconds and back in between the last two (while looking at the stars). */
  rest?: [number, number, number, number];
  warp?: (t: number) => number;
}) {
  const beamMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: { uOpen: { value: 0 }, uTime: worldUniforms.uTime, uTint: { value: party ? new THREE.Vector3(1.0, 0.6, 0.85) : new THREE.Vector3(1.0, 0.72, 0.32) } },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          varying vec3 vN;
          varying vec3 vV;
          void main() {
            vUv = uv;
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vN = normalize(mat3(modelMatrix) * normal);
            vV = normalize(cameraPosition - wp.xyz);
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uOpen, uTime;
          uniform vec3 uTint;
          varying vec2 vUv;
          varying vec3 vN;
          varying vec3 vV;
          void main() {
            float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.5);
            float fall = pow(1.0 - vUv.y, 2.4);
            float rays = 0.75 + 0.25 * sin(vUv.x * 50.0 + uTime * 0.8) * sin(vUv.x * 23.0 - uTime * 0.5);
            float a = edge * fall * rays * uOpen;
            gl_FragColor = vec4(uTint * a * 0.6, 1.0);
          }
        `,
      }),
    [party],
  );
  const { geometry, material } = useMemo(() => {
    const rng = mulberry32(9);
    const pos = new Float32Array(count * 3);
    const prm = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) prm.set([rng(), rng(), rng(), rng() < 0.3 ? 1 : 0], i * 4);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aParams", new THREE.BufferAttribute(prm, 4));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 2, 0), 4);
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uScale: { value: 800 }, uOpen: { value: 0 }, uBurst: { value: 0 }, uParty: { value: party ? 1 : 0 } },
      vertexShader: /* glsl */ `
        uniform float uTime, uScale, uOpen, uBurst;
        attribute vec4 aParams;
        varying float vA;
        varying float vWhite;
        varying float vHue;
        void main() {
          vHue = aParams.z;
          float speed = 0.12 + aParams.y * 0.12;
          float k = fract(aParams.x + uTime * speed);
          float ang = aParams.z * 6.2831 + k * (4.0 + aParams.y * 4.0);
          float r = 0.12 + k * (0.35 + aParams.y * 0.9) + sin(k * 9.0 + aParams.z * 30.0) * 0.05;
          vec3 p = vec3(cos(ang) * r, 0.72 + pow(k, 0.8) * (2.2 + aParams.z * 1.4), sin(ang) * r);
          // The untying burst: sparkles flung out from the bow.
          vec3 burstDir = normalize(vec3(cos(aParams.z * 6.2831), aParams.y * 1.4 - 0.2, sin(aParams.z * 6.2831)));
          vec3 b = vec3(0.0, 0.92, 0.0) + burstDir * (0.15 + aParams.x * 0.6) * uBurst;
          float isBurst = step(0.7, aParams.y);
          float burstA = isBurst * sin(uBurst * 3.1416) * (1.0 - uOpen);
          p = mix(p, b, isBurst * step(0.001, uBurst) * (1.0 - uOpen));
          vA = max((1.0 - k) * smoothstep(0.0, 0.08, k) * uOpen, burstA);
          vWhite = aParams.w;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp((0.035 + aParams.w * 0.02) * (1.3 - k * 0.6) * uScale / max(-mv.z, 0.05), 1.0, 64.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uParty;
        varying float vA;
        varying float vWhite;
        varying float vHue;
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float d = length(c) * 2.0;
          // Four-pointed twinkle.
          float star = exp(-abs(c.x) * 40.0) * exp(-abs(c.y) * 6.0) + exp(-abs(c.y) * 40.0) * exp(-abs(c.x) * 6.0);
          float a = exp(-d * d * 8.0) + star * 0.6;
          if (a * vA < 0.004) discard;
          vec3 gold = vec3(1.0, 0.75, 0.3);
          // Birthday: rainbow confetti sparkles.
          vec3 rainbow = 0.55 + 0.45 * cos(6.2831 * (vHue * 3.0 + vec3(0.0, 0.33, 0.67)));
          vec3 col = mix(mix(gold, rainbow, uParty), vec3(1.0, 0.95, 0.85), vWhite);
          gl_FragColor = vec4(col * a * vA * 2.4, 1.0);
        }
      `,
    });
    m.uniforms.uTime = worldUniforms.uTime;
    return { geometry: g, material: m };
  }, [count, party]);

  useFrame(() => {
    const raw = worldUniforms.uSeq.value;
    const t = warp && raw > 0 ? warp(raw) : raw;
    let open = phase(t, [pourAt, pourAt + 2.5]);
    if (rest) open *= 1 - phase(raw, [rest[0], rest[1]]) * (1 - phase(raw, [rest[2], rest[3]])) * 0.85;
    material.uniforms.uOpen.value = open;
    beamMat.uniforms.uOpen.value = open;
    material.uniforms.uBurst.value = t > burstAt && t < burstAt + 2 ? (t - burstAt) / 2 : 0;
  });

  return (
    <group position-y={base - 0.72}>
      <points
        geometry={geometry}
        material={material}
        frustumCulled={false}
        onBeforeRender={(r) => (material.uniforms.uScale.value = r.getDrawingBufferSize(new THREE.Vector2()).y * 0.9)}
      />
      <mesh material={beamMat} position={[0, 0.72 + 1.6, 0]} visible={beam}>
        <cylinderGeometry args={[0.95, 0.5, 3.2, 48, 1, true]} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------------ */

/** Bunches of balloons tied either side of the clearing, bobbing on the breeze. */
function Balloons() {
  const bunches = useMemo(() => {
    const rng = mulberry32(42);
    const anchors: [number, number, number][] = [
      // x, z, balloons
      [-3.6, 1.6, 6],
      [3.7, 1.3, 6],
      [1.1, -4.3, 5],
      [1.6, -2.1, 5],
      [-4.4, -0.4, 4],
      [3.5, -1.2, 4],
    ];
    return anchors.map(([x, z, n], b) => ({
      pos: new THREE.Vector3(x, ground(x, z), z),
      phase: rng() * 10,
      balloons: Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2 + rng();
        const spread = 0.12 + rng() * 0.22;
        return {
          at: new THREE.Vector3(Math.cos(a) * spread, 1.15 + rng() * 0.75 + (b > 3 ? 0.3 : 0), Math.sin(a) * spread),
          color: PARTY_COLORS[(i + b * 2) % PARTY_COLORS.length],
          r: 0.16 + rng() * 0.05,
        };
      }),
    }));
  }, []);
  const mats = useMemo(() => {
    const out: Record<string, THREE.MeshPhysicalMaterial> = {};
    for (const c of PARTY_COLORS)
      out[c] = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.1, emissive: c, emissiveIntensity: 0.22, sheen: 0.4 });
    return out;
  }, []);
  const string = useMemo(() => new THREE.MeshBasicMaterial({ color: "#e9dfe8", transparent: true, opacity: 0.6 }), []);
  const balloon = useMemo(() => {
    const g = new THREE.SphereGeometry(1, 28, 20);
    g.scale(1, 1.18, 1);
    return g;
  }, []);
  const knot = useMemo(() => new THREE.ConeGeometry(0.12, 0.16, 10), []);
  const groups = useRef<(THREE.Group | null)[]>([]);
  useFrame(() => {
    const e = worldUniforms.uTime.value;
    bunches.forEach((b, i) => {
      const g = groups.current[i];
      if (!g) return;
      g.rotation.z = Math.sin(e * 0.7 + b.phase) * 0.06;
      g.rotation.x = Math.cos(e * 0.53 + b.phase * 1.3) * 0.05;
    });
  });
  return (
    <group>
      {bunches.map((b, i) => (
        <group key={i} position={b.pos} ref={(el) => void (groups.current[i] = el)}>
          {/* A little weight in the grass. */}
          <mesh material={mats[PARTY_COLORS[1]]} position={[0, 0.04, 0]} castShadow>
            <boxGeometry args={[0.1, 0.08, 0.1]} />
          </mesh>
          {b.balloons.map((l, j) => {
            const end = l.at.clone().setY(l.at.y - l.r * 1.18);
            const len = end.length();
            return (
              <group key={j}>
                <mesh
                  material={string}
                  position={end.clone().multiplyScalar(0.5)}
                  quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.clone().normalize())}
                >
                  <cylinderGeometry args={[0.003, 0.003, len, 4]} />
                </mesh>
                <mesh geometry={balloon} material={mats[l.color]} position={l.at} scale={l.r} castShadow />
                <mesh geometry={knot} material={mats[l.color]} position={end.clone().setY(end.y + 0.01)} scale={l.r} />
              </group>
            );
          })}
        </group>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------------ */

const CAKE = { y0: 0.13, r1: 0.58, h1: 0.34, r2: 0.4, h2: 0.28 };
const CAKE_TOP = CAKE.y0 + CAKE.h1 + CAKE.h2;

/** Two tiers of pink and cream, piped, dripped and sprinkled. */
function cakeGeometry() {
  const rng = mulberry32(77);
  const { y0, r1, h1, r2, h2 } = CAKE;
  const parts: THREE.BufferGeometry[] = [];
  const add = (g: THREE.BufferGeometry, color: string, jitter = 0) => parts.push(paint(g, color, jitter, rng));
  // Stand.
  add(new THREE.CylinderGeometry(0.72, 0.7, 0.03, 64).translate(0, y0 - 0.015, 0), "#f3ede4");
  add(new THREE.CylinderGeometry(0.14, 0.28, y0 - 0.03, 32).translate(0, (y0 - 0.03) / 2, 0), "#efe7da");
  // Tiers.
  add(new THREE.CylinderGeometry(r1, r1, h1, 72).translate(0, y0 + h1 / 2, 0), "#f5a3c0");
  add(new THREE.CylinderGeometry(r2, r2, h2, 64).translate(0, y0 + h1 + h2 / 2, 0), "#fff0db");
  // Piped beads round each edge.
  const beads = (r: number, y: number, n: number, size: number, color: string) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      add(new THREE.SphereGeometry(size, 10, 8).scale(1, 0.8, 1).translate(Math.cos(a) * r, y, Math.sin(a) * r), color, 0.06);
    }
  };
  beads(r1, y0 + 0.02, 44, 0.04, "#fff6ea");
  beads(r1 - 0.02, y0 + h1, 44, 0.035, "#fff6ea");
  beads(r2, y0 + h1 + 0.02, 34, 0.032, "#f7a8c5");
  beads(r2 - 0.015, CAKE_TOP, 34, 0.03, "#f7a8c5");
  // Cream drips over the lower tier.
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + rng() * 0.08;
    const len = 0.05 + rng() * 0.11;
    const d = new THREE.CapsuleGeometry(0.022, len, 4, 8);
    d.translate(Math.cos(a) * (r1 + 0.005), y0 + h1 - len / 2 - 0.01, Math.sin(a) * (r1 + 0.005));
    add(d, "#fff6ea");
  }
  // Strawberries on the lower tier's shelf.
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.13;
    const r = (r1 + r2) / 2 + 0.01;
    const berry = new THREE.SphereGeometry(0.045, 14, 10).scale(1, 1.25, 1);
    berry.translate(Math.cos(a) * r, y0 + h1 + 0.05, Math.sin(a) * r);
    add(berry, "#d8213a");
    add(new THREE.ConeGeometry(0.03, 0.02, 6).translate(Math.cos(a) * r, y0 + h1 + 0.11, Math.sin(a) * r), "#3f8a3a");
  }
  // Sprinkles on the top tier: sides and top.
  const sprinkle = new THREE.CapsuleGeometry(0.006, 0.022, 2, 5);
  for (let i = 0; i < 260; i++) {
    const g = sprinkle.clone();
    const color = PARTY_COLORS[Math.floor(rng() * PARTY_COLORS.length)];
    if (i < 170) {
      const a = rng() * Math.PI * 2;
      const y = y0 + h1 + 0.05 + rng() * (h2 - 0.09);
      g.applyMatrix4(m4(Math.cos(a) * (r2 + 0.004), y, Math.sin(a) * (r2 + 0.004), 0, -a, rng() * Math.PI));
    } else {
      const a = rng() * Math.PI * 2;
      const r = Math.sqrt(rng()) * (r2 - 0.06);
      g.applyMatrix4(m4(Math.cos(a) * r, CAKE_TOP + 0.004, Math.sin(a) * r, Math.PI / 2, 0, rng() * Math.PI));
    }
    add(g, color);
  }
  return mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)).map((g) => {
    for (const k of Object.keys(g.attributes)) if (!["position", "normal", "color"].includes(k)) g.deleteAttribute(k);
    return g;
  }));
}

/** The cake: candles light one by one, flicker, then blow out together for the wish. */
function Cake() {
  const geometry = useMemo(() => cakeGeometry(), []);
  const material = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.02 }), []);
  const candles = useMemo(
    () =>
      Array.from({ length: CANDLES }, (_, i) => {
        const a = (i / CANDLES) * Math.PI * 2 + 0.3;
        return { x: Math.cos(a) * 0.24, z: Math.sin(a) * 0.24, color: PARTY_COLORS[i % PARTY_COLORS.length], seed: i * 1.7 };
      }),
    [],
  );
  const mats = useMemo(
    () => ({
      candles: Object.fromEntries(PARTY_COLORS.map((c) => [c, new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, emissive: c, emissiveIntensity: 0.08 })])),
      stripe: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.4 }),
      wick: new THREE.MeshStandardMaterial({ color: "#2a2018", roughness: 1 }),
      flame: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.7, 0.55), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
      core: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 3.0, 2.4) }),
      smoke: new THREE.MeshBasicMaterial({ color: "#cfc6d6", transparent: true, opacity: 0, depthWrite: false }),
    }),
    [],
  );
  const flames = useRef<(THREE.Group | null)[]>([]);
  const smokes = useRef<(THREE.Mesh | null)[]>([]);
  const light = useRef<THREE.PointLight>(null);
  const CH = 0.2;
  useFrame(() => {
    const t = worldUniforms.uSeq.value;
    const e = worldUniforms.uTime.value;
    let lit = 0;
    candles.forEach((c, i) => {
      const g = flames.current[i];
      const on = t <= 0 ? 0 : clamp01((t - CANDLE_LIGHT(i)) / 0.35);
      // The wish: each flame leans away from the breath, then goes out.
      const blowK = clamp01((t - BLOW - i * 0.04) / 0.45);
      const k = on * (1 - blowK);
      lit += k;
      if (g) {
        const flick = 1 + Math.sin(e * 17 + c.seed) * 0.08 + Math.sin(e * 31 + c.seed * 2) * 0.05;
        const pop = on < 1 ? 1 + Math.sin(on * Math.PI) * 0.4 : 1;
        g.visible = k > 0.01;
        g.scale.set(k * pop, k * pop * flick, k * pop);
        g.rotation.z = Math.sin(e * 3 + c.seed) * 0.06 + blowK * 0.9;
      }
      const sm = smokes.current[i];
      if (sm) {
        const s = clamp01((t - BLOW - 0.3) / 3);
        sm.visible = s > 0 && s < 1;
        sm.position.y = CH + 0.06 + s * 0.5;
        sm.position.x = Math.sin(s * 6 + c.seed) * 0.03;
        sm.scale.setScalar(0.02 + s * 0.06);
        (sm.material as THREE.MeshBasicMaterial).opacity = Math.sin(s * Math.PI) * 0.25;
      }
    });
    if (light.current) light.current.intensity = lit * 0.75 * (0.92 + 0.08 * Math.sin(e * 13));
  });
  return (
    <group>
      <mesh geometry={geometry} material={material} castShadow receiveShadow />
      {candles.map((c, i) => (
        <group key={i} position={[c.x, CAKE_TOP, c.z]}>
          <mesh material={mats.candles[c.color]} position={[0, CH / 2, 0]} castShadow>
            <cylinderGeometry args={[0.018, 0.018, CH, 14]} />
          </mesh>
          {[0.04, 0.09, 0.14].map((y) => (
            <mesh key={y} material={mats.stripe} position={[0, y, 0]} rotation-z={0.35}>
              <cylinderGeometry args={[0.0185, 0.0185, 0.012, 14]} />
            </mesh>
          ))}
          <mesh material={mats.wick} position={[0, CH + 0.012, 0]}>
            <cylinderGeometry args={[0.003, 0.003, 0.025, 5]} />
          </mesh>
          <group ref={(el) => void (flames.current[i] = el)} position={[0, CH + 0.03, 0]} visible={false}>
            <mesh material={mats.flame} position={[0, 0.03, 0]} scale={[0.024, 0.055, 0.024]}>
              <sphereGeometry args={[1, 14, 10]} />
            </mesh>
            <mesh material={mats.core} position={[0, 0.018, 0]} scale={[0.01, 0.022, 0.01]}>
              <sphereGeometry args={[1, 10, 8]} />
            </mesh>
          </group>
          <mesh ref={(el) => void (smokes.current[i] = el)} material={mats.smoke.clone()} visible={false}>
            <sphereGeometry args={[1, 10, 8]} />
          </mesh>
        </group>
      ))}
      <pointLight ref={light} color="#ffb05a" position={[0, CAKE_TOP + 0.45, 0.1]} distance={5} decay={1.6} intensity={0} castShadow={false} />
    </group>
  );
}

/* ------------------------------------------------------------------------ */

/**
 * The lights that fly out of the open present: each one launches from the
 * gift, swirls up out of the clearing and settles high in the sky as a
 * twinkling star. Positions are computed in the shader from the sequence time.
 */
function Ascent({ count, window: [from, to] }: { count: number; window: [number, number] }) {
  const { geometry, material } = useMemo(() => {
    const rng = mulberry32(2024);
    const end = new Float32Array(count * 3);
    const prm = new Float32Array(count * 4);
    const col = new Float32Array(count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      // Most settle in the sky the camera looks up at; some all around.
      if (rng() < 0.78) end.set([(rng() - 0.5) * 46, 12 + rng() * 30, -3 - rng() * 30], i * 3);
      else {
        const a = rng() * Math.PI * 2;
        const r = 10 + rng() * 25;
        end.set([Math.cos(a) * r, 14 + rng() * 26, Math.sin(a) * r], i * 3);
      }
      const launch = from + Math.pow(rng(), 1.4) * (to - from);
      prm.set([launch, 3.5 + rng() * 3, rng() * 6.2831, 0.5 + rng()], i * 4);
      c.set(rng() < 0.4 ? (rng() < 0.5 ? "#fff4e0" : "#ffe08a") : PARTY_COLORS[Math.floor(rng() * PARTY_COLORS.length)]);
      col.set([c.r, c.g, c.b], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(end, 3));
    g.setAttribute("aParams", new THREE.BufferAttribute(prm, 4));
    g.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 20, -10), 80);
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uScale: { value: 800 }, uSeq: worldUniforms.uSeq, uTime: worldUniforms.uTime },
      vertexShader: /* glsl */ `
        uniform float uScale, uSeq, uTime;
        attribute vec4 aParams;
        attribute vec3 aColor;
        varying vec3 vColor;
        varying float vA;
        varying float vFlight;
        void main() {
          float k = clamp((uSeq - aParams.x) / aParams.y, 0.0, 1.0);
          float e = 1.0 - pow(1.0 - k, 3.0);
          vec3 start = vec3(0.0, 0.9, 0.0);
          vec3 p = mix(start, position, e);
          // Rise faster than they spread, so they leave the clearing first.
          p.y = mix(start.y, position.y, 1.0 - pow(1.0 - k, 2.2));
          float swirl = sin(k * 3.1416) * (0.8 + aParams.w);
          p.x += cos(aParams.z + k * 9.0) * swirl;
          p.z += sin(aParams.z + k * 9.0) * swirl;
          float twinkle = 0.65 + 0.35 * sin(uTime * (1.2 + aParams.w * 2.0) + aParams.z * 7.0);
          vA = step(aParams.x, uSeq) * smoothstep(0.0, 0.04, k) * mix(1.0, twinkle, smoothstep(0.85, 1.0, k));
          vFlight = 1.0 - smoothstep(0.7, 1.0, k);
          vColor = aColor;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float flightPx = 0.17 * uScale / max(-mv.z, 0.05);
          float starPx = (2.6 + aParams.w * 3.2) * uScale / 900.0;
          gl_PointSize = clamp(mix(starPx, flightPx, vFlight), 1.0, 90.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vA;
        varying float vFlight;
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float d = length(c) * 2.0;
          float star = exp(-abs(c.x) * 34.0) * exp(-abs(c.y) * 5.0) + exp(-abs(c.y) * 34.0) * exp(-abs(c.x) * 5.0);
          float a = exp(-d * d * 7.0) + star * mix(0.9, 0.4, vFlight);
          if (a * vA < 0.004) discard;
          gl_FragColor = vec4(mix(vColor, vec3(1.0), 0.35) * a * vA * mix(2.2, 3.2, vFlight), 1.0);
        }
      `,
    });
    return { geometry: g, material: m };
  }, [count, from, to]);
  return (
    <points
      geometry={geometry}
      material={material}
      frustumCulled={false}
      onBeforeRender={(r) => (material.uniforms.uScale.value = r.getDrawingBufferSize(new THREE.Vector2()).y * 0.9)}
    />
  );
}

/* ------------------------------------------------------------------------ */

/**
 * Shooting stars: a bright head and a fading tail streaking across whatever
 * part of the sky the camera is looking at when each one is due.
 */
export function ShootingStars({ times, shots }: { times: number[]; shots: ShotList }) {
  const TRAIL = 70;
  const { geometry, material } = useMemo(() => {
    const rng = mulberry32(77);
    const n = times.length * TRAIL;
    const origin = new Float32Array(n * 3);
    const vel = new Float32Array(n * 3);
    const prm = new Float32Array(n * 2);
    const pos = new THREE.Vector3();
    const tgt = new THREE.Vector3();
    const fwd = new THREE.Vector3();
    const right = new THREE.Vector3();
    const up = new THREE.Vector3();
    times.forEach((time, s) => {
      sampleShot(shots, time + 0.6, pos, tgt);
      fwd.subVectors(tgt, pos).normalize();
      right.crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
      up.crossVectors(right, fwd).normalize();
      const side = rng() < 0.5 ? -1 : 1;
      // Start up and to one side of the view, streak across and down.
      const o = pos
        .clone()
        .addScaledVector(fwd, 70)
        .addScaledVector(right, side * (8 + rng() * 14))
        .addScaledVector(up, 10 + rng() * 10);
      const dir = right
        .clone()
        .multiplyScalar(-side)
        .addScaledVector(up, -(0.35 + rng() * 0.3))
        .normalize()
        .multiplyScalar(38 + rng() * 14);
      for (let k = 0; k < TRAIL; k++) {
        const i = s * TRAIL + k;
        origin.set([o.x, o.y, o.z], i * 3);
        vel.set([dir.x, dir.y, dir.z], i * 3);
        prm.set([time, k / (TRAIL - 1)], i * 2);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(origin, 3));
    g.setAttribute("aVel", new THREE.BufferAttribute(vel, 3));
    g.setAttribute("aParams", new THREE.BufferAttribute(prm, 2));
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uScale: { value: 800 }, uSeq: worldUniforms.uSeq },
      vertexShader: /* glsl */ `
        uniform float uScale, uSeq;
        attribute vec3 aVel;
        attribute vec2 aParams;
        varying float vA;
        varying float vK;
        void main() {
          float dur = 1.4;
          float age = uSeq - aParams.x;
          float live = step(0.0, age) * step(age, dur);
          float k = aParams.y;
          vec3 head = position + aVel * age;
          vec3 p = head - normalize(aVel) * 26.0 * k * clamp(age * 3.0, 0.0, 1.0);
          vK = k;
          vA = live * pow(1.0 - k, 1.6) * sin(clamp(age / dur, 0.0, 1.0) * 3.1416);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(((1.0 - k) * 9.0 + 2.0) * uScale / 900.0, 1.5, 48.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vA;
        varying float vK;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          float a = exp(-d * d * 5.0);
          if (a * vA < 0.004) discard;
          vec3 col = mix(vec3(1.0, 0.97, 0.9), vec3(0.6, 0.8, 1.0), vK);
          gl_FragColor = vec4(col * a * vA * 4.0, 1.0);
        }
      `,
    });
    return { geometry: g, material: m };
  }, [times, shots]);
  return (
    <points
      geometry={geometry}
      material={material}
      frustumCulled={false}
      onBeforeRender={(r) => (material.uniforms.uScale.value = r.getDrawingBufferSize(new THREE.Vector2()).y * 0.9)}
    />
  );
}
