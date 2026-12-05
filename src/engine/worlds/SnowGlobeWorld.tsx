"use client";

import { Lightformer } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { ShotList } from "../camera/shots";
import type { CottageSpec } from "../layout";
import { applyWindSway, bindWorldUniforms, createSnowMaterial, createWindowMaterial, worldUniforms } from "../materials/shared";
import { ChristmasTree } from "../props/ChristmasTree";
import { buildCottage, type CottageOutputs } from "../props/cottage";
import { GlowField, LightPools, type GlowSpec } from "../scene/Glow";
import type { ChapterSpan } from "../timeline";
import { conifer, GeometryBucket, paint } from "../utils/geometry";
import { mulberry32 } from "../utils/random";
import { WorldCanvas, type WorldProps } from "../WorldCanvas";
import { GingerbreadScene, ReindeerScene, SnowmanScene, TreeScene } from "./globeScenes";

/*
 * A snow globe on a velvet table by candlelight. Inside the glass is a
 * miniature of the village, built with the same generators at 1:16 scale,
 * so it reads as a handcrafted keepsake of the larger world.
 */

const GROUND_Y = 0.92;
const GLOBE_R = 1.5;
const CENTER = new THREE.Vector3(0, GROUND_Y + 1.05, 0);
/** Interior scale: village metres → globe metres. */
const MINI = 0.06;

export const GLOBE_CHAPTERS: ChapterSpan[] = [
  { id: "opening", start: 0, end: 12 },
  { id: "discovery", start: 12, end: 24 },
  { id: "exploration", start: 24, end: 36 },
  { id: "finale", start: 36, end: 46 },
];

/** Moments the globe is shaken during the sequence. */
const SHAKES = [0.4, 12.5, 24.4, 36.4];

const C = CENTER;
const GLOBE_SHOTS: ShotList = {
  scale: 0.12,
  keyframes: [
    // Opening: across the table, candles and fairy lights around the globe.
    { t: 0, pos: [0.8, 2.3, 10.5], target: [0, 1.7, 0], fov: 30 },
    { t: 6, pos: [2.6, 2.4, 8], target: [0, 1.8, 0], fov: 30 },
    { t: 12, pos: [2.8, 2.1, 4.6], target: [0, 1.65, 0], fov: 32 },
    // Discovery: right up to the glass, looking into the little village.
    { t: 18, pos: [1.6, 1.8, 2.7], target: [0, 1.35, 0], fov: 36 },
    { t: 24, pos: [-0.9, 1.55, 2.3], target: [0.1, 1.3, 0], fov: 38 },
    // Exploration: around the globe at rooftop height.
    { t: 30, pos: [-2.35, 1.65, -0.2], target: [0, 1.35, 0], fov: 38 },
    { t: 36, pos: [-0.5, 2.4, -2.45], target: [0, 1.4, 0], fov: 38 },
    // Finale: back out to frame the whole keepsake.
    { t: 41, pos: [2.2, 3.0, 4.0], target: [0, 1.9, 0], fov: 36 },
    { t: 46, pos: [0.6, 2.5, 5.4], target: [C.x, C.y, C.z], fov: 36 },
  ],
  orbit: {
    radius: Math.hypot(0.6, 5.4),
    height: 2.5,
    target: CENTER.clone(),
    startAngle: Math.atan2(0.6, 5.4),
    swing: 0.5,
    dragLimit: 0.55,
    speed: 0.05,
  },
};

/** Shared shake state: the timeline and taps add energy, the snow spends it. */
const shake = {
  energy: 0.55,
  /** Each kick bumps this so the snow can scatter every flake once. */
  bursts: 0,
  burstStrength: 0,
  tilt: new THREE.Vector2(),
  tiltVel: new THREE.Vector2(),
  kick(strength = 1) {
    this.energy = Math.min(1.4, this.energy + strength);
    this.bursts++;
    this.burstStrength = strength;
    const a = Math.random() * Math.PI * 2;
    this.tiltVel.x += Math.cos(a) * 0.5 * strength;
    this.tiltVel.y += Math.sin(a) * 0.5 * strength;
  },
};

