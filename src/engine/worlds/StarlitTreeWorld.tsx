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
import { ShootingStars } from "./GiftWorld";
import { Firs, Motes, rolling, scatterFirs, SnowGround } from "./kit";

/*
 * The Starlit Tree: a great Christmas tree alone in a snowy clearing at
 * night. Its lights wake as we arrive, then the camera climbs the tree,
 * branch by branch, to the star, which bursts into light. From there we fly
 * up into the night sky, among the northern lights and shooting stars, and
 * swoop back down to the glowing tree for the message.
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
    // Finale: swoop back down to the whole glowing tree.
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
      <ChristmasTree />
      <Firs spots={firs} nearShadows={40} snow={0.9} />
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
    if (tree.current) tree.current.intensity = (6 + 30 * (lit - 0.3)) * (0.96 + 0.04 * Math.sin(e * 3.1));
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
    // A quick flash as it flares, settling to a strong, steady shine.
    const flare = phase(t, [STAR_AT - 0.6, STAR_AT + 0.4]);
    const flash = t > STAR_AT - 0.2 ? Math.exp(-Math.max(0, t - STAR_AT) * 1.6) * flare : 0;
    const shine = 0.25 * lit + 0.75 * flare + 0.9 * flash;
    const pulse = 0.94 + 0.06 * Math.sin(e * 2.2);
    if (glow.current) {
      glow.current.scale.setScalar((2.2 + 3.5 * flare + 4 * flash) * pulse);
      mats.glow.opacity = Math.min(1, shine);
    }
    if (rays.current) {
      rays.current.scale.setScalar((1.3 + 3.2 * flare + 2.6 * flash) * pulse);
      mats.rays.rotation = e * 0.06;
      // Bright as it flares, then a gentler sparkle while we look at the sky.
      mats.rays.opacity = Math.min(1, 0.85 * flare * (1 - 0.6 * phase(t, [STAR_AT + 2, STAR_AT + 6])) + flash);
    }
  });
  return (
    <group position={[0, STAR_Y, 0]}>
      <sprite ref={glow} material={mats.glow} renderOrder={5} />
      <sprite ref={rays} material={mats.rays} renderOrder={6} />
    </group>
  );
}
