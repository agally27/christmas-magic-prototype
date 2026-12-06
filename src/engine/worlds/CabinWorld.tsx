"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { ShotList } from "../camera/shots";
import { applyWindSway, createSnowMaterial, worldUniforms } from "../materials/shared";
import type { QualitySettings } from "../quality";
import { GlowField, LightPools, type GlowSpec } from "../scene/Glow";
import { Sky } from "../scene/Sky";
import { Snowfall } from "../scene/Snowfall";
import type { ChapterSpan } from "../timeline";
import { createFirMaterial, firDepth, placedFir } from "../utils/fir";
import { GeometryBucket, m4, paint } from "../utils/geometry";
import { mulberry32 } from "../utils/random";
import { WorldCanvas, type WorldProps } from "../WorldCanvas";
import { coneLights, FairyLights, Firs, glowMaterial, rolling, scatterFirs, SnowGround, stringLights, type FairyLight } from "./kit";

/*
 * Cosy Cabin: a log cabin deep in the snowy woods, icicle lights along the
 * eaves, a great lit fir beside it and smoke curling from the chimney. At
 * the end the door swings open on a warm, firelit room.
 */

export const CABIN_CHAPTERS: ChapterSpan[] = [
  { id: "opening", start: 0, end: 12 },
  { id: "discovery", start: 12, end: 24 },
  { id: "exploration", start: 24, end: 38 },
  { id: "finale", start: 38, end: 48 },
];

const CABIN_LIGHTS: [number, number] = [6, 12];
const TREE_LIGHTS: [number, number] = [15, 21];
const DOOR_OPENS = 40;

const W = 4.6; // half width
const D = 4.2; // half depth
const WALL = 3.6;
const RIDGE = 6.7;
const BASE = 0.55;
const TREE = { x: -10.5, z: 2.5, h: 13, r: 4.6 };
const pathX = (z: number) => 1.2 + Math.sin(z * 0.12) * 1.6;

const roll = rolling(5);
function ground(x: number, z: number) {
  const clearing = THREE.MathUtils.smoothstep(Math.hypot(x + 3, z - 2), 14, 34);
  return roll(x, z) * clearing - 0.05;
}

const C = (x: number, y: number, z: number): [number, number, number] => [x, y, z];
const SHOTS: ShotList = {
  floor: (x, z) => ground(x, z),
  portraitDrop: 0.2,
  keyframes: [
    // Opening: through the trees, the cabin glowing in a clearing.
    { t: 0, pos: C(11, 9, 44), target: C(-1, 3, 0), fov: 38 },
    { t: 6, pos: C(5, 4.6, 31), target: C(-1, 3, 0), fov: 40 },
    { t: 12, pos: C(2.6, 2.3, 19), target: C(-1, 2.8, 0), fov: 42 },
    // Discovery: over to the big tree as its lights come on.
    { t: 18, pos: C(-4, 1.7, 13), target: C(TREE.x, 5, TREE.z), fov: 46 },
    { t: 24, pos: C(-15.5, 2.4, 10), target: C(TREE.x, 9, TREE.z), fov: 48 },
    // Exploration: round behind the tree, then along the porch.
    { t: 30, pos: C(-16, 6, -5), target: C(-2, 3, 1), fov: 46 },
    { t: 36, pos: C(8.5, 3.0, 11), target: C(0, 2.4, 3), fov: 46 },
    // Finale: at the steps as the door opens.
    { t: 42, pos: C(1.4, 2.0, 11), target: C(0, 2.0, D), fov: 46 },
    { t: 48, pos: C(1.5, 2.7, 16.5), target: C(-2, 3.4, 1.5), fov: 46 },
  ],
  orbit: {
    radius: Math.hypot(3.5, 15),
    height: 2.7,
    target: new THREE.Vector3(-2, 3.4, 1.5),
    startAngle: Math.atan2(3.5, 15),
    swing: 0.3,
    dragLimit: 0.5,
    speed: 0.05,
  },
};

