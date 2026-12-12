"use client";

import { MeshReflectorMaterial } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { ShotList } from "../camera/shots";
import { bindWorldUniforms, createSnowMaterial, createWindowMaterial, worldUniforms } from "../materials/shared";
import { buildRig, type Outfit, type Rig } from "../props/Skaters";
import type { QualitySettings } from "../quality";
import { GlowField, LightPools, type GlowSpec } from "../scene/Glow";
import { Sky } from "../scene/Sky";
import { Snowfall } from "../scene/Snowfall";
import type { ChapterSpan } from "../timeline";
import { createFirMaterial, firDepth, placedFir } from "../utils/fir";
import { GeometryBucket, m4, paint, setFloatAttribute } from "../utils/geometry";
import { mulberry32, range } from "../utils/random";
import { iceTexture } from "../utils/textures";
import { WorldCanvas, type WorldProps } from "../WorldCanvas";
import { coneLights, FairyLights, Firs, glowMaterial, scatterFirs, SnowGround, stringLights, type FairyLight } from "./kit";

/*
 * Meet on the Ice: a town-square ice rink on a snowy night, a great lit
 * tree at the far end and strings of lights overhead. Two strangers, each
 * skating alone, nearly collide; she wobbles, he catches her hands, they
 * twirl, skate hand in hand, and end face to face beneath the tree.
 */

export const RINK_CHAPTERS: ChapterSpan[] = [
  { id: "opening", start: 0, end: 12 },
  { id: "discovery", start: 12, end: 24 },
  { id: "exploration", start: 24, end: 38 },
  { id: "finale", start: 38, end: 48 },
];

const CANOPY_LIGHTS: [number, number] = [4, 11];
const TREE_LIGHTS: [number, number] = [33, 40];

/** Rink: a rounded rectangle centred on the origin. */
const RINK = { hx: 15, hz: 8.5, r: 4, ice: 0.06, boards: 1.05 };
const TREE = { x: 0, z: -15, h: 15, r: 5 };
const MEET = { x: 0, z: 5.2 };

function ground(x: number, z: number) {
  const d = Math.hypot(x, (z + 3) * 1.15);
  return THREE.MathUtils.smoothstep(d, 40, 70) * (Math.sin(x * 0.05 + 1) * Math.cos(z * 0.04) * 1.6 + 0.6) - 0.02;
}

const C = (x: number, y: number, z: number): [number, number, number] => [x, y, z];
const SHOTS: ShotList = {
  floor: (x, z) => ground(x, z),
  portraitDrop: 0.3,
  keyframes: [
    // Opening: high over the square, the rink and the tree below.
    { t: 0, pos: C(0, 17, 44), target: C(0, 3, -6), fov: 40 },
    { t: 6, pos: C(7, 9, 29), target: C(0, 2.5, -4), fov: 42 },
    // Down onto the ice: two skaters on their own loops.
    { t: 11, pos: C(-3, 4.2, 18), target: C(-1, 1.2, 2), fov: 42 },
    // Discovery: the near miss, the catch, the twirl.
    { t: 15, pos: C(-1, 2.2, 11.8), target: C(-0.2, 1.1, 5), fov: 40 },
    { t: 18, pos: C(-0.2, 1.75, 9.3), target: C(0, 1.35, 5.2), fov: 38 },
    { t: 21.5, pos: C(2.6, 2.1, 9.8), target: C(0.4, 1.2, 4.8), fov: 40 },
    // Exploration: round the rink with them, past the tree and the lights.
    { t: 25, pos: C(10, 4.2, 12.5), target: C(5, 1.2, 1), fov: 44 },
    { t: 29, pos: C(15.5, 4.5, -3), target: C(0, 1.6, -4), fov: 46 },
    { t: 33, pos: C(-2, 7.5, 13), target: C(-2, 2, -2), fov: 46 },
    { t: 36.5, pos: C(-11.5, 3, 2.5), target: C(-1, 1.6, -4), fov: 44 },
    // Finale: they come to a stop beneath the tree.
    { t: 40, pos: C(-1.8, 2, 2.4), target: C(0, 1.6, -6), fov: 40 },
    { t: 44, pos: C(0.2, 1.8, -0.6), target: C(0, 1.7, -6.1), fov: 40 },
    { t: 48, pos: C(0, 2.6, 3.4), target: C(0, 3.4, -7.4), fov: 44 },
  ],
  orbit: {
    radius: 10.8,
    height: 2.6,
    target: new THREE.Vector3(0, 3.4, -7.4),
    startAngle: 0,
    swing: 0.28,
    dragLimit: 0.5,
    speed: 0.05,
  },
};

const SKY = {
  zenith: "#0a1330",
  mid: "#1d2c58",
  horizon: "#2e3f72",
  glow: "#55578e",
  moon: 0.6,
  stars: 0.6,
  clouds: 0.5,
};

const WARM = ["#ffd38a", "#ffe6b0", "#ffc46a"];
const FESTIVE = ["#ffd38a", "#ff6a5a", "#ffe6b0", "#8fd0ff", "#ffc46a", "#7fe39a"];

export function RinkWorld(props: WorldProps) {
  return (
    <WorldCanvas {...props} shots={SHOTS} background={SKY.horizon} fogDensity={0.012} bloom={{ intensity: 1.0, threshold: 0.78 }}>
      {(quality) => <RinkScene quality={quality} />}
    </WorldCanvas>
  );
}

function RinkScene({ quality }: { quality: QualitySettings }) {
  const firs = useMemo(
    () =>
      scatterFirs({
        count: quality.tier === "high" ? 160 : 90,
        seed: 31,
        center: [0, -3],
        radius: [42, 140],
        ground,
        keepClear: (x, z) => SHOTS.keyframes.some((k) => Math.hypot(k.pos[0] - x, k.pos[2] - z) < 6),
      }),
    [quality.tier],
  );
  return (
    <>
      <Sky look={SKY} />
      <RinkLighting quality={quality} />
      <SnowGround
        size={360}
        segments={quality.tier === "high" ? 160 : 100}
        height={ground}
        tint={(x, z) => {
          // Trodden paving round the rink.
          const d = rinkDistance(x, z);
          if (d > 7) return null;
          const k = 1 - THREE.MathUtils.smoothstep(d, 2, 7);
          return [0.9 - k * 0.2, 0.9 - k * 0.19, 0.96 - k * 0.14];
        }}
      />
      <Rink quality={quality} />
      <BigTree quality={quality} />
      <Canopy />
      <Square />
      <Firs spots={firs} nearShadows={20} snow={0.9} />
      <Couple />
      <Crowd count={quality.tier === "high" ? 6 : 4} />
      <Snowfall count={Math.round(quality.snowCount * 0.55)} />
    </>
  );
}