export function SnowGlobeWorld(props: WorldProps) {
  return (
    <WorldCanvas
      {...props}
      shots={GLOBE_SHOTS}
      background="#0c0810"
      fogDensity={0.035}
      environmentIntensity={0.7}
      bloom={{ intensity: 0.9, threshold: 0.8 }}
      environment={
        <>
          <color attach="background" args={["#120c12"]} />
          <Lightformer form="circle" intensity={8} color="#ffb060" position={[-3, 1.5, -1]} scale={1.2} />
          <Lightformer form="circle" intensity={6} color="#ffa04a" position={[3, 1.2, -1.5]} scale={1} />
          <Lightformer form="rect" intensity={1.6} color="#7f90d8" position={[-6, 6, 2]} scale={[3, 5, 1]} />
          <Lightformer form="rect" intensity={0.8} color="#ffd9a8" position={[0, 6, 6]} scale={[8, 2, 1]} />
        </>
      }
    >
      {(quality) => (
        <>
          <Room />
          <Candles />
          <ShakeDriver timeline={props.timeline} />
          <WobbleGroup>
            <GlobeBase />
            <group position={[0, GROUND_Y, 0]} scale={MINI}>
              <GlobeInterior variant={props.variant} />
            </group>
            <pointLight position={[0, GROUND_Y + 1.0, 0.5]} color="#ffc27a" intensity={0.9} distance={2.6} decay={2} />
            <GlobeSnow count={quality.tier === "high" ? 900 : 500} />
            <GlobeGlass />
          </WobbleGroup>
        </>
      )}
    </WorldCanvas>
  );
}

/* ------------------------------------------------------------------------ */

function GlobeInterior({ variant }: { variant?: string }) {
  switch (variant) {
    case "snowman":
      return <SnowmanScene />;
    case "reindeer":
      return <ReindeerScene />;
    case "gingerbread":
      return <GingerbreadScene />;
    case "tree":
      return <TreeScene />;
    default:
      return <MiniVillage />;
  }
}

function ShakeDriver({ timeline }: { timeline: WorldProps["timeline"] }) {
  const last = useRef(0);
  useEffect(() => {
    const down = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("button, input, select, textarea, a, [data-ui]")) return;
      if (!timeline.playing) return;
      shake.kick(0.7);
    };
    window.addEventListener("pointerdown", down, { passive: true });
    return () => window.removeEventListener("pointerdown", down);
  }, [timeline]);

  useFrame(() => {
    const t = timeline.playing ? timeline.time : 0;
    // A restart (replay) rewinds time; let the shakes fire again.
    if (t < last.current - 1) last.current = 0;
    for (const s of SHAKES) if (last.current < s && t >= s) shake.kick(1);
    last.current = t;
  });
  return null;
}

/** Rocks the globe on its base when shaken, like a weighted toy. */
function WobbleGroup({ children }: { children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, raw) => {
    const dt = Math.min(raw, 1 / 20);
    const { tilt, tiltVel } = shake;
    tiltVel.x += (-tilt.x * 38 - tiltVel.x * 4.5) * dt;
    tiltVel.y += (-tilt.y * 38 - tiltVel.y * 4.5) * dt;
    tilt.addScaledVector(tiltVel, dt);
    if (ref.current) {
      ref.current.rotation.x = tilt.x * 0.06;
      ref.current.rotation.z = tilt.y * 0.06;
    }
  });
  return <group ref={ref}>{children}</group>;
}

/* ------------------------------------------------------------------------ */