const SKY = {
  zenith: "#0c1532",
  mid: "#22335f",
  horizon: "#33467a",
  glow: "#4e5d98",
  moon: 0,
  stars: 0.25,
  clouds: 1,
};

const WARM = ["#ffd38a", "#ffe6b0", "#ffc46a"];

export function CabinWorld(props: WorldProps) {
  return (
    <WorldCanvas {...props} shots={SHOTS} background={SKY.horizon} fogDensity={0.02} bloom={{ intensity: 1.0, threshold: 0.78 }}>
      {(quality) => <CabinScene quality={quality} />}
    </WorldCanvas>
  );
}

function CabinScene({ quality }: { quality: QualitySettings }) {
  const firs = useMemo(
    () =>
      scatterFirs({
        count: quality.tier === "high" ? 320 : 190,
        seed: 21,
        center: [-2, 0],
        radius: [15, 150],
        ground,
        keepClear: (x, z) =>
          (Math.abs(x) < W + 6 && z > -D - 6 && z < D + 9) ||
          Math.hypot(x - TREE.x, z - TREE.z) < 8 ||
          (z > 4 && z < 50 && Math.abs(x - pathX(z)) < 4.5) ||
          SHOTS.keyframes.some((k) => Math.hypot(k.pos[0] - x, k.pos[2] - z) < 5.5),
      }),
    [quality.tier],
  );
  return (
    <>
      <Sky look={SKY} />
      <CabinLighting quality={quality} />
      <SnowGround
        size={360}
        segments={quality.tier === "high" ? 180 : 110}
        height={ground}
        tint={(x, z) => {
          // A trodden path up to the steps.
          if (z < D + 2.6 || z > 46) return null;
          const on = 1 - THREE.MathUtils.smoothstep(Math.abs(x - pathX(z)), 0.5, 1.4);
          return on > 0 ? [0.86 - on * 0.16, 0.88 - on * 0.15, 0.95 - on * 0.1] : null;
        }}
      />
      <Cabin quality={quality} />
      <BigTree quality={quality} />
      <Firs spots={firs} nearShadows={45} snow={0.9} />
      <Smoke />
      <Snowfall count={Math.round(quality.snowCount * 0.85)} />
    </>
  );
}