/** Signed-ish distance outside the rink's rounded rectangle (0 at the boards). */
function rinkDistance(x: number, z: number) {
  const qx = Math.abs(x) - (RINK.hx - RINK.r);
  const qz = Math.abs(z) - (RINK.hz - RINK.r);
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - RINK.r;
}

/** Points round the rink's rounded rectangle, inset by `inset`. */
function rinkOutline(inset = 0, perCorner = 10) {
  const pts: THREE.Vector2[] = [];
  const ax = RINK.hx - RINK.r;
  const az = RINK.hz - RINK.r;
  const r = RINK.r - inset;
  const corners: [number, number, number][] = [
    [ax, az, 0],
    [-ax, az, Math.PI / 2],
    [-ax, -az, Math.PI],
    [ax, -az, (3 * Math.PI) / 2],
  ];
  for (const [cx, cz, a0] of corners) {
    for (let i = 0; i <= perCorner; i++) {
      const a = a0 + (i / perCorner) * (Math.PI / 2);
      pts.push(new THREE.Vector2(cx + Math.cos(a) * r, cz + Math.sin(a) * r));
    }
  }
  return pts;
}

/* ------------------------------------------------------------------------ */

function RinkLighting({ quality }: { quality: QualitySettings }) {
  const moon = useRef<THREE.DirectionalLight>(null);
  const tree = useRef<THREE.PointLight>(null);
  const target = useMemo(() => new THREE.Object3D(), []);
  useEffect(() => {
    if (moon.current) moon.current.target = target;
  }, [target]);
  useFrame(() => {
    const t = worldUniforms.uSeq.value;
    const lit = t <= 0 ? 0.35 : 0.35 + 0.65 * THREE.MathUtils.smoothstep(t, TREE_LIGHTS[0], TREE_LIGHTS[1]);
    if (tree.current) tree.current.intensity = 26 * lit;
  });
  return (
    <>
      <hemisphereLight args={["#8095dc", "#262a48", 0.8]} />
      <primitive object={target} position={[0, 0, -2]} />
      <directionalLight
        ref={moon}
        color="#a8b8f0"
        intensity={0.5}
        position={[-25, 40, 20]}
        castShadow={quality.shadows}
        shadow-mapSize={[quality.shadowMapSize, quality.shadowMapSize]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
        shadow-camera-near={5}
        shadow-camera-far={120}
        shadow-camera-left={-28}
        shadow-camera-right={28}
        shadow-camera-top={28}
        shadow-camera-bottom={-28}
      />
      {/* Warm fill from the overhead strings, and the tree's glow on the far ice. */}
      <pointLight color="#ffb46a" position={[0, 6, 2]} intensity={30} distance={30} decay={1.4} />
      <pointLight ref={tree} color="#ffbe6e" position={[0, 4, TREE.z + 5]} distance={24} decay={1.5} />
    </>
  );
}

/* ------------------------------------------------------------------------ */

/** Ice, white boards with a red rail, and lamp posts round the edge. */
function Rink({ quality }: { quality: QualitySettings }) {
  const built = useMemo(() => {
    const outline = rinkOutline(0, 12);
    const shape = new THREE.Shape(outline);
    const ice = new THREE.ShapeGeometry(shape, 12);
    ice.rotateX(Math.PI / 2);
    const uv = ice.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.15, uv.getY(i) * 0.15);

    const b = new GeometryBucket({ glass: ["aPhase"] });
    const glows: GlowSpec[] = [];
    const pools: { x: number; y: number; z: number; radius: number; color: string; strength?: number }[] = [];
    // Boards: short segments round the outline, with a gap at the front gate.
    const n = outline.length;
    for (let i = 0; i < n; i++) {
      const a = outline[i];
      const c = outline[(i + 1) % n];
      const mid = new THREE.Vector2().addVectors(a, c).multiplyScalar(0.5);
      if (Math.abs(mid.x - 9) < 1 && mid.y > 0) continue; // gate
      const len = a.distanceTo(c) + 0.04;
      const rot = Math.atan2(c.x - a.x, c.y - a.y) + Math.PI / 2;
      b.add("boards", paint(new THREE.BoxGeometry(len, RINK.boards, 0.12), "#eef1f6"), m4(mid.x, RINK.boards / 2, mid.y, 0, rot, 0));
      b.add("rail", paint(new THREE.BoxGeometry(len, 0.08, 0.18), "#b3162a"), m4(mid.x, RINK.boards + 0.03, mid.y, 0, rot, 0));
      b.add("rail", paint(new THREE.BoxGeometry(len, 0.14, 0.13), "#2b3247"), m4(mid.x, 0.07, mid.y, 0, rot, 0));
      // Evergreen garland swags with red bows on every other board.
      if (i % 3 === 0) {
        const g = new THREE.TorusGeometry(len * 0.6, 0.07, 6, 12, Math.PI);
        b.add("garland", paint(g, "#1f4d2b"), m4(mid.x, RINK.boards - 0.08, mid.y, Math.PI, rot, 0).multiply(m4(0, 0, 0.08)));
      }
    }
    // Lamp posts round the rink.
    const lampAt: [number, number][] = [];
    for (const s of [-1, 1]) for (const x of [-10, 0, 10]) lampAt.push([x, s * (RINK.hz + 1.4)]);
    for (const s of [-1, 1]) lampAt.push([s * (RINK.hx + 1.4), 0]);
    lampAt.forEach(([x, z], i) => {
      if (x === 0) return; // the tree stands at the far end; keep the near side clear for the camera
      const iron = "#1c1b20";
      b.add("iron", paint(new THREE.CylinderGeometry(0.15, 0.2, 0.45, 8), iron), m4(x, 0.22, z));
      b.add("iron", paint(new THREE.CylinderGeometry(0.05, 0.07, 3.3, 8), iron), m4(x, 1.9, z));
      b.add("iron", paint(new THREE.ConeGeometry(0.28, 0.3, 6), iron), m4(x, 3.85, z));
      b.add("glass", setFloatAttribute(paint(new THREE.CylinderGeometry(0.2, 0.17, 0.46, 6, 1, true), "#f2c98a"), "aPhase", 0.3 + ((i * 0.37) % 0.6)), m4(x, 3.48, z));
      b.add("snow", paint(new THREE.SphereGeometry(0.27, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.45, 1), "#ffffff"), m4(x, 3.98, z));
      b.add("rail", paint(new THREE.TorusGeometry(0.1, 0.035, 6, 10), "#a3141f"), m4(x, 2.4, z + 0.06));
      glows.push({ position: [x, 3.48, z], color: "#ffb257", size: 3, flicker: 0.4 });
      glows.push({ position: [x, 3.48, z], color: "#fff0d0", size: 0.7, flicker: 0.2 });
      pools.push({ x, y: 0.02, z, radius: 4, color: "#ffa04d", strength: 0.38 });
    });
    return {
      ice,
      boards: b.build("boards")!,
      rail: b.build("rail")!,
      garland: b.build("garland")!,
      iron: b.build("iron")!,
      glass: b.build("glass")!,
      snow: b.build("snow")!,
      glows,
      pools,
    };
  }, []);
  const detail = useMemo(() => iceTexture(), []);
  const mats = useMemo(
    () => ({
      boards: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }),
      rail: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }),
      garland: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }),
      iron: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.4 }),
      snow: createSnowMaterial(),
      glass: (() => {
        const m = bindWorldUniforms(createWindowMaterial());
        m.uniforms.uIntensity.value = 3.2;
        m.uniforms.uCurtains.value = 0;
        m.side = THREE.DoubleSide;
        return m;
      })(),
    }),
    [],
  );
  return (
    <group>
      <mesh geometry={built.ice} position={[0, RINK.ice, 0]} receiveShadow>
        <MeshReflectorMaterial
          resolution={quality.reflectorResolution}
          blur={quality.reflectorBlur}
          mixBlur={0.8}
          mixStrength={3.2}
          mixContrast={1}
          mirror={0.75}
          depthScale={0}
          roughness={0.45}
          roughnessMap={detail}
          distortionMap={detail}
          distortion={0.06}
          metalness={0.35}
          color="#55688f"
          envMapIntensity={0.6}
        />
      </mesh>
      <mesh geometry={built.boards} material={mats.boards} castShadow receiveShadow />
      <mesh geometry={built.rail} material={mats.rail} castShadow />
      <mesh geometry={built.garland} material={mats.garland} />
      <mesh geometry={built.iron} material={mats.iron} castShadow />
      <mesh geometry={built.glass} material={mats.glass} />
      <mesh geometry={built.snow} material={mats.snow} />
      <GlowField glows={built.glows} />
      <LightPools pools={built.pools} />
    </group>
  );
}

