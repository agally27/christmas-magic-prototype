"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { ShotList } from "../camera/shots";
import { applyWindSway, createSnowMaterial, worldUniforms } from "../materials/shared";
import { InstancedTrees, type Placement } from "../props/PineForest";
import type { QualitySettings } from "../quality";
import { GlowField, type GlowSpec } from "../scene/Glow";
import { Sky } from "../scene/Sky";
import { Snowfall } from "../scene/Snowfall";
import type { ChapterSpan } from "../timeline";
import { conifer, GeometryBucket, m4, paint } from "../utils/geometry";
import { mulberry32 } from "../utils/random";
import { WorldCanvas, type WorldProps } from "../WorldCanvas";
import { coneLights, FairyLights, glowMaterial, Motes, SnowGround, type FairyLight } from "./kit";

/*
 * Firefly Forest: a snowy path through towering firs at dusk. Little trees
 * along the way light up just ahead of the camera, fireflies drift through
 * the trunks, and the path opens onto a clearing with one great tree.
 */

export const FOREST_CHAPTERS: ChapterSpan[] = [
  { id: "opening", start: 0, end: 12 },
  { id: "discovery", start: 12, end: 24 },
  { id: "exploration", start: 24, end: 38 },
  { id: "finale", start: 38, end: 48 },
];

const PATH_LIGHTS: [number, number] = [3, 30];
const TREE_LIGHTS: [number, number] = [33, 40];
const GREAT = { x: 0, z: -80, h: 21, r: 6.8 };

const pathX = (z: number) => 3.5 * Math.sin(z * 0.045);
function ground(x: number, z: number) {
  const off = Math.abs(x - pathX(z));
  const banks = THREE.MathUtils.smoothstep(off, 2.5, 8) * 0.6;
  return banks + Math.sin(x * 0.11 + 1) * Math.cos(z * 0.09) * 0.5 * THREE.MathUtils.smoothstep(off, 4, 14);
}

const C = (x: number, y: number, z: number): [number, number, number] => [x, y, z];
const P = (z: number, y: number, dx = 0) => C(pathX(z) + dx, y + ground(pathX(z) + dx, z), z);
const SHOTS: ShotList = {
  portraitDrop: 0.2,
  keyframes: [
    // Opening: low on the path, the forest dark and tall around us.
    { t: 0, pos: P(64, 1.5), target: P(34, 4), fov: 42 },
    { t: 6, pos: P(50, 1.7), target: P(28, 11), fov: 44 },
    { t: 12, pos: P(34, 2.0), target: P(4, 3.5), fov: 46 },
    // Discovery: the little trees light up as we pass.
    { t: 18, pos: P(17, 1.3, 1.6), target: P(-6, 2.6), fov: 46 },
    { t: 24, pos: P(0, 2.4), target: P(-34, 5), fov: 46 },
    // Exploration: rise among the trunks, toward the glow.
    { t: 30, pos: P(-20, 7, -2), target: C(0, 5, -66), fov: 46 },
    { t: 36, pos: C(7, 5, -50), target: C(GREAT.x, 9, GREAT.z), fov: 46 },
    // Finale: in the clearing, framing the great tree.
    { t: 42, pos: C(-4, 3.6, -57), target: C(GREAT.x, 10, GREAT.z), fov: 48 },
    { t: 48, pos: C(2, 3.0, -56), target: C(GREAT.x, 10, GREAT.z), fov: 48 },
  ],
  orbit: {
    radius: Math.hypot(2, GREAT.z + 56),
    height: 3.0,
    target: new THREE.Vector3(GREAT.x, 10, GREAT.z),
    startAngle: Math.atan2(2, -56 - GREAT.z),
    swing: 0.3,
    dragLimit: 0.5,
    speed: 0.05,
  },
};

const SKY = {
  zenith: "#0b0a14",
  mid: "#2b1d24",
  horizon: "#4c3328",
  glow: "#ff9c55",
  glowDir: new THREE.Vector3(0, 0, -1),
  moon: 0,
  stars: 0.5,
  clouds: 0.25,
};

const WARM = ["#ffc66b", "#ffb04a", "#ffe0a0", "#ffd27f"];

export function FireflyForestWorld(props: WorldProps) {
  return (
    <WorldCanvas {...props} shots={SHOTS} background={SKY.horizon} fogDensity={0.017} bloom={{ intensity: 1.1, threshold: 0.75 }}>
      {(quality) => <ForestScene quality={quality} />}
    </WorldCanvas>
  );
}