function Room() {
  const velvet = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: "#3a0c16",
        roughness: 0.95,
        sheen: 1,
        sheenRoughness: 0.45,
        sheenColor: new THREE.Color("#c0485a"),
      }),
    [],
  );

  const bokeh = useMemo(() => {
    // Out-of-focus fairy lights strung across the room behind the globe.
    const rng = mulberry32(77);
    const glows: GlowSpec[] = [];
    const strands = [
      { z: -9, y: 3.2, sag: 1.2, w: 16, n: 18 },
      { z: -13, y: 5.2, sag: 1.6, w: 24, n: 22 },
      { z: -6.5, y: 4.6, sag: 0.8, w: 10, n: 10 },
    ];
    for (const s of strands) {
      for (let i = 0; i < s.n; i++) {
        const k = i / (s.n - 1);
        const x = (k - 0.5) * s.w;
        const y = s.y - Math.sin(k * Math.PI) * s.sag + (rng() - 0.5) * 0.2;
        const warm = rng() > 0.18;
        glows.push({
          position: [x, y, s.z + (rng() - 0.5)],
          color: warm ? (rng() > 0.5 ? "#ffb35c" : "#ffd28a") : "#8fb0ff",
          size: 1.1 + rng() * 1.3,
          flicker: 0.08,
          base: 0.85,
        });
      }
    }
    // A fireplace glow, low and far to the left.
    glows.push({ position: [-9, 0.8, -8], color: "#ff7a2a", size: 9, flicker: 0.5, base: 1 });
    return glows;
  }, []);

  const ornaments = useMemo(
    () => [
      { p: [1.95, 0.2, 1.1], r: 0.2, c: "#a01828" },
      { p: [2.35, 0.16, 0.55], r: 0.16, c: "#d4a64a" },
      { p: [-2.0, 0.18, 1.5], r: 0.18, c: "#d4a64a" },
      { p: [-1.6, 0.14, 2.05], r: 0.14, c: "#2a5a44" },
    ],
    [],
  );

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow material={velvet}>
        <circleGeometry args={[30, 64]} />
      </mesh>
      {/* The far wall, barely there in the dark. */}
      <mesh position={[0, 6, -16]}>
        <planeGeometry args={[60, 20]} />
        <meshStandardMaterial color="#1a1016" roughness={1} />
      </mesh>
      <GlowField glows={bokeh} intensity={0.75} />
      {ornaments.map((o, i) => (
        <mesh key={i} position={o.p as [number, number, number]} castShadow>
          <sphereGeometry args={[o.r, 32, 16]} />
          <meshStandardMaterial color={o.c} metalness={1} roughness={0.18} envMapIntensity={1.4} />
        </mesh>
      ))}
      <PineSprigs />
      <hemisphereLight args={["#5a628f", "#1a0f10", 0.3]} />
      <directionalLight
        color="#9fb0ff"
        intensity={0.55}
        position={[-6, 9, -3]}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
      />
    </group>
  );
}

/** A few cut fir sprigs lying on the velvet around the globe. */
function PineSprigs() {
  const { geometry, material } = useMemo(() => {
    const rng = mulberry32(19);
    const parts: THREE.BufferGeometry[] = [];
    const sprigs = [
      [-2.5, 2.2, 0.6],
      [2.9, 1.3, -0.5],
      [-3.4, -0.9, 2.2],
      [3.6, -2.4, 1.1],
    ];
    for (const [x, z, rot] of sprigs) {
      const g = conifer({ height: 1.4, radius: 0.42, tiers: 4, rng, snow: 0.02, green: "#2a6a3e", branches: 7 });
      g.rotateZ(Math.PI / 2);
      g.rotateY(rot);
      g.translate(x, 0.22, z);
      parts.push(g);
    }
    return {
      geometry: mergeGeometries(parts, false),
      material: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }),
    };
  }, []);
  return <mesh geometry={geometry} material={material} castShadow receiveShadow />;
}