/* ------------------------------------------------------------------------ */

/** The great tree at the far end: baubles, warm lights and a star. */
function BigTree({ quality }: { quality: QualitySettings }) {
  const built = useMemo(() => {
    const y = ground(TREE.x, TREE.z) - 0.2;
    const fir = placedFir({ height: TREE.h, radius: TREE.r, seed: 77, snow: 0.45, tint: "#e2e9dc", density: 1.5 }, TREE.x, y, TREE.z);
    const star = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const r = i % 2 ? 0.32 : 0.8;
      if (i === 0) star.moveTo(Math.sin(a) * r, Math.cos(a) * r);
      else star.lineTo(Math.sin(a) * r, Math.cos(a) * r);
    }
    const sg = new THREE.ExtrudeGeometry(star, { depth: 0.12, bevelEnabled: false });
    sg.translate(0, 0, -0.06);
    paint(sg, "#fff0c0");
    // Baubles near the surface of the cone, mostly on the side facing the rink.
    const b = new GeometryBucket();
    const rng = mulberry32(12);
    const COLORS = ["#b3162a", "#d6a640", "#e9e2d2", "#8e1b22", "#c9a24a"];
    for (let i = 0; i < 120; i++) {
      const k = 1 - Math.sqrt(rng());
      const a = rng() * Math.PI * 2;
      const r = TREE.r * (1 - k) * 0.86;
      const s = range(rng, 0.13, 0.22) * (1 - k * 0.4);
      b.add("bauble", paint(new THREE.SphereGeometry(1, 10, 8), COLORS[i % COLORS.length]), m4(TREE.x + Math.sin(a) * r, y + 1.4 + k * (TREE.h - 2.4), TREE.z + Math.cos(a) * r, 0, 0, 0, s));
    }
    // Presents round the foot.
    for (let i = 0; i < 9; i++) {
      const a = -1.2 + (i / 8) * 2.4 + rng() * 0.1;
      const r = TREE.r * 0.75 + rng() * 0.6;
      const w = range(rng, 0.5, 0.9);
      const h = range(rng, 0.4, 0.8);
      const px = TREE.x + Math.sin(a) * r;
      const pz = TREE.z + Math.cos(a) * r;
      const rot = rng() * 3;
      b.add("present", paint(new THREE.BoxGeometry(w, h, w), ["#8e1a24", "#1f4b35", "#d9cdb8", "#1d3557"][i % 4]), m4(px, h / 2, pz, 0, rot, 0));
      b.add("present", paint(new THREE.BoxGeometry(w + 0.02, h + 0.02, 0.1), "#e4c27a"), m4(px, h / 2, pz, 0, rot, 0));
      b.add("present", paint(new THREE.BoxGeometry(0.1, h + 0.02, w + 0.02), "#e4c27a"), m4(px, h / 2, pz, 0, rot, 0));
    }
    const lights = [
      ...coneLights({ x: TREE.x, y: y + 1.3, z: TREE.z, radius: TREE.r, height: TREE.h - 1.2, count: quality.tier === "high" ? 1300 : 750, colors: WARM, seed: 6, inset: 1.0 }),
    ];
    return { fir, star: sg, lights, y, bauble: b.build("bauble")!, present: b.build("present")! };
  }, [quality.tier]);
  const mats = useMemo(
    () => ({
      fir: createFirMaterial({ sway: 0.05, swayHeight: 14 }),
      star: glowMaterial(3.5),
      bauble: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, metalness: 0.7, envMapIntensity: 1.2 }),
      present: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }),
    }),
    [],
  );
  const starRef = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const t = worldUniforms.uSeq.value;
    const lit = t <= 0 ? 0.6 : 0.6 + 0.4 * THREE.MathUtils.smoothstep(t, TREE_LIGHTS[1] - 2, TREE_LIGHTS[1] + 1);
    if (starRef.current) {
      starRef.current.scale.setScalar(lit);
      starRef.current.rotation.y = Math.sin(worldUniforms.uTime.value * 0.4) * 0.3;
    }
  });
  const top = built.y + TREE.h + 0.6;
  const glows: GlowSpec[] = useMemo(() => [{ position: [TREE.x, top, TREE.z], color: "#ffe0a0", size: 4, flicker: 0.05, base: 0.5 }], [top]);
  return (
    <group>
      <mesh geometry={built.fir} material={mats.fir} customDepthMaterial={firDepth(mats.fir)} castShadow receiveShadow />
      <mesh geometry={built.bauble} material={mats.bauble} />
      <mesh geometry={built.present} material={mats.present} castShadow />
      <mesh ref={starRef} geometry={built.star} material={mats.star} position={[TREE.x, top, TREE.z]} />
      <FairyLights lights={built.lights} size={0.2} intensity={3.4} window={TREE_LIGHTS} base={0.35} twinkle={0.35} minPixels={2.2} />
      <GlowField glows={glows} />
    </group>
  );
}