function CabinLighting({ quality }: { quality: QualitySettings }) {
  const moon = useRef<THREE.DirectionalLight>(null);
  const porch = useRef<THREE.PointLight>(null);
  const door = useRef<THREE.PointLight>(null);
  const tree = useRef<THREE.PointLight>(null);
  const target = useMemo(() => new THREE.Object3D(), []);
  useEffect(() => {
    if (moon.current) moon.current.target = target;
  }, [target]);
  useFrame(() => {
    const t = worldUniforms.uSeq.value;
    const e = worldUniforms.uTime.value;
    const fire = 0.9 + 0.06 * Math.sin(e * 7.3) + 0.04 * Math.sin(e * 13.1);
    const cabin = t <= 0 ? 0.3 : THREE.MathUtils.smoothstep(t, CABIN_LIGHTS[0], CABIN_LIGHTS[1]);
    const lit = t <= 0 ? 0 : THREE.MathUtils.smoothstep(t, TREE_LIGHTS[0], TREE_LIGHTS[1]);
    const open = t <= 0 ? 0 : THREE.MathUtils.smoothstep(t, DOOR_OPENS, DOOR_OPENS + 3);
    if (porch.current) porch.current.intensity = (8 + 22 * cabin) * fire;
    if (door.current) door.current.intensity = 60 * open * fire;
    if (tree.current) tree.current.intensity = 4 + 18 * lit;
  });
  return (
    <>
      <hemisphereLight args={["#7d92dc", "#1e2340", 0.75]} />
      <primitive object={target} position={[-3, 0, 0]} />
      <directionalLight
        ref={moon}
        color="#9fb2f0"
        intensity={0.55}
        position={[-30, 40, -25]}
        castShadow={quality.shadows}
        shadow-mapSize={[quality.shadowMapSize, quality.shadowMapSize]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
        shadow-camera-near={5}
        shadow-camera-far={120}
        shadow-camera-left={-30}
        shadow-camera-right={30}
        shadow-camera-top={30}
        shadow-camera-bottom={-30}
      />
      <pointLight ref={porch} color="#ffa552" position={[0, 2.2, D + 2.2]} distance={16} decay={1.6} />
      <pointLight ref={door} color="#ff9c48" position={[0, 1.6, D + 1.2]} distance={14} decay={1.6} />
      <pointLight ref={tree} color="#ffbe6e" position={[TREE.x + 2, 4, TREE.z + 4]} distance={22} decay={1.6} />
    </>
  );
}

/* ------------------------------------------------------------------------ */

const LOG = "#6b4429";
const LOG_DARK = "#4e301d";
const STONE = "#6d6a72";

function Cabin({ quality }: { quality: QualitySettings }) {
  const built = useMemo(() => {
    const b = new GeometryBucket();
    const lights: FairyLight[] = [];
    const glows: GlowSpec[] = [];
    const pools: { x: number; y: number; z: number; radius: number; color: string; strength?: number }[] = [];
    const rng = mulberry32(8);
    const R = 0.21;

    // Stone footing.
    b.add("stone", paint(new THREE.BoxGeometry(W * 2 + 0.4, BASE, D * 2 + 0.4), STONE), m4(0, BASE / 2, 0));

    // Log walls: front/back logs run along x, sides along z; corners overhang.
    const rows = Math.round(WALL / (R * 2));
    for (let i = 0; i < rows; i++) {
      const y = BASE + R + i * R * 2;
      const shade = i % 2 ? LOG : LOG_DARK;
      for (const s of [-1, 1]) {
        const lx = new THREE.CylinderGeometry(R, R, W * 2 + 0.8, 10);
        lx.rotateZ(Math.PI / 2);
        b.add("wood", paint(lx, shade, 0.12, rng), m4(0, y + (s > 0 ? 0 : R), s * D));
        const lz = new THREE.CylinderGeometry(R, R, D * 2 + 0.8, 10);
        lz.rotateX(Math.PI / 2);
        b.add("wood", paint(lz, i % 2 ? LOG_DARK : LOG, 0.12, rng), m4(s * W, y + R, 0));
      }
    }
    // Gable ends: logs shortening toward the ridge.
    const gableRows = Math.round((RIDGE - WALL - BASE) / (R * 2));
    for (let i = 0; i < gableRows; i++) {
      const y = BASE + WALL + R + i * R * 2;
      const half = W * (1 - (y - BASE - WALL) / (RIDGE - BASE - WALL + 0.3));
      for (const s of [-1, 1]) {
        const l = new THREE.CylinderGeometry(R, R, Math.max(0.3, half * 2), 10);
        l.rotateZ(Math.PI / 2);
        b.add("wood", paint(l, i % 2 ? LOG : LOG_DARK, 0.12, rng), m4(0, y, s * D));
      }
    }

    // Roof: two slabs with a thick, rounded quilt of snow.
    const slope = Math.atan2(RIDGE - WALL - BASE, W);
    const run = Math.hypot(W, RIDGE - WALL - BASE) + 1.1;
    for (const s of [-1, 1]) {
      const cx = (s * (W + 0.9)) / 2;
      const cy = (RIDGE + WALL + BASE) / 2 + 0.05;
      const tilt = m4(cx, cy, 0, 0, 0, -s * slope);
      b.add("wood", paint(new THREE.BoxGeometry(run, 0.22, D * 2 + 1.6), LOG_DARK), tilt);
      b.add("snow", paint(new THREE.BoxGeometry(run + 0.1, 0.55, D * 2 + 1.7), "#ffffff"), tilt.clone().multiply(m4(0, 0.36, 0)));
      // Rounded eave and front lip.
      const eave = new THREE.CylinderGeometry(0.3, 0.3, D * 2 + 1.7, 12);
      eave.rotateX(Math.PI / 2);
      b.add("snow", paint(eave, "#ffffff"), tilt.clone().multiply(m4((s * run) / 2 - s * 0.02, 0.32, 0)));
      for (const f of [-1, 1]) {
        const lip = new THREE.CylinderGeometry(0.29, 0.29, run + 0.1, 12);
        lip.rotateZ(Math.PI / 2);
        b.add("snow", paint(lip, "#ffffff"), tilt.clone().multiply(m4(0, 0.32, f * (D + 0.85))));
      }
      // Icicles hanging from the eave.
      for (let z = -D - 0.7; z <= D + 0.7; z += 0.28 + rng() * 0.2) {
        const len = 0.2 + Math.pow(rng(), 2) * 0.8;
        const ic = new THREE.ConeGeometry(0.05 + rng() * 0.03, len, 6);
        ic.rotateX(Math.PI);
        const ex = s * (W + 0.95);
        b.add("ice", paint(ic, "#dfeeff"), m4(ex, BASE + WALL - 0.05 - len / 2 - (W + 0.95 - W) * Math.tan(slope), z));
      }
      // Icicle lights along the side eaves.
      const ey = BASE + WALL - 0.28;
      for (let z = -D - 0.7; z <= D + 0.7; z += 0.3) {
        const ex = s * (W + 0.98);
        const drop = Math.floor(rng() * 4);
        for (let k = 0; k <= drop; k++) lights.push({ position: [ex, ey - k * 0.16, z], color: "#fff1d6", order: 0.2 + rng() * 0.6 });
      }
    }
    // Icicle lights along the front gable, dripping down.
    const gz = D + 0.95;
    for (const s of [-1, 1]) {
      const top = new THREE.Vector3(0, RIDGE + 0.55, gz);
      const end = new THREE.Vector3(s * (W + 0.95), BASE + WALL - 0.25, gz);
      const along = stringLights([top, end], 0.22, ["#fff1d6", "#ffe0a0"], [0, 0.4]);
      along.forEach((l, i) => {
        lights.push(l);
        const drop = (i * 7) % 5;
        for (let k = 1; k <= drop; k++) lights.push({ position: [l.position[0], l.position[1] - k * 0.15, l.position[2]], color: "#fff4e0", order: l.order + 0.02 });
      });
    }

    // Chimney (brick) through the right slope.
    b.add("brick", paint(new THREE.BoxGeometry(1.1, 4.2, 1.1), "#7a3328"), m4(2.6, RIDGE - 0.2, -1.6));
    b.add("stone", paint(new THREE.BoxGeometry(1.3, 0.25, 1.3), STONE), m4(2.6, RIDGE + 1.95, -1.6));
    b.add("snow", paint(new THREE.BoxGeometry(1.35, 0.18, 1.35), "#ffffff"), m4(2.6, RIDGE + 2.12, -1.6));

    // Windows: warm panes with mullions and snowy sills.
    const pane = (x: number, y: number, w: number, h: number, z = D + R + 0.02) => {
      b.add("glow", paint(new THREE.PlaneGeometry(w, h), "#ffb15a"), m4(x, y, z));
      b.add("trim", paint(new THREE.BoxGeometry(w + 0.24, 0.12, 0.14), "#3b2416"), m4(x, y + h / 2 + 0.06, z + 0.04));
      b.add("trim", paint(new THREE.BoxGeometry(w + 0.24, 0.12, 0.14), "#3b2416"), m4(x, y - h / 2 - 0.06, z + 0.04));
      for (const k of [-0.5, 0, 0.5]) b.add("trim", paint(new THREE.BoxGeometry(0.08, h, 0.1), "#3b2416"), m4(x + k * w, y, z + 0.03));
      b.add("trim", paint(new THREE.BoxGeometry(w, 0.07, 0.08), "#3b2416"), m4(x, y, z + 0.03));
      b.add("snow", paint(new THREE.BoxGeometry(w + 0.3, 0.12, 0.3), "#ffffff"), m4(x, y - h / 2 - 0.18, z + 0.12));
      glows.push({ position: [x, y, z + 0.5], color: "#ffa14a", size: w * 2.6, flicker: 0.25, base: 0.5 });
      pools.push({ x, y: ground(x, z + 3) + 0.05, z: z + 3, radius: 3, color: "#ff9a40", strength: 0.35 });
    };
    pane(-2.7, BASE + 1.8, 1.4, 1.15);
    pane(2.7, BASE + 1.8, 1.4, 1.15);
    pane(0, BASE + WALL + 1.25, 1.1, 0.9);

    // Porch: deck, posts, railings with garland and lights, and steps.
    const deckY = BASE + 0.05;
    const pz0 = D + 0.2;
    const pz1 = D + 2.4;
    b.add("wood", paint(new THREE.BoxGeometry(W * 2 + 0.6, 0.18, pz1 - pz0), "#5a3a24"), m4(0, deckY, (pz0 + pz1) / 2));
    b.add("snow", paint(new THREE.BoxGeometry(W * 2 + 0.6, 0.06, 0.5), "#ffffff"), m4(0, deckY + 0.1, pz1 - 0.25));
    const posts = [-W - 0.2, -1.15, 1.15, W + 0.2];
    for (const x of posts) {
      b.add("wood", paint(new THREE.CylinderGeometry(0.11, 0.12, 1.25, 8), LOG), m4(x, deckY + 0.62, pz1 - 0.1));
      b.add("snow", paint(new THREE.SphereGeometry(0.16, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), "#ffffff"), m4(x, deckY + 1.25, pz1 - 0.1));
      // Red bows on the posts.
      const bow = new THREE.TorusGeometry(0.09, 0.035, 6, 12);
      b.add("red", paint(bow, "#b3172a"), m4(x - 0.08, deckY + 1.05, pz1 + 0.03, 0, 0, 0.7));
      b.add("red", paint(bow.clone(), "#b3172a"), m4(x + 0.08, deckY + 1.05, pz1 + 0.03, 0, 0, -0.7));
    }
    const rails: [number, number][] = [
      [-W - 0.2, -1.15],
      [1.15, W + 0.2],
    ];
    for (const [a, c] of rails) {
      const rl = new THREE.CylinderGeometry(0.06, 0.06, c - a, 8);
      rl.rotateZ(Math.PI / 2);
      b.add("wood", paint(rl, LOG), m4((a + c) / 2, deckY + 1.0, pz1 - 0.1));
      for (let x = a + 0.22; x < c - 0.1; x += 0.22) b.add("wood", paint(new THREE.BoxGeometry(0.06, 0.9, 0.06), LOG_DARK), m4(x, deckY + 0.5, pz1 - 0.1));
      // Evergreen garland draped along the rail.
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 20; i++) {
        const t = i / 20;
        pts.push(new THREE.Vector3(a + (c - a) * t, deckY + 1.02 - Math.sin(t * Math.PI * 2) ** 2 * 0.18, pz1 - 0.02));
      }
      b.add("garland", paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.09, 6), "#1f4a2a"));
      lights.push(...stringLights(pts, 0.16, WARM, [0.5, 0.6]));
    }
    for (let i = 0; i < 3; i++) {
      const z = pz1 + 0.3 + i * 0.35;
      b.add("wood", paint(new THREE.BoxGeometry(2.1, 0.16, 0.36), "#5a3a24"), m4(0, deckY - 0.18 - i * 0.18, z));
      b.add("snow", paint(new THREE.BoxGeometry(2.1, 0.05, 0.25), "#ffffff"), m4(0, deckY - 0.08 - i * 0.18, z - 0.03));
    }
    // Lanterns by the steps and along the path.
    for (const [x, z] of [[-1.5, pz1 + 1.2], [1.6, pz1 + 1.1], [pathX(12) - 1.1, 12], [pathX(17) + 1.2, 17]] as const) {
      const y = ground(x, z);
      b.add("iron", paint(new THREE.BoxGeometry(0.34, 0.5, 0.34), "#1c1a18"), m4(x, y + 0.25, z));
      b.add("glow", paint(new THREE.BoxGeometry(0.24, 0.34, 0.24), "#ffd08a"), m4(x, y + 0.27, z));
      glows.push({ position: [x, y + 0.3, z], color: "#ffa850", size: 2.4, flicker: 0.45, base: 0.9 });
      pools.push({ x, y: y + 0.03, z, radius: 1.8, color: "#ff9a40", strength: 0.6 });
    }

    return {
      wood: b.build("wood")!,
      stone: b.build("stone")!,
      brick: b.build("brick")!,
      snow: b.build("snow")!,
      ice: b.build("ice")!,
      glow: b.build("glow")!,
      trim: b.build("trim")!,
      red: b.build("red")!,
      garland: b.build("garland")!,
      iron: b.build("iron")!,
      lights: quality.tier === "high" ? lights : lights.filter((_, i) => i % 4 !== 3),
      glows,
      pools,
    };
  }, [quality.tier]);

  const mats = useMemo(
    () => ({
      wood: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }),
      stone: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }),
      snow: createSnowMaterial({ sparkle: 0.9 }),
      ice: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.75, emissive: "#30405a" }),
      glow: glowMaterial(2.3),
      red: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }),
      garland: applyWindSway(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), 0, 1),
      iron: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.4 }),
    }),
    [],
  );

  return (
    <group>
      <mesh geometry={built.wood} material={mats.wood} castShadow receiveShadow />
      <mesh geometry={built.stone} material={mats.stone} castShadow receiveShadow />
      <mesh geometry={built.brick} material={mats.stone} castShadow receiveShadow />
      <mesh geometry={built.snow} material={mats.snow} castShadow receiveShadow />
      <mesh geometry={built.ice} material={mats.ice} />
      <mesh geometry={built.glow} material={mats.glow} />
      <mesh geometry={built.trim} material={mats.wood} />
      <mesh geometry={built.red} material={mats.red} />
      <mesh geometry={built.garland} material={mats.garland} castShadow />
      <mesh geometry={built.iron} material={mats.iron} />
      <Door />
      <FairyLights lights={built.lights} size={0.13} intensity={3.2} window={CABIN_LIGHTS} base={0.1} twinkle={0.25} minPixels={2} />
      <GlowField glows={built.glows} intensity={1} />
      <LightPools pools={built.pools} />
    </group>
  );
}