function Candles() {
  const lights = useRef<(THREE.PointLight | null)[]>([]);
  const candles = useMemo(
    () => [
      { x: -2.7, z: -1.3, h: 1.5, r: 0.2 },
      { x: -3.3, z: 0.3, h: 0.95, r: 0.22 },
      { x: 3.0, z: -1.7, h: 1.2, r: 0.2 },
    ],
    [],
  );
  const glows = useMemo<GlowSpec[]>(
    () =>
      candles.flatMap((c) => [
        { position: [c.x, c.h + 0.16, c.z], color: "#ffb25a", size: 1.4, flicker: 0.6, base: 1 },
        { position: [c.x, c.h + 0.14, c.z], color: "#fff0c8", size: 0.25, flicker: 0.3, base: 1 },
      ]),
    [candles],
  );
  useFrame(() => {
    const t = worldUniforms.uTime.value;
    lights.current.forEach((l, i) => {
      if (!l) return;
      l.intensity = 2.6 * (0.86 + 0.08 * Math.sin(t * 7.3 + i * 2) + 0.06 * Math.sin(t * 17.1 + i * 5));
    });
  });
  return (
    <group>
      {candles.map((c, i) => (
        <group key={i} position={[c.x, 0, c.z]}>
          <mesh position={[0, c.h / 2, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[c.r, c.r * 1.02, c.h, 28]} />
            <meshStandardMaterial color="#efe4d0" roughness={0.55} />
          </mesh>
          <mesh position={[0, c.h + 0.03, 0]}>
            <cylinderGeometry args={[0.008, 0.008, 0.06, 6]} />
            <meshBasicMaterial color="#1a1210" />
          </mesh>
          <mesh position={[0, c.h + 0.13, 0]} scale={[0.045, 0.11, 0.045]}>
            <sphereGeometry args={[1, 12, 10]} />
            <meshBasicMaterial color={new THREE.Color(4, 2.4, 0.9)} />
          </mesh>
          <pointLight
            ref={(l) => {
              lights.current[i] = l;
            }}
            position={[0, c.h + 0.25, 0]}
            color="#ffa851"
            intensity={2.6}
            decay={2}
          />
        </group>
      ))}
      <GlowField glows={glows} intensity={1.3} />
    </group>
  );
}

/* ------------------------------------------------------------------------ */

function GlobeBase() {
  const geometry = useMemo(() => {
    const pts = [
      [0, 0],
      [1.62, 0],
      [1.64, 0.06],
      [1.6, 0.13],
      [1.5, 0.18],
      [1.44, 0.3],
      [1.32, 0.48],
      [1.22, 0.64],
      [1.2, 0.74],
      [1.24, 0.8],
      [1.22, 0.86],
      [1.12, 0.88],
      // Recessed under the snow floor so it can't shadow it.
      [0, GROUND_Y - 0.09],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(pts, 96);
  }, []);
  return (
    <group>
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial color="#3d2416" roughness={0.32} metalness={0} envMapIntensity={1.1} />
      </mesh>
      <mesh position={[0, 0.79, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[1.25, 0.035, 12, 96]} />
        <meshStandardMaterial color="#d6a84e" metalness={1} roughness={0.22} envMapIntensity={1.6} />
      </mesh>
      <mesh position={[0, 0.15, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[1.56, 0.025, 10, 96]} />
        <meshStandardMaterial color="#d6a84e" metalness={1} roughness={0.25} envMapIntensity={1.6} />
      </mesh>
    </group>
  );
}

/** Village → miniature. Same cottage and tree generators as the big world. */
function MiniVillage() {
  const built = useMemo(() => {
    const bucket = new GeometryBucket({ glass: ["aPhase"] });
    const out: CottageOutputs = { glows: [], pools: [], chimneys: [] };
    const looks: Pick<CottageSpec, "wall" | "roof" | "trim" | "door" | "storeys">[] = [
      { wall: "#a8553f", roof: "#3d3b45", trim: "#f4efe6", door: "#1f4a36", storeys: 1 },
      { wall: "#efe3cf", roof: "#5b3a2e", trim: "#3d2b22", door: "#7a1f1f", storeys: 2 },
      { wall: "#d9c7a6", roof: "#4a3b3a", trim: "#efe6d8", door: "#22385a", storeys: 1 },
      { wall: "#8c5a3c", roof: "#5a4636", trim: "#f4efe6", door: "#8a2f1c", storeys: 1 },
    ];
    [35, 135, 215, 315].forEach((deg, i) => {
      const a = (deg * Math.PI) / 180;
      const look = looks[i];
      const two = look.storeys === 2;
      buildCottage(
        bucket,
        {
          x: Math.sin(a) * 11.2,
          z: Math.cos(a) * 11.2,
          rotation: a + Math.PI,
          width: 5.2,
          depth: 4.4,
          wallHeight: two ? 4.4 : 3,
          gableHeight: 2.5,
          seed: 300 + i * 17,
          ...look,
        },
        out,
      );
    });

    // Snowy ground: a flat village floor that rolls off at the glass.
    const disc = new THREE.CircleGeometry(1.07 / MINI, 72, 0, Math.PI * 2);
    disc.rotateX(-Math.PI / 2);
    const pos = disc.attributes.position;
    const rng = mulberry32(5);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const r = Math.hypot(x, z);
      const k = THREE.MathUtils.smoothstep(r, 13.5, 17.8);
      const wobble = Math.sin(x * 0.7) * Math.cos(z * 0.6) * 0.18 + (rng() - 0.5) * 0.05;
      pos.setY(i, wobble * (1 - k) - k * k * 1.2 + (1 - k) * 0.05);
    }
    disc.computeVertexNormals();
    const ground = paint(disc, "#ffffff");

    // Little firs around the edge, between the cottages.
    const trees: THREE.BufferGeometry[] = [];
    const trng = mulberry32(61);
    [0, 80, 100, 175, 190, 255, 280, 350].forEach((deg, i) => {
      const a = ((deg + (trng() - 0.5) * 10) * Math.PI) / 180;
      const r = 13.8 + trng() * 1.4;
      const h = 4.5 + trng() * 2.5;
      const g = conifer({ height: h, radius: h * 0.32, tiers: 4, rng: trng, snow: 0.3, green: "#1d4a2c", branches: 8 });
      const k = THREE.MathUtils.smoothstep(r, 13.5, 17.8);
      g.rotateY(i);
      g.translate(Math.sin(a) * r, -k * k * 1.2 - 0.1, Math.cos(a) * r);
      trees.push(g);
    });

    return {
      painted: bucket.build("painted")!,
      snow: bucket.build("snow")!,
      glass: bucket.build("glass")!,
      ice: bucket.build("ice"),
      ground,
      trees: mergeGeometries(trees, false),
      ...out,
    };
  }, []);

  const materials = useMemo(
    () => ({
      painted: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }),
      snow: createSnowMaterial({ sparkle: 0.6 }),
      glass: bindWorldUniforms(createWindowMaterial()),
      ice: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.1, transparent: true, opacity: 0.85 }),
      trees: applyWindSway(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), 0, 10),
    }),
    [],
  );

  return (
    <group>
      <mesh geometry={built.ground} material={materials.snow} receiveShadow />
      <mesh geometry={built.painted} material={materials.painted} castShadow receiveShadow />
      <mesh geometry={built.snow} material={materials.snow} castShadow receiveShadow />
      <mesh geometry={built.glass} material={materials.glass} />
      {built.ice && <mesh geometry={built.ice} material={materials.ice} />}
      <mesh geometry={built.trees} material={materials.trees} castShadow receiveShadow />
      <ChristmasTree />
      <GlowField glows={built.glows} intensity={1.1} />
      <LightPools pools={built.pools} />
    </group>
  );
}