/** Strings of lights from the treetop and between tall poles over the ice. */
function Canopy() {
  const built = useMemo(() => {
    const b = new GeometryBucket();
    const poles: THREE.Vector3[] = [];
    const H = 6.2;
    for (const s of [-1, 1]) {
      for (const x of [-RINK.hx - 0.6, -6.5, 6.5, RINK.hx + 0.6]) poles.push(new THREE.Vector3(x, H, s * (RINK.hz + 0.7)));
    }
    for (const p of poles) {
      b.add("pole", paint(new THREE.CylinderGeometry(0.07, 0.1, H, 8), "#1c1b20"), m4(p.x, H / 2, p.z));
      b.add("pole", paint(new THREE.SphereGeometry(0.12, 8, 6), "#c9a24a"), m4(p.x, H + 0.05, p.z));
    }
    const lights: FairyLight[] = [];
    const top = new THREE.Vector3(TREE.x, TREE.h - 1, TREE.z);
    // Radiating from the treetop to every pole...
    poles.forEach((p, i) => lights.push(...stringLights([top, p], 0.42, FESTIVE.slice(i % 3), [0.0, 0.7], 1.2)));
    // ...and criss-crossing between opposite poles.
    for (let i = 0; i < 4; i++) {
      lights.push(...stringLights([poles[i], poles[4 + (3 - i)]], 0.42, FESTIVE.slice((i + 2) % 4), [0.3, 1], 1.4));
      lights.push(...stringLights([poles[i], poles[4 + i]], 0.42, WARM, [0.3, 1], 1.6));
    }
    for (let i = 0; i < 3; i++) {
      lights.push(...stringLights([poles[i], poles[i + 1]], 0.38, WARM, [0.2, 0.9], 0.6));
      lights.push(...stringLights([poles[4 + i], poles[5 + i]], 0.38, WARM, [0.2, 0.9], 0.6));
    }
    return { pole: b.build("pole")!, lights };
  }, []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.4 }), []);
  return (
    <group>
      <mesh geometry={built.pole} material={mat} castShadow />
      <FairyLights lights={built.lights} size={0.16} intensity={3.4} window={CANOPY_LIGHTS} base={0.12} twinkle={0.3} minPixels={2} />
    </group>
  );
}

/* ------------------------------------------------------------------------ */

const FRONTS = ["#a8553f", "#e7d3b8", "#5d6f8a", "#8a2f35", "#d9c7a6", "#3f5b4a", "#b98a52", "#efe3cf", "#6c4a6e"];
const ROOFS = ["#3a3440", "#4a3a34", "#2f3a46", "#45383a"];

/** Tall gabled townhouses round the square, every window lit. */
function Square() {
  const built = useMemo(() => {
    const b = new GeometryBucket({ glass: ["aPhase"] });
    const glows: GlowSpec[] = [];
    const rng = mulberry32(5);
    let n = 0;
    // A crescent of houses behind the tree and down both sides.
    const rows: { from: [number, number]; to: [number, number] }[] = [
      { from: [-30, -27], to: [30, -27] },
      { from: [-31, -24], to: [-31, 14] },
      { from: [31, -24], to: [31, 14] },
    ];
    for (const row of rows) {
      const [x0, z0] = row.from;
      const [x1, z1] = row.to;
      const len = Math.hypot(x1 - x0, z1 - z0);
      const dir = new THREE.Vector2((x1 - x0) / len, (z1 - z0) / len);
      // Face the rink.
      const mx = (x0 + x1) / 2;
      const mz = (z0 + z1) / 2;
      let face = Math.atan2(-mx, -3 - mz);
      face = Math.round(face / (Math.PI / 2)) * (Math.PI / 2);
      let s = 0;
      while (s < len - 3) {
        const w = range(rng, 5, 7.5);
        const h = range(rng, 7, 11);
        const d = 7;
        const cx = x0 + dir.x * (s + w / 2);
        const cz = z0 + dir.y * (s + w / 2);
        s += w + 0.05;
        house(b, glows, cx, cz, face, w, d, h, FRONTS[n % FRONTS.length], ROOFS[n % ROOFS.length], rng);
        n++;
      }
    }
    return { wall: b.build("wall")!, roof: b.build("roof")!, snow: b.build("snow")!, trim: b.build("trim")!, glass: b.build("glass")!, glows };
  }, []);
  const mats = useMemo(
    () => ({
      wall: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }),
      roof: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }),
      trim: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }),
      snow: createSnowMaterial(),
      glass: bindWorldUniforms(createWindowMaterial()),
    }),
    [],
  );
  return (
    <group>
      <mesh geometry={built.wall} material={mats.wall} receiveShadow />
      <mesh geometry={built.roof} material={mats.roof} />
      <mesh geometry={built.trim} material={mats.trim} />
      <mesh geometry={built.snow} material={mats.snow} />
      <mesh geometry={built.glass} material={mats.glass} />
      <GlowField glows={built.glows} />
    </group>
  );
}

