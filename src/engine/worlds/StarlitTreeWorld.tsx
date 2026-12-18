"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { ShotList } from "../camera/shots";
import { worldUniforms } from "../materials/shared";
import { ChristmasTree, treeStarHeight } from "../props/ChristmasTree";
import type { QualitySettings } from "../quality";
import { Sky } from "../scene/Sky";
import { Snowfall } from "../scene/Snowfall";
import type { ChapterSpan } from "../timeline";
import { WorldCanvas, type WorldProps } from "../WorldCanvas";
import type { Placement } from "../props/PineForest";
import { mulberry32 } from "../utils/random";
import { ShootingStars } from "./GiftWorld";
import { FIR_VARIANTS, Firs, Motes, rolling, scatterFirs, SnowGround } from "./kit";

/*
 * The Starlit Tree: a great Christmas tree alone in a snowy clearing at
 * night. Its lights wake as we arrive, then the camera climbs the tree,
 * branch by branch, to the star, which bursts into light. From there we fly
 * up into the night sky, among the northern lights and shooting stars, and
 * swoop back down as, by magic, every tree in the forest lights up, one
 * after another, spreading out from the great tree.
 */

export const STARLIT_TREE_CHAPTERS: ChapterSpan[] = [
  { id: "opening", start: 0, end: 14 },
  { id: "discovery", start: 14, end: 28 },
  { id: "exploration", start: 28, end: 48 },
  { id: "interlude", start: 48, end: 76 },
  { id: "finale", start: 76, end: 92 },
];

const STAR_Y = treeStarHeight();
/** When the camera reaches the star and it flares. */
const STAR_AT = 45;
const SHOOTING = [53, 57, 60.5, 63.5, 66, 68.5, 70.5, 72.5, 74.5];
/** The magic leaves the great tree at this time and spreads outwards... */
const WAVE_AT = 78.5;
/** ...taking this many seconds per metre. */
const WAVE_PACE = 0.1;
/** Forest trees within this distance of the great tree light up. */
const WAVE_REACH = 115;
const waveTime = (d: number) => WAVE_AT + Math.max(0, d - 4) * WAVE_PACE;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => x * x * (3 - 2 * x);
const phase = (t: number, [a, b]: [number, number]) => (t <= 0 ? 0 : ease(clamp01((t - a) / (b - a))));
/** Northern lights: unfold once we look up, and stay for the message. */
const aurora = (t: number) => 1.25 * phase(t, [49, 58]) - 0.2 * phase(t, [78, 86]);

const roll = rolling(9);
function ground(x: number, z: number) {
  return roll(x, z) * THREE.MathUtils.smoothstep(Math.hypot(x, z), 9, 30);
}

const C = (x: number, y: number, z: number): [number, number, number] => [x, y, z];
const SHOTS: ShotList = {
  floor: (x, z) => ground(x, z),
  portraitDrop: 0.12,
  keyframes: [
    // Opening: through the snowy forest towards a dark tree in a clearing.
    { t: 0, pos: C(6, 9, 54), target: C(0, 8, 0), fov: 40 },
    { t: 7, pos: C(3, 5, 36), target: C(0, 7, 0), fov: 42 },
    { t: 14, pos: C(-2, 2.6, 21), target: C(0, 6.5, 0), fov: 44 },
    // Discovery: round the foot of the tree as its lights wake.
    { t: 20, pos: C(-11, 2.3, 11), target: C(0, 5, 0), fov: 46 },
    { t: 26, pos: C(-12.5, 4.5, -3), target: C(0, 7, 0), fov: 46 },
    // Exploration: climb the tree, branch by branch, to the star.
    { t: 32, pos: C(-6.5, 8, -8.5), target: C(0, 9, 0), fov: 46 },
    { t: 37, pos: C(5.5, 11.5, -6.5), target: C(0, 12, 0), fov: 46 },
    { t: 42, pos: C(5.5, 15, 4.5), target: C(0, 15.6, 0), fov: 44 },
    { t: 46, pos: C(1.4, STAR_Y - 0.2, 5.2), target: C(0, STAR_Y, 0), fov: 40 },
    // Interlude: lift off from the star and fly up into the night sky,
    // among the stars, the northern lights and the shooting stars.
    { t: 49.5, pos: C(1.2, STAR_Y + 4, 6.5), target: C(0, 40, -14), fov: 54 },
    { t: 54, pos: C(0, 31, 3.5), target: C(-6, 58, -42), fov: 60 },
    { t: 60, pos: C(-3, 46, -3), target: C(-26, 76, -72), fov: 62 },
    { t: 67, pos: C(2, 56, -9), target: C(26, 87, -82), fov: 62 },
    { t: 73, pos: C(0, 60, -11), target: C(0, 90, -92), fov: 60 },
    // Finale: swoop back down as the forest lights up around the tree.
    { t: 80, pos: C(8, 28, 40), target: C(0, 12, 0), fov: 50 },
    { t: 86, pos: C(3, 10, 31), target: C(0, 10, 0), fov: 46 },
    { t: 92, pos: C(1.5, 6, 34), target: C(0, 9.5, 0), fov: 44 },
  ],
  orbit: {
    radius: Math.hypot(1.5, 34),
    height: 6,
    target: new THREE.Vector3(0, 9.5, 0),
    startAngle: Math.atan2(1.5, 34),
    swing: 0.3,
    dragLimit: 0.45,
    speed: 0.04,
  },
};