/* ------------------------------------------------------------------------ */

/**
 * Flakes and gold glitter suspended in the globe. A tiny particle sim: the
 * shake's energy drives a swirl that lifts the flakes, which then drift
 * back down and settle on the village.
 */
function GlobeSnow({ count }: { count: number }) {
  const sim = useMemo(() => {
    const rng = mulberry32(31);
    const p = new Float32Array(count * 3);
    const v = new Float32Array(count * 3);
    const lift = new Float32Array(count);
    const params = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      // Start suspended throughout the globe.
      const r = Math.cbrt(rng()) * (GLOBE_R - 0.12);
      const th = rng() * Math.PI * 2;
      const ph = Math.acos(2 * rng() - 1);
      p.set([Math.sin(ph) * Math.cos(th) * r, Math.cos(ph) * r, Math.sin(ph) * Math.sin(th) * r], i * 3);
      lift[i] = 0.4 + rng() * 1.2;
      const glitter = rng() < 0.16 ? 1 : 0;
      params.set([glitter ? 0.018 + rng() * 0.01 : 0.014 + rng() * 0.02, glitter + rng() * 0.5], i * 2);
    }
    return { p, v, lift, params, burst: shake.bursts };
  }, [count]);

  const { geometry, material } = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(sim.p, 3));
    g.setAttribute("aParams", new THREE.BufferAttribute(sim.params, 2));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), GLOBE_R);
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uScale: { value: 1 }, uTime: worldUniforms.uTime },
      vertexShader: /* glsl */ `
        uniform float uScale;
        uniform float uTime;
        attribute vec2 aParams;
        varying float vGlitter;
        varying float vTwinkle;
        void main() {
          vGlitter = step(1.0, aParams.y);
          vTwinkle = 0.55 + 0.45 * sin(uTime * (3.0 + fract(aParams.y * 7.0) * 6.0) + aParams.y * 40.0);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = aParams.x * uScale / max(-mv.z, 0.05);
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vGlitter;
        varying float vTwinkle;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          float a = 1.0 - smoothstep(0.35, 1.0, d);
          if (a < 0.01) discard;
          vec3 snow = vec3(0.95, 0.96, 1.0);
          vec3 gold = vec3(1.6, 1.15, 0.5) * (0.4 + vTwinkle * 1.4);
          gl_FragColor = vec4(mix(snow, gold, vGlitter), a * mix(0.85, 1.0, vGlitter));
        }
      `,
    });
    return { geometry: g, material: m };
  }, [sim]);

  useFrame((_, raw) => {
    const dt = Math.min(raw, 1 / 20);
    const { p, v, lift } = sim;
    shake.energy *= Math.exp(-dt * 0.42);
    const e = shake.energy;
    const drag = Math.exp(-dt * 2.0);
    const burst = sim.burst !== shake.bursts;
    sim.burst = shake.bursts;
    const floorY = GROUND_Y - CENTER.y + 0.03;
    const maxR = GLOBE_R - 0.06;
    const t = worldUniforms.uTime.value;
    for (let i = 0; i < count; i++) {
      const ix = i * 3;
      let x = p[ix];
      let y = p[ix + 1];
      let z = p[ix + 2];
      // A fresh shake throws every flake towards a random spot anywhere in
      // the globe, weighted towards the top, so the snow fills the whole
      // dome and then drifts down through it, not just the bottom.
      if (burst) {
        const reach = Math.min(1, 0.45 + shake.burstStrength * 0.6);
        const th = Math.random() * Math.PI * 2;
        // Height: biased upwards (sqrt), from the floor to near the crown.
        const ty = floorY + 0.1 + Math.sqrt(Math.random()) * (maxR - 0.1 - floorY - 0.1);
        const ring = Math.sqrt(Math.max(0, maxR * maxR - ty * ty)) * Math.sqrt(Math.random()) * 0.95;
        const tx = Math.cos(th) * ring;
        const tz = Math.sin(th) * ring;
        // With drag k, a velocity of d*k travels d before it dies away.
        const k = 2.1;
        v[ix] = (tx - x) * k * reach + (Math.random() - 0.5) * 0.3;
        v[ix + 1] = (ty - y) * k * reach + 0.25;
        v[ix + 2] = (tz - z) * k * reach + (Math.random() - 0.5) * 0.3;
      }
      const rxz = Math.hypot(x, z) + 1e-4;
      // Swirl of the liquid, plus a smooth turbulence field that keeps the
      // flakes tumbling; both fade as the shake's energy is spent.
      const swirl = e * 0.8;
      const turb = e * 1.1 + 0.05;
      const fx = Math.sin(y * 3.1 + z * 2.3 + t * 0.7 + lift[i]);
      const fy = Math.sin(z * 2.9 + x * 2.1 + t * 0.6);
      const fz = Math.sin(x * 2.7 + y * 1.9 + t * 0.8 - lift[i]);
      v[ix] += ((-z / rxz) * swirl + fx * turb) * dt;
      v[ix + 2] += ((x / rxz) * swirl + fz * turb) * dt;
      // Gentle gravity: each flake has its own weight, so they fall at
      // different speeds and drift down over ten or fifteen seconds.
      v[ix + 1] += (fy * turb * 0.7 - (0.11 + lift[i] * 0.06)) * dt;
      v[ix] *= drag;
      v[ix + 1] *= drag;
      v[ix + 2] *= drag;
      x += v[ix] * dt;
      y += v[ix + 1] * dt;
      z += v[ix + 2] * dt;
      // Stay inside the glass.
      const r = Math.hypot(x, y, z);
      if (r > maxR) {
        const k = maxR / r;
        x *= k;
        y *= k;
        z *= k;
        const nx = x / maxR, ny = y / maxR, nz = z / maxR;
        const vn = v[ix] * nx + v[ix + 1] * ny + v[ix + 2] * nz;
        if (vn > 0) {
          // Bounce softly off the glass.
          v[ix] -= vn * 1.5 * nx;
          v[ix + 1] -= vn * 1.5 * ny;
          v[ix + 2] -= vn * 1.5 * nz;
        }
      }
      // Settle on the snowy floor.
      if (y < floorY) {
        y = floorY;
        if (v[ix + 1] < 0) {
          v[ix + 1] = 0;
          v[ix] *= 0.2;
          v[ix + 2] *= 0.2;
        }
      }
      p[ix] = x;
      p[ix + 1] = y;
      p[ix + 2] = z;
    }
    (geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  });

  return (
    <points
      geometry={geometry}
      material={material}
      position={CENTER}
      renderOrder={2}
      onBeforeRender={(renderer) => {
        material.uniforms.uScale.value = renderer.getDrawingBufferSize(tmpSize).y * 0.9;
      }}
    />
  );
}