function house(b: GeometryBucket, glows: GlowSpec[], x: number, z: number, face: number, w: number, d: number, h: number, wall: string, roof: string, rng: () => number) {
  const W = m4(x, 0, z, 0, face, 0);
  const add = (key: string, g: THREE.BufferGeometry, local: THREE.Matrix4) => b.add(key, g, W.clone().multiply(local));
  add("wall", paint(new THREE.BoxGeometry(w, h + 1, d), wall, 0.05, rng), m4(0, (h - 1) / 2, 0));
  // Steep gable facing the square.
  const gh = w * 0.55;
  const prof = new THREE.Shape();
  prof.moveTo(-w / 2, 0);
  prof.lineTo(w / 2, 0);
  prof.lineTo(0, gh);
  prof.closePath();
  const gable = new THREE.ExtrudeGeometry(prof, { depth: d, bevelEnabled: false });
  gable.translate(0, h, -d / 2);
  add("wall", paint(gable, wall), m4());
  const slope = Math.atan2(gh, w / 2);
  const run = Math.hypot(w / 2, gh) + 0.4;
  for (const s of [-1, 1]) {
    const tilt = m4((s * w) / 4, h + gh / 2 + 0.1, 0, 0, 0, -s * slope);
    add("roof", paint(new THREE.BoxGeometry(run, 0.2, d + 0.5), roof), tilt);
    add("snow", paint(new THREE.BoxGeometry(run * 0.92, 0.32, d + 0.55), "#ffffff"), tilt.clone().multiply(m4(0, 0.24, 0)));
  }
  // Windows: rows of tall sashes, and a lit door.
  const floors = Math.floor((h - 2.5) / 2.6) + 1;
  const cols = w > 6.3 ? 3 : 2;
  for (let f = 0; f < floors; f++) {
    for (let c = 0; c < cols; c++) {
      const wx = (c - (cols - 1) / 2) * (w / cols);
      const wy = 3.6 + f * 2.6;
      if (f === 0 && c === Math.floor(cols / 2) && cols === 3) continue;
      const lit = rng() < 0.82;
      add("trim", paint(new THREE.BoxGeometry(1.15, 1.75, 0.12), "#efe8dc"), m4(wx, wy, d / 2 + 0.02));
      add("glass", setFloatAttribute(paint(new THREE.PlaneGeometry(0.95, 1.55), ["#b8323a", "#e9dcc0", "#2f5d46", "#c58a3a"][Math.floor(rng() * 4)]), "aPhase", lit ? 0.1 + rng() * 0.9 : -0.5), m4(wx, wy, d / 2 + 0.09));
      add("trim", paint(new THREE.BoxGeometry(1.3, 0.12, 0.3), "#ffffff"), m4(wx, wy - 0.9, d / 2 + 0.1));
    }
  }
  // Attic window in the gable.
  add("glass", setFloatAttribute(paint(new THREE.CircleGeometry(0.45, 16), "#e9dcc0"), "aPhase", rng() * 0.9 + 0.1), m4(0, h + gh * 0.4, d / 2 + 0.03));
  // Ground-floor door and a wreath.
  const dx = cols === 3 ? 0 : w * 0.25;
  add("trim", paint(new THREE.BoxGeometry(1.3, 2.4, 0.1), ["#7a1620", "#1f3a2c", "#1d3557"][Math.floor(rng() * 3)]), m4(dx, 1.2, d / 2 + 0.05));
  add("trim", paint(new THREE.TorusGeometry(0.3, 0.09, 6, 14), "#1f4d2b"), m4(dx, 1.75, d / 2 + 0.14));
  const p = new THREE.Vector3(dx, 2.7, d / 2 + 0.5).applyMatrix4(W);
  glows.push({ position: [p.x, p.y, p.z], color: "#ffb257", size: 2.2, flicker: 0.4, base: 0.4 });
}

/* ------------------------------------------------------------------------ */
/*  Skating                                                                 */
/* ------------------------------------------------------------------------ */

interface Gait {
  stride: number;
  lean: number;
  prevHeading: number;
}

/** Legs, hips and torso for a skater moving at `speed` (0 = standing glide). */
function stride(rig: Rig, g: Gait, speed: number, dt: number, t: number, seed: number, crouch = 0.06) {
  const push = THREE.MathUtils.smoothstep(speed, 0.3, 1.6) * (0.9 - 0.5 * THREE.MathUtils.smoothstep(Math.sin(t * 0.23 + seed * 2), 0.5, 0.95));
  g.stride += dt * (speed / 2.3) * Math.PI * (0.25 + push);
  const ph = g.stride;
  for (let i = 0; i < 2; i++) {
    const side = i === 0 ? -1 : 1;
    const phase = Math.sin(ph + (i === 0 ? 0 : Math.PI));
    const pushing = Math.max(0, phase) * push;
    const recovering = Math.max(0, -phase) * push;
    rig.hips[i].rotation.set(-0.3 + pushing * 0.55 - recovering * 0.12, side * pushing * 0.25, side * (0.05 + pushing * 0.42));
    rig.knees[i].rotation.set(0.4 + recovering * 0.75 - pushing * 0.25, 0, 0);
  }
  rig.pelvis.position.set(Math.sin(ph) * 0.06 * push, 0.98 - crouch - 0.025 * Math.cos(ph * 2) * push, 0);
  rig.pelvis.rotation.set(0, Math.sin(ph) * 0.08 * push, Math.sin(ph) * 0.07 * push);
  rig.chest.rotation.set(0.28 + Math.cos(ph * 2) * 0.03 * push, -Math.sin(ph) * 0.14 * push, 0);
  rig.head.rotation.set(-0.22, 0, 0);
  rig.scarfTail.rotation.x = 0.5 + speed * 0.12 + Math.sin(t * 6 + seed) * 0.12;
  return { ph, push };
}