function ForestScene({ quality }: { quality: QualitySettings }) {
  return (
    <>
      <Sky look={SKY} />
      <ForestLighting quality={quality} />
      <SnowGround
        size={420}
        segments={quality.tier === "high" ? 200 : 120}
        center={[0, -30]}
        height={ground}
        tint={(x, z) => {
          const on = 1 - THREE.MathUtils.smoothstep(Math.abs(x - pathX(z)), 1.4, 2.6);
          return on > 0 && z > GREAT.z + 14 ? [0.86, 0.8 - on * 0.06, 0.74 - on * 0.1] : [0.86, 0.86, 0.92];
        }}
      />
      <TallForest quality={quality} />
      <PathTrees quality={quality} />
      <GreatTree quality={quality} />
      <Motes
        count={quality.tier === "high" ? 1500 : 800}
        center={[0, 0, -10]}
        extent={[44, 13, 170]}
        colors={WARM}
        size={[0.08, 0.36]}
        rise={0.1}
        wander={0.9}
        intensity={3}
        seed={5}
        fadeIn={[2, 12]}
      />
      <Snowfall count={Math.round(quality.snowCount * 0.18)} />
    </>
  );
}

function ForestLighting({ quality }: { quality: QualitySettings }) {
  const sun = useRef<THREE.DirectionalLight>(null);
  const tree = useRef<THREE.PointLight>(null);
  const target = useMemo(() => new THREE.Object3D(), []);
  useEffect(() => {
    if (sun.current) sun.current.target = target;
  }, [target]);
  useFrame(() => {
    const t = worldUniforms.uSeq.value;
    const on = t <= 0 ? 0 : THREE.MathUtils.smoothstep(t, TREE_LIGHTS[0], TREE_LIGHTS[1]);
    if (tree.current) tree.current.intensity = (10 + 70 * on) * (0.96 + 0.04 * Math.sin(worldUniforms.uTime.value * 3));
  });
  return (
    <>
      <hemisphereLight args={["#8a6a62", "#1a1210", 0.55]} />
      <primitive object={target} position={[0, 0, -10]} />
      {/* A low sun at the far end of the path: trunks cast long shadows toward us. */}
      <directionalLight
        ref={sun}
        color="#ffb373"
        intensity={1.5}
        position={[6, 14, -160]}
        castShadow={quality.shadows}
        shadow-mapSize={[quality.shadowMapSize, quality.shadowMapSize]}
        shadow-bias={-0.0005}
        shadow-normalBias={0.05}
        shadow-camera-near={10}
        shadow-camera-far={300}
        shadow-camera-left={-40}
        shadow-camera-right={40}
        shadow-camera-top={90}
        shadow-camera-bottom={-90}
      />
      <pointLight ref={tree} color="#ffb35a" position={[GREAT.x, 8, GREAT.z + 7]} distance={45} decay={1.6} />
      <GlowField glows={[{ position: [0, 10, -175], color: "#ffb46a", size: 120, flicker: 0, base: 1 }, { position: [0, 6, -170], color: "#fff0d0", size: 35, flicker: 0, base: 1 }]} intensity={1.3} />
    </>
  );
}

/* ------------------------------------------------------------------------ */