/** The front door with its wreath; it swings open for the finale. */
function Door() {
  const built = useMemo(() => {
    const b = new GeometryBucket();
    const w = 1.1;
    const h = 2.15;
    // Built with the hinge at x = 0.
    b.add("wood", paint(new THREE.BoxGeometry(w, h, 0.1), "#5a3420"), m4(w / 2, h / 2, 0));
    for (let i = 0; i < 4; i++) b.add("wood", paint(new THREE.BoxGeometry(0.03, h - 0.1, 0.12), "#43261a"), m4(0.15 + i * 0.27, h / 2, 0.01));
    b.add("wood", paint(new THREE.BoxGeometry(w - 0.1, 0.12, 0.13), "#43261a"), m4(w / 2, h * 0.3, 0.02));
    b.add("brass", paint(new THREE.SphereGeometry(0.045, 8, 6), "#d9a84a"), m4(w - 0.13, h * 0.47, 0.08));
    // Wreath with berries and a red bow.
    const wreath = new THREE.TorusGeometry(0.27, 0.09, 10, 28);
    b.add("green", paint(wreath, "#1f4d2b"), m4(w / 2, h * 0.72, 0.1));
    const rng = mulberry32(2);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + rng() * 0.3;
      b.add("red", paint(new THREE.SphereGeometry(0.03, 6, 5), i % 3 ? "#c01a2c" : "#e2b04a"), m4(w / 2 + Math.cos(a) * 0.27, h * 0.72 + Math.sin(a) * 0.27, 0.19));
    }
    for (const s of [-1, 1]) {
      const loop = new THREE.TorusGeometry(0.07, 0.025, 6, 12);
      loop.scale(1.4, 1, 1);
      b.add("red", paint(loop, "#b3172a"), m4(w / 2 + s * 0.09, h * 0.72 - 0.25, 0.2, 0, 0, s * 0.3));
    }
    return { wood: b.build("wood")!, green: b.build("green")!, red: b.build("red")!, brass: b.build("brass")! };
  }, []);
  const mats = useMemo(
    () => ({
      wood: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }),
      green: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }),
      red: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }),
      brass: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.9 }),
      room: new THREE.MeshBasicMaterial({ map: roomTexture(), fog: true }),
    }),
    [],
  );
  const hinge = useRef<THREE.Group>(null);
  const room = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const t = worldUniforms.uSeq.value;
    const open = t <= 0 ? 0 : THREE.MathUtils.smoothstep(t, DOOR_OPENS, DOOR_OPENS + 2.8);
    if (hinge.current) hinge.current.rotation.y = -open * 1.75;
    if (room.current) (room.current.material as THREE.MeshBasicMaterial).color.setScalar(1.6).multiplyScalar(0.3 + 0.7 * open * (0.92 + 0.08 * Math.sin(worldUniforms.uTime.value * 9)));
  });
  const z = D + 0.24;
  return (
    <group>
      {/* The firelit room seen through the doorway. */}
      <mesh ref={room} position={[0, BASE + 1.075, z - 0.02]} material={mats.room}>
        <planeGeometry args={[1.1, 2.15]} />
      </mesh>
      <group ref={hinge} position={[-0.55, BASE, z]}>
        <mesh geometry={built.wood} material={mats.wood} castShadow />
        <mesh geometry={built.green} material={mats.green} />
        <mesh geometry={built.red} material={mats.red} />
        <mesh geometry={built.brass} material={mats.brass} />
      </group>
    </group>
  );
}