/** Place a rig at x,z facing `heading`, leaning into turns. */
function place(rig: Rig, g: Gait, x: number, z: number, heading: number, speed: number, dt: number) {
  let dh = heading - g.prevHeading;
  dh = Math.atan2(Math.sin(dh), Math.cos(dh));
  g.prevHeading = heading;
  const yaw = dt > 0 ? dh / dt : 0;
  const target = THREE.MathUtils.clamp((speed * yaw) / 9.8, -0.28, 0.28);
  g.lean += (target - g.lean) * Math.min(1, dt * 3);
  rig.root.position.set(x, RINK.ice, z);
  rig.root.rotation.set(0, heading, 0, "YXZ");
  rig.root.rotateZ(-g.lean);
}

/* ---- The couple's choreography ---------------------------------------- */

interface Pose {
  x: number;
  z: number;
  h: number;
}

const ss = (a: number, b: number, x: number) => THREE.MathUtils.smoothstep(x, a, b);
const lerp = THREE.MathUtils.lerp;
const dirX = (a: number) => Math.sin(a);
const dirZ = (a: number) => Math.cos(a);
const angleLerp = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

/** Her solo loop (with the flow) and his (against it), until they meet. */
const LOOP_A = { cx: -4, cz: 0.8, a: 7, b: 4.4, w: -0.4 };
const LOOP_B = { cx: 3.6, cz: -0.8, a: 7, b: 5.0, w: 0.36 };
const APPROACH = 14.4;
const STOP = 16.5;
const HALF = 0.45;

function onLoop(L: typeof LOOP_A, t: number, phi0: number): Pose & { vx: number; vz: number } {
  const phi = phi0 + L.w * (t - APPROACH);
  const x = L.cx + Math.cos(phi) * L.a;
  const z = L.cz + Math.sin(phi) * L.b;
  const vx = -Math.sin(phi) * L.a * L.w;
  const vz = Math.cos(phi) * L.b * L.w;
  return { x, z, h: Math.atan2(vx, vz), vx, vz };
}

/** Cubic Hermite from (p0, v0) to (p1, v1) over duration T. */
function hermite(p0: number, v0: number, p1: number, v1: number, T: number, s: number) {
  const s2 = s * s;
  const s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s) * T * v0 + (-2 * s3 + 3 * s2) * p1 + (s3 - s2) * T * v1;
}

// Where each is when they break off their loops to head for the meeting point.
const PHI_A = Math.PI / 2 + 0.36;
const PHI_B = Math.PI / 2 - 0.05;

/** The pair's loop together: from the meeting point, one and a half laps, ending beneath the tree. */
const DUO = { cx: 0, cz: -0.4, a: 8, b: 5.6, t0: 21.6, t1: 39.6 };
const duoPhi = (t: number) => {
  const k = THREE.MathUtils.clamp((t - DUO.t0) / (DUO.t1 - DUO.t0), 0, 1);
  // Ease in over the first sixth, out over the last fifth, steady between.
  const a = 1 / 6;
  const b = 1 / 5;
  const v = 1 / (1 - a / 2 - b / 2);
  let s: number;
  if (k < a) s = (v * k * k) / (2 * a);
  else if (k > 1 - b) s = 1 - (v * (1 - k) * (1 - k)) / (2 * b);
  else s = v * (k - a / 2);
  return Math.PI / 2 - 3 * Math.PI * s;
};

function choreography(t: number): { a: Pose; b: Pose } {
  if (t < APPROACH) {
    return { a: onLoop(LOOP_A, t, PHI_A), b: onLoop(LOOP_B, t, PHI_B) };
  }
  if (t < STOP) {
    const s = (t - APPROACH) / (STOP - APPROACH);
    const T = STOP - APPROACH;
    const la = onLoop(LOOP_A, APPROACH, PHI_A);
    const lb = onLoop(LOOP_B, APPROACH, PHI_B);
    const ax = hermite(la.x, la.vx, MEET.x - HALF, 0, T, s);
    const az = hermite(la.z, la.vz, MEET.z, 0, T, s);
    const bx = hermite(lb.x, lb.vx, MEET.x + HALF, 0, T, s);
    const bz = hermite(lb.z, lb.vz, MEET.z, 0, T, s);
    // Heading follows travel, then settles facing each other.
    const s2 = Math.min(s + 0.02, 1);
    const ha = Math.atan2(hermite(la.x, la.vx, MEET.x - HALF, 0, T, s2) - ax, hermite(la.z, la.vz, MEET.z, 0, T, s2) - az);
    const hb = Math.atan2(hermite(lb.x, lb.vx, MEET.x + HALF, 0, T, s2) - bx, hermite(lb.z, lb.vz, MEET.z, 0, T, s2) - bz);
    const settle = ss(0.75, 1, s);
    return {
      a: { x: ax, z: az, h: angleLerp(ha, Math.PI / 2, settle) },
      b: { x: bx, z: bz, h: angleLerp(hb, -Math.PI / 2, settle) },
    };
  }
  // From here on they move as a pair: centre, axis from her to him, gap.
  let cx = MEET.x;
  let cz = MEET.z;
  let beta = Math.PI / 2; // her → him
  let ha: number;
  let hb: number;
  let gap = HALF * 2;
  if (t < 18.6) {
    ha = beta;
    hb = beta + Math.PI;
  } else if (t < DUO.t0) {
    // The twirl: a turn and a quarter, ending side by side.
    const k = ss(18.6, DUO.t0, t);
    beta = Math.PI / 2 - (5 * Math.PI * k) / 2;
    ha = beta;
    hb = beta + Math.PI;
  } else {
    const phi = duoPhi(t);
    const vphi = duoPhi(t + 0.02) - phi;
    cx = DUO.cx + Math.cos(phi) * DUO.a;
    cz = DUO.cz + Math.sin(phi) * DUO.b;
    const travel = Math.atan2(-Math.sin(phi) * DUO.a * vphi, Math.cos(phi) * DUO.b * vphi);
    const moving = Math.abs(vphi) > 1e-5;
    // At rest at the end, heading along the far boards (towards -x).
    const head = moving ? travel : -Math.PI / 2;
    beta = head - Math.PI / 2;
    // Turn from facing each other to side by side, then back again at the end.
    const open = ss(DUO.t0, DUO.t0 + 1.2, t) * (1 - ss(DUO.t1 - 1.2, DUO.t1 + 1.6, t));
    gap = lerp(HALF * 2, 0.78, open);
    if (t > DUO.t1 - 1.2) {
      // Pivot so they face each other across the tree's axis.
      const f = ss(DUO.t1 - 1.2, DUO.t1 + 1.6, t);
      beta = lerp(beta, -1.5 * Math.PI, f);
      ha = beta + (Math.PI / 2) * (1 - f);
      hb = beta + Math.PI / 2 + (Math.PI / 2) * f;
      // Lean in close.
      gap = lerp(gap, 0.66, ss(42.5, 45.5, t));
    } else {
      ha = beta + (Math.PI / 2) * open;
      hb = beta + Math.PI - (Math.PI / 2) * open;
    }
  }
  return {
    a: { x: cx - (dirX(beta) * gap) / 2, z: cz - (dirZ(beta) * gap) / 2, h: ha },
    b: { x: cx + (dirX(beta) * gap) / 2, z: cz + (dirZ(beta) * gap) / 2, h: hb },
  };
}