const SKY = {
  zenith: "#040819",
  mid: "#0d1838",
  horizon: "#1a2852",
  glow: "#2b3c74",
  moon: 0,
  stars: 1.6,
  clouds: 0.12,
};

export function StarlitTreeWorld(props: WorldProps) {
  return (
    <WorldCanvas {...props} shots={SHOTS} background={SKY.horizon} fogDensity={0.014} bloom={{ intensity: 1.05, threshold: 0.78 }}>
      {(quality) => <StarlitScene quality={quality} />}
    </WorldCanvas>
  );
}

function StarlitScene({ quality }: { quality: QualitySettings }) {
  const firs = useMemo(
    () =>
      scatterFirs({
        count: quality.tier === "high" ? 300 : 180,
        seed: 31,
        center: [0, 0],
        radius: [15, 150],
        ground,
        keepClear: (x, z) =>
          Math.hypot(x, z) < 15 ||
          // The way in, so the tree shows from the start.
          (z > 0 && z < 70 && Math.abs(x - z * 0.08) < 7 + z * 0.12) ||
          SHOTS.keyframes.some((k) => Math.hypot(k.pos[0] - x, k.pos[2] - z) < 5),
        scale: [0.8, 1.5],
      }),
    [quality.tier],
  );
  return (
    <>
      <Sky look={SKY} auroraAt={aurora} />
      <StarlitLighting quality={quality} />
      <SnowGround size={360} segments={quality.tier === "high" ? 180 : 110} height={ground} sparkle={1.2} />
      <ChristmasTree calm detailed />
      <Firs spots={firs} nearShadows={40} snow={0.9} />
      <ForestLights firs={firs} nearShadows={40} />
      <MagicWave count={quality.tier === "high" ? 4200 : 2400} />
      <StarBurst />
      {/* Golden sparkles that drift up from the star once it flares. */}
      <Motes
        count={quality.tier === "high" ? 220 : 130}
        center={[0, STAR_Y + 1.5, 0]}
        extent={[7, 6, 7]}
        colors={["#ffe2a0", "#fff4d8", "#ffc86a"]}
        size={[0.05, 0.14]}
        rise={0.35}
        wander={0.5}
        intensity={1.8}
        seed={5}
        fadeIn={[STAR_AT, STAR_AT + 2.5]}
      />
      {/* A faint magic hanging in the clearing. */}
      <Motes
        count={120}
        center={[0, 4, 0]}
        extent={[16, 8, 16]}
        colors={["#ffd28a", "#9fb8ff", "#ffffff"]}
        size={[0.06, 0.18]}
        rise={0.04}
        wander={0.4}
        intensity={1.1}
        seed={17}
      />
      <ShootingStars times={SHOOTING} shots={SHOTS} />
      <Snowfall count={Math.round(quality.snowCount * 0.7)} />
    </>
  );
}