/** A tall fir with a bare lower trunk, as in old forest. */
function tallFir(seed: number, height: number) {
  const rng = mulberry32(seed);
  const crown = conifer({ height: height * 0.62, radius: height * 0.12, tiers: 8, rng, snow: 0.35, green: "#14281b", branches: 9 });
  crown.translate(0, height * 0.38, 0);
  const trunk = paint(new THREE.CylinderGeometry(0.28, 0.55, height * 0.75, 9), "#2a1d17");
  trunk.translate(0, height * 0.375, 0);
  const prep = [trunk.toNonIndexed(), crown].map((g) => {
    for (const k of Object.keys(g.attributes)) if (!["position", "normal", "color"].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals();
    return g;
  });
  return mergeGeometries(prep, false);
}

function keepClear(x: number, z: number, margin: number) {
  if (Math.abs(x - pathX(z)) < margin) return true;
  if (Math.hypot(x - GREAT.x, z - GREAT.z) < 17) return true;
  return SHOTS.keyframes.some((k) => Math.hypot(k.pos[0] - x, k.pos[2] - z) < 4.5);
}

function TallForest({ quality }: { quality: QualitySettings }) {
  const { spots, wrapped } = useMemo(() => {
    const rng = mulberry32(31);
    const out: Placement[][] = [[], []];
    const wrapped: FairyLight[] = [];
    const count = quality.tier === "high" ? 420 : 240;
    let tries = 0;
    let placed = 0;
    while (placed < count && tries++ < count * 30) {
      const z = 80 - rng() * 230;
      const x = pathX(z) + (rng() < 0.5 ? -1 : 1) * (5 + Math.pow(rng(), 1.3) * 55);
      if (keepClear(x, z, 5)) continue;
      const p = { x, y: ground(x, z) - 0.2, z, scale: 0.85 + rng() * 0.45, rot: rng() * 6 };
      out[placed % 2].push(p);
      placed++;
      // The trunks nearest the path are wrapped in spirals of lights.
      const off = Math.abs(x - pathX(z));
      if (off < 11 && z < 50 && z > GREAT.z && rng() < 0.6) {
        const turns = 7 + rng() * 4;
        const top = 5 + rng() * 4;
        for (let i = 0; i < 70; i++) {
          const k = i / 70;
          const a = k * turns * Math.PI * 2;
          const r = (0.6 - k * 0.12) * p.scale;
          wrapped.push({
            position: [x + Math.cos(a) * r, p.y + 0.3 + k * top, z + Math.sin(a) * r],
            color: WARM[i % WARM.length],
            order: THREE.MathUtils.clamp((62 - z) / 150, 0, 1),
          });
        }
      }
    }
    return { spots: out, wrapped };
  }, [quality.tier]);
  const geometries = useMemo(() => [tallFir(3, 28), tallFir(8, 34)], []);
  const material = useMemo(
    () => applyWindSway(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, envMapIntensity: 0.4 }), 0.08, 30),
    [],
  );
  return (
    <group>
      {geometries.map((g, i) => (
        <InstancedTrees key={i} geometry={g} material={material} items={spots[i]} shadows />
      ))}
      <FairyLights lights={wrapped} size={0.2} intensity={3.6} minPixels={2} window={PATH_LIGHTS} base={0.05} twinkle={0.4} />
    </group>
  );
}

/** Small firs and snowy mounds along the path, dressed in warm lights. */
function PathTrees({ quality }: { quality: QualitySettings }) {
  const built = useMemo(() => {
    const rng = mulberry32(77);
    const trees: THREE.BufferGeometry[] = [];
    const mounds = new GeometryBucket();
    const lights: FairyLight[] = [];
    const glows: GlowSpec[] = [];
    const density = quality.tier === "high" ? 1 : 0.6;
    for (let z = 58; z > GREAT.z + 18; z -= 5 + rng() * 5) {
      const side = rng() < 0.5 ? -1 : 1;
      const x = pathX(z) + side * (3.5 + rng() * 6);
      if (SHOTS.keyframes.some((k) => Math.hypot(k.pos[0] - x, k.pos[2] - z) < 3)) continue;
      const h = 3.5 + rng() * 5;
      const r = h * 0.34;
      const y = ground(x, z) - 0.1;
      const g = conifer({ height: h, radius: r, tiers: 5, rng, snow: 0.6, green: "#183522", branches: 8 });
      g.translate(x, y, z);
      trees.push(g);
      const order = THREE.MathUtils.clamp((62 - z) / 150, 0, 1);
      lights.push(...coneLights({ x, y: y + h * 0.15, z, radius: r * 0.95, height: h * 0.85, count: Math.round(h * r * 18 * density), colors: WARM, seed: Math.round(z * 10), order: [order, order + 0.02], inset: 1.02 }));
      glows.push({ position: [x, y + h * 0.45, z], color: "#ffa64d", size: h * 1.4, flicker: 0.2, base: 0.15 });
      // A glowing mound of snow-covered undergrowth opposite.
      const mx = pathX(z) - side * (3.2 + rng() * 3);
      const mz = z + (rng() - 0.5) * 3;
      const my = ground(mx, mz);
      const mr = 1 + rng() * 1.4;
      const mound = new THREE.SphereGeometry(mr, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2);
      mound.scale(1.5, 0.6, 1);
      mounds.add("snow", paint(mound, "#ffffff"), m4(mx, my - 0.1, mz, 0, rng() * 3, 0));
      for (let i = 0; i < 40 * density; i++) {
        const a = rng() * Math.PI * 2;
        const u = Math.sqrt(rng());
        const lx = Math.cos(a) * mr * 1.5 * u;
        const lz = Math.sin(a) * mr * u;
        lights.push({ position: [mx + lx, my - 0.05 + Math.sqrt(Math.max(0, 1 - u * u)) * mr * 0.6, mz + lz], color: WARM[i % 4], order: order + 0.01 });
      }
    }
    return { trees: mergeGeometries(trees, false), mounds: mounds.build("snow")!, lights, glows };
  }, [quality.tier]);
  const treeMat = useMemo(() => applyWindSway(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), 0.05, 8), []);
  const snow = useMemo(() => createSnowMaterial({ sparkle: 0.9 }), []);
  return (
    <group>
      <mesh geometry={built.trees} material={treeMat} castShadow receiveShadow />
      <mesh geometry={built.mounds} material={snow} receiveShadow />
      <FairyLights lights={built.lights} size={0.2} intensity={3.6} minPixels={2} window={PATH_LIGHTS} base={0.04} twinkle={0.45} />
      <GlowField glows={built.glows} intensity={0.9} />
    </group>
  );
}