const HER: Outfit = { coat: "#efe6d6", legs: "#2a2a35", hat: "#b3162a", scarf: "#b3162a", skin: "#f1c7a5", hair: "#7a4424", long: true, boots: "#f4f2ec" };
const HIM: Outfit = { coat: "#1f2f4f", legs: "#22252c", hat: "#5b6470", scarf: "#9a1b28", skin: "#e0b08c", hair: "#2a1a12", long: false, boots: "#1a1a1d" };

function Couple() {
  const rigs = useMemo(() => ({ a: buildRig(HER, 0.95), b: buildRig(HIM, 1.04) }), []);
  const state = useRef({
    a: { stride: 0, lean: 0, prevHeading: 0, px: 0, pz: 0, v: 0 },
    b: { stride: 1.6, lean: 0, prevHeading: 0, px: 0, pz: 0, v: 0 },
    last: -1,
  });
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20);
    const seq = worldUniforms.uSeq.value;
    const e = worldUniforms.uTime.value;
    // Before the story starts they wait on their loops; afterwards they stay together.
    const t = seq <= 0 ? 0.001 : seq;
    const pose = choreography(t);
    const st = state.current;
    const jumped = Math.abs(t - st.last) > 0.5;
    st.last = t;
    for (const key of ["a", "b"] as const) {
      const rig = rigs[key];
      const g = st[key];
      const p = pose[key];
      // Speed from the choreography itself (stable even when frames stutter).
      const ahead = choreography(t + 0.05)[key];
      const speed = Math.hypot(ahead.x - p.x, ahead.z - p.z) / 0.05;
      g.v = jumped ? speed : g.v + (speed - g.v) * Math.min(1, dt * 6);
      if (jumped) g.prevHeading = p.h;
      place(rig, g, p.x, p.z, p.h, g.v, dt);
      stride(rig, g, g.v, dt, e, key === "a" ? 0.3 : 1.7, key === "a" ? 0.05 : 0.07);
      arms(rig, key, t, e, g.v);
    }
  });
  return (
    <group>
      <primitive object={rigs.a.root} />
      <primitive object={rigs.b.root} />
    </group>
  );
}

/** Arms and heads: solo swing, her wobble, his catch, hands held, the lean-in. */
function arms(rig: Rig, who: "a" | "b", t: number, e: number, speed: number) {
  const wobble = who === "a" ? ss(15.4, 15.8, t) * (1 - ss(16.3, 16.9, t)) : 0;
  const reach = who === "b" ? ss(15.6, 16.2, t) : ss(16.1, 16.5, t);
  const twirl = ss(18.6, 19.1, t) * (1 - ss(DUO.t0 - 0.2, DUO.t0 + 0.6, t));
  const sideBySide = ss(DUO.t0, DUO.t0 + 1.2, t) * (1 - ss(DUO.t1 - 1.2, DUO.t1 + 1, t));
  const finale = ss(DUO.t1 - 0.4, DUO.t1 + 1.6, t);
  for (let i = 0; i < 2; i++) {
    const side = i === 0 ? -1 : 1;
    const sh = rig.shoulders[i];
    const el = rig.elbows[i];
    const swing = Math.sin(e * 2.4 + (i ? 0 : Math.PI)) * Math.min(1, speed / 2);
    // Solo skating: easy swing, arms a little out.
    let sx = swing * 0.5;
    let sz = side * 0.24;
    let ex = -0.5;
    let ez = 0;
    // Both hands held, facing each other.
    const holdX = -0.95;
    const holdZ = -side * 0.12;
    const held = reach * (1 - sideBySide);
    sx = lerp(sx, holdX, held);
    sz = lerp(sz, holdZ, held);
    ex = lerp(ex, -0.35, held);
    // Twirling: arms straighter, leaning back against each other.
    sx = lerp(sx, -1.05, twirl);
    ex = lerp(ex, -0.1, twirl);
    // Side by side: the inner hands held, the outer arm free.
    const inner = who === "a" ? -1 : 1; // her right hand, his left
    if (sideBySide > 0) {
      const ix = side === inner ? -0.3 : swing * 0.45;
      const iz = side === inner ? side * 0.5 : side * 0.22;
      sx = lerp(sx, ix, sideBySide);
      sz = lerp(sz, iz, sideBySide);
      ex = lerp(ex, side === inner ? -0.15 : -0.5, sideBySide);
    }
    // Her wobble: arms windmilling.
    if (wobble > 0) {
      sx = lerp(sx, -0.6 + Math.sin(e * 11 + i * 2) * 0.9, wobble);
      sz = lerp(sz, side * (1.1 + Math.sin(e * 9 + i) * 0.4), wobble);
      ex = lerp(ex, -0.3, wobble);
    }
    sh.rotation.set(sx, 0, sz);
    el.rotation.set(ex, 0, ez);
  }
  // Torso and head beats.
  if (wobble > 0) {
    rig.chest.rotation.x = lerp(rig.chest.rotation.x, -0.25 + Math.sin(e * 8) * 0.12, wobble);
    rig.pelvis.rotation.z += Math.sin(e * 9) * 0.14 * wobble;
    rig.head.rotation.x = lerp(rig.head.rotation.x, 0.1, wobble);
  }
  // A laugh after the catch: heads bob, then look at each other.
  const laugh = ss(16.6, 17, t) * (1 - ss(18.2, 18.6, t));
  rig.head.rotation.x += Math.sin(e * 9) * 0.06 * laugh - 0.15 * laugh;
  rig.chest.rotation.x = lerp(rig.chest.rotation.x, 0.08, ss(16.4, 17, t) * (1 - ss(DUO.t0, DUO.t0 + 1, t)));
  if (twirl > 0) rig.chest.rotation.x = lerp(rig.chest.rotation.x, -0.12, twirl);
  // Side by side they glance at each other now and then.
  if (sideBySide > 0) rig.head.rotation.y = (who === "a" ? -1 : 1) * 0.5 * sideBySide * ss(0.2, 0.8, Math.sin(e * 0.7));
  // The finale: hands held low, leaning in until their foreheads meet.
  if (finale > 0) {
    const lean = ss(42.5, 45.5, t);
    rig.chest.rotation.x = lerp(rig.chest.rotation.x, 0.12 + 0.2 * lean, finale);
    rig.head.rotation.x = lerp(rig.head.rotation.x, -0.12 + 0.22 * lean - (who === "b" ? 0.05 : 0.12) * (1 - lean), finale);
    rig.head.rotation.y = lerp(rig.head.rotation.y, 0, finale);
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      rig.shoulders[i].rotation.set(lerp(rig.shoulders[i].rotation.x, -0.55, finale), 0, lerp(rig.shoulders[i].rotation.z, -side * 0.08, finale));
      rig.elbows[i].rotation.set(lerp(rig.elbows[i].rotation.x, -0.55, finale), 0, 0);
    }
  }
}