/** The firelit room glimpsed through the open door. */
function roomTexture() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 256;
  const g = c.getContext("2d")!;
  const wall = g.createRadialGradient(64, 190, 10, 64, 150, 170);
  wall.addColorStop(0, "#ffcf8a");
  wall.addColorStop(0.45, "#c9672c");
  wall.addColorStop(1, "#4a1d0c");
  g.fillStyle = wall;
  g.fillRect(0, 0, 128, 256);
  // Floorboards and a red rug.
  g.fillStyle = "#5a2a12";
  g.fillRect(0, 214, 128, 42);
  g.fillStyle = "#9c1f22";
  g.fillRect(14, 228, 100, 22);
  // Stone fireplace with a bright fire.
  g.fillStyle = "#6d4a3a";
  g.fillRect(30, 140, 68, 76);
  g.fillStyle = "#24120a";
  g.beginPath();
  g.moveTo(42, 214);
  g.lineTo(42, 175);
  g.quadraticCurveTo(64, 152, 86, 175);
  g.lineTo(86, 214);
  g.fill();
  const fire = g.createRadialGradient(64, 205, 2, 64, 200, 26);
  fire.addColorStop(0, "#fff6c8");
  fire.addColorStop(0.4, "#ffb440");
  fire.addColorStop(1, "rgba(255,90,20,0)");
  g.fillStyle = fire;
  g.fillRect(40, 170, 48, 46);
  // Mantel with stockings.
  g.fillStyle = "#3b2014";
  g.fillRect(24, 134, 80, 8);
  for (const [x, col] of [[38, "#b3172a"], [60, "#1f5a33"], [82, "#b3172a"]] as const) {
    g.fillStyle = col;
    g.fillRect(x, 142, 9, 16);
    g.fillRect(x, 154, 14, 7);
    g.fillStyle = "#f4ead8";
    g.fillRect(x - 1, 142, 11, 4);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** The big fir beside the cabin, lit from the bottom up, with a star. */
function BigTree({ quality }: { quality: QualitySettings }) {
  const built = useMemo(() => {
    const y = ground(TREE.x, TREE.z) - 0.2;
    const fir = placedFir({ height: TREE.h, radius: TREE.r, seed: 55, snow: 0.6, tint: "#e2e9dc", density: 1.4 }, TREE.x, y, TREE.z);
    const star = new THREE.Shape();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const r = i % 2 ? 0.18 : 0.75;
      if (i === 0) star.moveTo(Math.sin(a) * r, Math.cos(a) * r);
      else star.lineTo(Math.sin(a) * r, Math.cos(a) * r);
    }
    const sg = new THREE.ShapeGeometry(star);
    paint(sg, "#fff0c0");
    const lights = [
      ...coneLights({ x: TREE.x, y: y + 1.2, z: TREE.z, radius: TREE.r, height: TREE.h - 1, count: quality.tier === "high" ? 1100 : 650, colors: WARM, seed: 6, inset: 1.0 }),
    ];
    return { fir, star: sg, lights, y };
  }, [quality.tier]);
  const mats = useMemo(
    () => ({
      fir: createFirMaterial({ sway: 0.06, swayHeight: 12 }),
      star: glowMaterial(3.5),
    }),
    [],
  );
  const starRef = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const t = worldUniforms.uSeq.value;
    const lit = t <= 0 ? 0.25 : 0.25 + 0.75 * THREE.MathUtils.smoothstep(t, TREE_LIGHTS[1] - 1, TREE_LIGHTS[1] + 1);
    starRef.current?.scale.setScalar(lit);
  });
  const glows: GlowSpec[] = useMemo(() => [{ position: [TREE.x, built.y + TREE.h + 0.7, TREE.z], color: "#ffe0a0", size: 3.2, flicker: 0.05, base: 0.4 }], [built.y]);
  return (
    <group>
      <mesh geometry={built.fir} material={mats.fir} customDepthMaterial={firDepth(mats.fir)} castShadow receiveShadow />
      <mesh ref={starRef} geometry={built.star} material={mats.star} position={[TREE.x, built.y + TREE.h + 0.7, TREE.z]} />
      <FairyLights lights={built.lights} size={0.2} intensity={3.4} window={TREE_LIGHTS} base={0.03} twinkle={0.35} minPixels={2.2} />
      <GlowField glows={glows} />
    </group>
  );
}