const tmpSize = new THREE.Vector2();

/**
 * The glass: no refraction (too costly on phones), just what the eye reads
 * as glass: a fresnel rim, the window and candle reflections sliding over
 * the curve, and a faint inner wall from the back face.
 */
function GlobeGlass() {
  const make = (back: boolean) =>
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: back ? THREE.BackSide : THREE.FrontSide,
      uniforms: { uStrength: { value: back ? 0.25 : 1 } },
      vertexShader: /* glsl */ `
        varying vec3 vN;
        varying vec3 vV;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vN = normalize(normalMatrix * normal);
          vV = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uStrength;
        varying vec3 vN;
        varying vec3 vV;
        void main() {
          vec3 n = normalize(vN);
          if (!gl_FrontFacing) n = -n;
          float ndv = clamp(dot(n, vV), 0.0, 1.0);
          float fres = pow(1.0 - ndv, 3.0);
          vec3 r = reflect(-vV, n);
          // Soft-box window, upper left: a cool rounded highlight.
          vec3 wd = normalize(vec3(-0.5, 0.55, 0.65));
          float win = smoothstep(0.986, 0.996, dot(r, wd)) * (gl_FrontFacing ? 1.0 : 0.0);
          // Candles, low and warm on either side.
          float c1 = pow(max(dot(r, normalize(vec3(-0.75, 0.05, 0.3))), 0.0), 400.0);
          float c2 = pow(max(dot(r, normalize(vec3(0.7, 0.0, 0.25))), 0.0), 500.0);
          // A thin sheen across the crown.
          float top = pow(max(dot(r, vec3(0.0, 1.0, 0.0)), 0.0), 18.0) * 0.06;
          vec3 col = vec3(0.5, 0.58, 0.85) * fres * 0.22
                   + vec3(0.8, 0.86, 1.0) * win * 0.5
                   + vec3(1.4, 0.85, 0.42) * (c1 + c2) * 1.6
                   + vec3(0.9, 0.92, 1.0) * top;
          gl_FragColor = vec4(col * uStrength, 1.0);
        }
      `,
    });
  const front = useMemo(() => make(false), []);
  const back = useMemo(() => make(true), []);
  return (
    <group position={CENTER}>
      <mesh material={back} renderOrder={1}>
        <sphereGeometry args={[GLOBE_R, 96, 64]} />
      </mesh>
      <mesh material={front} renderOrder={3}>
        <sphereGeometry args={[GLOBE_R, 96, 64]} />
      </mesh>
    </group>
  );
}