/* ---- Everyone else on the ice ----------------------------------------- */

const SKIN = ["#f1c7a5", "#d9a27e", "#a8704e", "#f3d2b8", "#7d4f35"];
const CROWD: { outfit: Outfit; scale: number; speed: number; phase: number; offset: number; pair?: boolean }[] = [
  { outfit: { coat: "#2f5a44", legs: "#33302d", hat: "#c9a24a", scarf: "#c9a24a", skin: SKIN[2], hair: "#2a1a12", long: true, boots: "#1a1a1d" }, scale: 1, speed: 2.6, phase: 0, offset: 0.35, pair: true },
  { outfit: { coat: "#6b4a2f", legs: "#2a2a35", hat: "#efe8dc", scarf: "#efe8dc", skin: SKIN[1], hair: "#4a2e1c", boots: "#2a1d15" }, scale: 1.03, speed: 2.6, phase: 0, offset: -0.35, pair: true },
  { outfit: { coat: "#d14b3c", legs: "#2b3a66", hat: "#f2f0ea", scarf: "#2b3a66", skin: SKIN[0], hair: "#c98d4a", long: true, boots: "#f2f0ea" }, scale: 0.62, speed: 2.1, phase: 2.2, offset: 0 },
  { outfit: { coat: "#3b2f4a", legs: "#1d1d22", hat: "#3b2f4a", scarf: "#d6b46a", skin: SKIN[3], hair: "#d8b27a", boots: "#1a1a1d" }, scale: 1, speed: 3.2, phase: 3.6, offset: 0 },
  { outfit: { coat: "#b04a6a", legs: "#26262e", hat: "#efe8dc", scarf: "#efe8dc", skin: SKIN[4], hair: "#1b1210", long: true, boots: "#f2f0ea" }, scale: 0.94, speed: 2.4, phase: 4.6, offset: 0 },
  { outfit: { coat: "#2c4f6e", legs: "#1d1d22", hat: "#d6b46a", scarf: "#a51d2d", skin: SKIN[2], hair: "#2a1a12", boots: "#1a1a1d" }, scale: 1.02, speed: 2.8, phase: 5.6, offset: 0 },
];
const OUTER = { a: 12.6, b: 7.2 };

function Crowd({ count }: { count: number }) {
  const skaters = useMemo(
    () =>
      CROWD.slice(0, count).map((d) => ({
        d,
        rig: buildRig(d.outfit, d.scale),
        gait: { stride: d.phase * 3, lean: 0, prevHeading: 0 } as Gait,
      })),
    [count],
  );
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20);
    const e = worldUniforms.uTime.value;
    for (const s of skaters) {
      const { d, rig, gait } = s;
      // Constant-ish speed round the outside, with the flow (anticlockwise from above the front).
      const per = 2 * Math.PI * Math.sqrt((OUTER.a ** 2 + OUTER.b ** 2) / 2);
      const phi = Math.PI / 2 - ((e * d.speed) / per) * Math.PI * 2 - d.phase;
      const tx = Math.sin(phi) * OUTER.a;
      const tz = -Math.cos(phi) * OUTER.b;
      const len = Math.hypot(tx, tz);
      const h = Math.atan2(tx / len, tz / len);
      const nx = tz / len;
      const nz = -tx / len;
      const x = Math.cos(phi) * OUTER.a + nx * d.offset;
      const z = Math.sin(phi) * OUTER.b + nz * d.offset;
      place(rig, gait, x, z, h, d.speed, dt);
      stride(rig, gait, d.speed, dt, e, d.phase, d.scale < 0.7 ? 0.04 : 0.06);
      for (let i = 0; i < 2; i++) {
        const side = i === 0 ? -1 : 1;
        const swing = Math.sin(gait.stride + (i ? 0 : Math.PI));
        if (d.pair && side === (d.offset > 0 ? -1 : 1)) {
          rig.shoulders[i].rotation.set(-0.3, 0, side * 0.55);
          rig.elbows[i].rotation.set(-0.15, 0, 0);
        } else {
          rig.shoulders[i].rotation.set(swing * 0.5, 0, side * 0.22);
          rig.elbows[i].rotation.set(-0.5, 0, 0);
        }
      }
      rig.head.rotation.y = Math.sin(e * 0.4 + d.phase) * 0.25;
    }
  });
  return (
    <group>
      {skaters.map((s, i) => (
        <primitive key={i} object={s.rig.root} />
      ))}
    </group>
  );
}