function StarlitLighting({ quality }: { quality: QualitySettings }) {
  const moon = useRef<THREE.DirectionalLight>(null);
  const tree = useRef<THREE.PointLight>(null);
  const star = useRef<THREE.PointLight>(null);
  const target = useMemo(() => new THREE.Object3D(), []);
  useEffect(() => {
    if (moon.current) moon.current.target = target;
  }, [target]);
  useFrame(() => {
    const t = worldUniforms.uSeq.value;
    const e = worldUniforms.uTime.value;
    const lit = worldUniforms.uLights.value;
    if (tree.current) tree.current.intensity = (6 + 30 * (lit - 0.3)) * (0.97 + 0.03 * Math.sin(e * 1.1));
    if (star.current) star.current.intensity = 6 + 40 * phase(t, [STAR_AT - 0.5, STAR_AT + 1.5]) * (0.92 + 0.08 * Math.sin(e * 2.3));
  });
  return (
    <>
      <hemisphereLight args={["#7083c8", "#151b36", 0.6]} />
      <primitive object={target} position={[0, 0, 0]} />
      <directionalLight
        ref={moon}
        color="#9fb2f0"
        intensity={0.45}
        position={[-30, 40, -25]}
        castShadow={quality.shadows}
        shadow-mapSize={[quality.shadowMapSize, quality.shadowMapSize]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
        shadow-camera-near={5}
        shadow-camera-far={120}
        shadow-camera-left={-25}
        shadow-camera-right={25}
        shadow-camera-top={25}
        shadow-camera-bottom={-25}
      />
      <pointLight ref={tree} color="#ffbe6e" position={[0, 5, 7]} distance={26} decay={1.6} />
      <pointLight ref={star} color="#ffd890" position={[0, STAR_Y + 0.6, 1.2]} distance={14} decay={1.6} />
    </>
  );
}

/** A soft round glow, drawn once. */
function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(255,255,255,1)");
  r.addColorStop(0.15, "rgba(255,236,190,0.75)");
  r.addColorStop(0.45, "rgba(255,190,110,0.18)");
  r.addColorStop(1, "rgba(255,170,80,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Long thin rays of light, like a star seen through frosty air. */
function raysTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.translate(128, 128);
  for (let i = 0; i < 8; i++) {
    const long = i % 2 === 0;
    const len = long ? 126 : 70;
    const w = long ? 5 : 3;
    const grad = g.createLinearGradient(0, 0, len, 0);
    grad.addColorStop(0, "rgba(255,245,215,0.95)");
    grad.addColorStop(1, "rgba(255,210,140,0)");
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(0, -w);
    g.lineTo(len, 0);
    g.lineTo(0, w);
    g.closePath();
    g.fill();
    g.rotate(Math.PI / 4);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** The star's flare when the camera arrives: a bloom of light and slowly turning rays. */
function StarBurst() {
  const glow = useRef<THREE.Sprite>(null);
  const rays = useRef<THREE.Sprite>(null);
  const mats = useMemo(() => {
    const common = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false } as const;
    return {
      glow: new THREE.SpriteMaterial({ ...common, map: glowTexture(), color: new THREE.Color("#ffd99a") }),
      rays: new THREE.SpriteMaterial({ ...common, map: raysTexture(), color: new THREE.Color("#fff0cc") }),
    };
  }, []);
  useFrame(() => {
    const t = worldUniforms.uSeq.value;
    const e = worldUniforms.uTime.value;
    const lit = clamp01((worldUniforms.uLights.value - 0.3) / 0.7);
    // A soft swell as it flares (no sudden flash), settling to a steady shine.
    const flare = phase(t, [STAR_AT - 1.2, STAR_AT + 1.2]);
    const swell = t > STAR_AT - 1.2 ? Math.exp(-Math.max(0, t - STAR_AT - 0.5) * 0.9) * flare : 0;
    const shine = 0.25 * lit + 0.75 * flare + 0.25 * swell;
    const pulse = 0.97 + 0.03 * Math.sin(e * 1.2);
    if (glow.current) {
      glow.current.scale.setScalar((2.2 + 3.5 * flare + 1.5 * swell) * pulse);
      mats.glow.opacity = Math.min(1, shine);
    }
    if (rays.current) {
      rays.current.scale.setScalar((1.3 + 3.2 * flare + 1 * swell) * pulse);
      mats.rays.rotation = e * 0.06;
      // Bright as it flares, then a gentler sparkle while we look at the sky.
      mats.rays.opacity = Math.min(1, 0.85 * flare * (1 - 0.6 * phase(t, [STAR_AT + 2, STAR_AT + 6])) + 0.2 * swell);
    }
  });
  return (
    <group position={[0, STAR_Y, 0]}>
      <sprite ref={glow} material={mats.glow} renderOrder={5} />
      <sprite ref={rays} material={mats.rays} renderOrder={6} />
    </group>
  );
}

/* ------------------------------------------------------------------------ */

const tmpSize = new THREE.Vector2();
const pixelScale = (renderer: THREE.WebGLRenderer) => renderer.getDrawingBufferSize(tmpSize).y * 0.9;

/** Each forest tree gets one of these strings of lights. */
const FOREST_PALETTES = [
  ["#ffd79a", "#fff1d2", "#ffc070"],
  ["#ff5a4e", "#ffd27a", "#5fd08a", "#6fa8ff", "#fff1d2"],
  ["#ffcf7a", "#ffb347", "#fff1d2"],
  ["#bfe0ff", "#ffffff", "#9fc4ff"],
  ["#ff6a5c", "#fff1d2", "#ffd27a"],
];

/**
 * Fairy lights on the forest trees around the clearing. Every bulb is dark
 * until the magic reaches its tree, then each tree fills with light from the
 * bottom up and a little star glows on its top. No flash: they fade on
 * softly and breathe slowly.
 */
function ForestLights({ firs, nearShadows }: { firs: Placement[]; nearShadows: number }) {
  const { geometry, material } = useMemo(() => {
    // Mirror the Firs grouping, so the lights match each tree's variant and stretch.
    const counters = { near: [0, 0, 0], far: [0, 0, 0] };
    const pos: number[] = [];
    const col: number[] = [];
    const prm: number[] = [];
    const c = new THREE.Color();
    const rng = mulberry32(611);
    firs.forEach((f, i) => {
      const v = i % FIR_VARIANTS.length;
      const group = i < nearShadows ? counters.near : counters.far;
      const j = group[v]++;
      const d = Math.hypot(f.x, f.z);
      if (d > WAVE_REACH) return;
      const { height, radius } = FIR_VARIANTS[v];
      const sy = f.scale * (0.9 + ((j * 7) % 5) * 0.05);
      const H = height * sy;
      const R = radius * f.scale;
      const on = waveTime(d) + rng() * 0.25;
      const palette = FOREST_PALETTES[Math.floor(rng() * FOREST_PALETTES.length)];
      const count = Math.round(40 + H * 6);
      const turns = 5 + Math.round(H / 3);
      const spin = rng() * Math.PI * 2;
      const y0 = f.y + H * 0.13;
      const h = H * 0.8;
      for (let b = 0; b < count; b++) {
        // A spiral string with a little scatter, so it reads as draped lights.
        const k = (b + rng() * 0.6) / count;
        const a = k * turns * Math.PI * 2 + spin + (rng() - 0.5) * 0.5;
        // Out on the tips of the branches, so the foliage doesn't hide them.
        const r = (R * Math.pow(1 - k, 0.9) + 0.25 * f.scale) * (0.95 + rng() * 0.12);
        pos.push(f.x + Math.cos(a) * r, y0 + k * h - Math.sin(k * turns * Math.PI * 4) * 0.12, f.z + Math.sin(a) * r);
        c.set(palette[Math.floor(rng() * palette.length)]);
        col.push(c.r, c.g, c.b);
        // [switch-on time, random, size]
        prm.push(on + k * 0.9, rng(), 1);
      }
      // A small star on top.
      pos.push(f.x, f.y + H * 0.96, f.z);
      c.set("#ffe2a0");
      col.push(c.r, c.g, c.b);
      prm.push(on + 1.1, rng(), 2.2);
      // A faint warm glow around the whole tree, so distant ones read as lit.
      pos.push(f.x, f.y + H * 0.42, f.z);
      c.set(palette[0]);
      col.push(c.r, c.g, c.b);
      prm.push(on + 0.5, rng(), -H * 1.1);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("aColor", new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute("aParams", new THREE.Float32BufferAttribute(prm, 3));
    g.computeBoundingSphere();
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: true,
      uniforms: THREE.UniformsUtils.merge([
        THREE.UniformsLib.fog,
        { uScale: { value: 800 }, uSize: { value: 0.38 }, uIntensity: { value: 4.4 } },
      ]),
      vertexShader: /* glsl */ `
        #include <common>
        #include <fog_pars_vertex>
        uniform float uTime, uSeq, uScale, uSize;
        attribute vec3 aColor;
        attribute vec3 aParams;
        varying vec3 vColor;
        varying float vLit;
        varying float vHalo;
        void main() {
          vColor = aColor;
          // Negative size: a soft halo that many metres across.
          vHalo = step(aParams.z, 0.0);
          float on = uSeq <= 0.0 ? 0.0 : smoothstep(aParams.x, aParams.x + (vHalo > 0.5 ? 2.0 : 0.7), uSeq);
          float breathe = 1.0 - 0.14 * (1.0 - vHalo) * (0.5 + 0.5 * sin(uTime * (0.5 + aParams.y * 0.7) + aParams.y * 60.0));
          vLit = on * breathe;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          float px = vHalo > 0.5
            ? clamp(-aParams.z * uScale / max(-mvPosition.z, 0.05), 2.0, 160.0)
            : clamp(uSize * aParams.z * uScale / max(-mvPosition.z, 0.05), 3.0 * aParams.z, 36.0);
          gl_PointSize = vLit <= 0.001 ? 0.0 : px;
          #include <fog_vertex>
        }
      `,
      fragmentShader: /* glsl */ `
        #include <common>
        #include <fog_pars_fragment>
        uniform float uIntensity;
        varying vec3 vColor;
        varying float vLit;
        varying float vHalo;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          float core = exp(-d * d * 60.0) * (1.0 - vHalo);
          float a = mix(exp(-d * d * 7.0) * 0.55 + core, exp(-d * d * 3.5) * 0.08, vHalo);
          if (a < 0.002 || vLit <= 0.001) discard;
          vec3 col = mix(vColor, vec3(1.0, 0.97, 0.9), core * 0.55) * a * uIntensity * vLit;
          #ifdef USE_FOG
            float fogFactor = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
            col *= 1.0 - fogFactor * 0.85;
          #endif
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    m.uniforms.uTime = worldUniforms.uTime;
    m.uniforms.uSeq = worldUniforms.uSeq;
    return { geometry: g, material: m };
  }, [firs, nearShadows]);

  return (
    <points
      geometry={geometry}
      material={material}
      frustumCulled={false}
      onBeforeRender={(renderer) => (material.uniforms.uScale.value = pixelScale(renderer))}
    />
  );
}

/**
 * The magic itself: a ring of golden sparkles that rolls out across the snow
 * from the great tree, rising softly as it passes, just ahead of the trees
 * it lights.
 */
function MagicWave({ count }: { count: number }) {
  const { geometry, material } = useMemo(() => {
    const rng = mulberry32(97);
    const pos = new Float32Array(count * 3);
    const prm = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      const a = rng() * Math.PI * 2;
      // Even over the area, from the foot of the tree to the edge of the lit forest.
      const d = Math.sqrt(4 * 4 + rng() * (WAVE_REACH * WAVE_REACH - 16));
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d;
      pos.set([x, ground(x, z) + 0.15, z], i * 3);
      prm.set([waveTime(d) - 0.35 + (rng() - 0.5) * 0.3, rng()], i * 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aParams", new THREE.BufferAttribute(prm, 2));
    g.computeBoundingSphere();
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: true,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uScale: { value: 800 } }]),
      vertexShader: /* glsl */ `
        #include <common>
        #include <fog_pars_vertex>
        uniform float uSeq, uScale;
        attribute vec2 aParams;
        varying float vLit;
        varying float vHue;
        void main() {
          float dt = uSeq - aParams.x;
          // Arrives quickly, lingers a moment, then fades as it drifts up.
          float w = uSeq <= 0.0 || dt < -0.3 ? 0.0 : smoothstep(-0.3, 0.0, dt) * exp(-max(dt, 0.0) * 1.4);
          vLit = w;
          vHue = aParams.y;
          vec3 p = position;
          p.y += max(dt, 0.0) * (0.5 + aParams.y * 0.9) * step(0.0, w);
          vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          gl_PointSize = w <= 0.002 ? 0.0 : clamp((0.26 + 0.18 * aParams.y) * uScale / max(-mvPosition.z, 0.05), 3.0, 34.0);
          #include <fog_vertex>
        }
      `,
      fragmentShader: /* glsl */ `
        #include <common>
        #include <fog_pars_fragment>
        varying float vLit;
        varying float vHue;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          float a = exp(-d * d * 6.0) * 0.5 + exp(-d * d * 50.0);
          if (a < 0.01 || vLit <= 0.002) discard;
          vec3 tint = mix(vec3(1.0, 0.8, 0.45), vec3(1.0, 0.95, 0.82), vHue);
          vec3 col = tint * a * vLit * 4.5;
          #ifdef USE_FOG
            float fogFactor = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
            col *= 1.0 - fogFactor * 0.85;
          #endif
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    m.uniforms.uSeq = worldUniforms.uSeq;
    return { geometry: g, material: m };
  }, [count]);

  return (
    <points
      geometry={geometry}
      material={material}
      frustumCulled={false}
      onBeforeRender={(renderer) => (material.uniforms.uScale.value = pixelScale(renderer))}
    />
  );
}