/** The great tree in the clearing, lit from the bottom up for the finale. */
function GreatTree({ quality }: { quality: QualitySettings }) {
  const built = useMemo(() => {
    const b = new GeometryBucket();
    const glows: GlowSpec[] = [];
    const y = ground(GREAT.x, GREAT.z) - 0.2;
    const fir = conifer({ height: GREAT.h, radius: GREAT.r, tiers: 10, rng: mulberry32(19), snow: 0.4, green: "#1a3a24", branches: 12 });
    fir.translate(GREAT.x, y, GREAT.z);
    // Star.
    const star = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const r = i % 2 ? 0.45 : 1.1;
      if (i === 0) star.moveTo(Math.sin(a) * r, Math.cos(a) * r);
      else star.lineTo(Math.sin(a) * r, Math.cos(a) * r);
    }
    star.closePath();
    const sg = new THREE.ExtrudeGeometry(star, { depth: 0.25, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 1 });
    sg.translate(0, 0, -0.12);
    b.add("glow", paint(sg, "#ffd77a"), m4(GREAT.x, y + GREAT.h + 0.9, GREAT.z));
    glows.push({ position: [GREAT.x, y + GREAT.h + 0.9, GREAT.z], color: "#ffcf75", size: 9, flicker: 0.05, base: 0.25 });
    glows.push({ position: [GREAT.x, y + GREAT.h * 0.35, GREAT.z], color: "#ff9d45", size: 26, flicker: 0.1, base: 0.05 });
    // Lanterns ringing the clearing.
    const rng = mulberry32(4);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3;
      const lx = GREAT.x + Math.sin(a) * 11;
      const lz = GREAT.z + Math.cos(a) * 11;
      if (lz > GREAT.z + 8 && Math.abs(lx) < 4) continue;
      const ly = ground(lx, lz);
      b.add("iron", paint(new THREE.BoxGeometry(0.5, 0.7, 0.5), "#1d1a18"), m4(lx, ly + 0.35, lz, 0, rng(), 0));
      b.add("glow", paint(new THREE.BoxGeometry(0.36, 0.5, 0.36), "#ffcf87"), m4(lx, ly + 0.38, lz, 0, rng(), 0));
      glows.push({ position: [lx, ly + 0.4, lz], color: "#ffa850", size: 3, flicker: 0.4, base: 0.9 });
    }
    const lights = [
      ...coneLights({ x: GREAT.x, y: y + 1.6, z: GREAT.z, radius: GREAT.r, height: GREAT.h - 1.2, count: quality.tier === "high" ? 1800 : 1000, colors: WARM, seed: 3, inset: 1.0 }),
      ...coneLights({ x: GREAT.x, y: y + 1.6, z: GREAT.z, radius: GREAT.r * 1.02, height: GREAT.h - 1.2, count: 420, colors: ["#fff1cf"], seed: 4, inset: 1.02, spiral: 9 }),
    ];
    return { fir, glow: b.build("glow")!, iron: b.build("iron")!, glows, lights };
  }, [quality.tier]);
  const mats = useMemo(
    () => ({
      fir: applyWindSway(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), 0.05, 20),
      glow: glowMaterial(2.6),
      iron: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.4 }),
    }),
    [],
  );
  return (
    <group>
      <mesh geometry={built.fir} material={mats.fir} castShadow receiveShadow />
      <mesh geometry={built.glow} material={mats.glow} />
      <mesh geometry={built.iron} material={mats.iron} />
      <FairyLights lights={built.lights} size={0.24} intensity={3.4} minPixels={2.2} window={TREE_LIGHTS} base={0.02} twinkle={0.4} />
      <GlowField glows={built.glows} intensity={1} />
    </group>
  );
}