/** Soft woodsmoke curling up from the chimney. */
function Smoke() {
  const { geometry, material } = useMemo(() => {
    const n = 60;
    const pos = new Float32Array(n * 3);
    const prm = new Float32Array(n);
    for (let i = 0; i < n; i++) prm[i] = i / n;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aPhase", new THREE.BufferAttribute(prm, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 5, 0), 10);
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: true,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uScale: { value: 800 } }]),
      vertexShader: /* glsl */ `
        #include <common>
        #include <fog_pars_vertex>
        uniform float uTime, uScale;
        attribute float aPhase;
        varying float vA;
        void main() {
          float k = fract(aPhase + uTime * 0.06);
          vec3 p = vec3(sin(k * 6.0 + aPhase * 20.0) * 0.4 * k + k * 1.8, k * 7.0, cos(k * 5.0 + aPhase * 13.0) * 0.3 * k);
          vA = smoothstep(0.0, 0.08, k) * (1.0 - k) * 0.32;
          vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          gl_PointSize = (0.7 + k * 2.6) * uScale / max(-mvPosition.z, 0.1);
          #include <fog_vertex>
        }
      `,
      fragmentShader: /* glsl */ `
        #include <common>
        #include <fog_pars_fragment>
        varying float vA;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          float a = exp(-d * d * 3.0) * (1.0 - smoothstep(0.8, 1.0, d)) * vA;
          gl_FragColor = vec4(vec3(0.62, 0.66, 0.78), a);
          #include <fog_fragment>
        }
      `,
    });
    m.uniforms.uTime = worldUniforms.uTime;
    return { geometry: g, material: m };
  }, []);
  return (
    <points
      geometry={geometry}
      material={material}
      position={[2.6, RIDGE + 2.1, -1.6]}
      frustumCulled={false}
      onBeforeRender={(r) => (material.uniforms.uScale.value = r.getDrawingBufferSize(new THREE.Vector2()).y * 0.9)}
    />
  );
}
