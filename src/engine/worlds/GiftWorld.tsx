"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { ShotList } from "../camera/shots";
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

const SKY = { zenith: "#070b1e", mid: "#141d42", horizon: "#1b2650", glow: "#2a3670", moon: 0, stars: 0.6, clouds: 0.3 };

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

function GiftScene({ quality }: { quality: QualitySettings }) {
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
      <Sky look={SKY} />
      <GiftLighting quality={quality} />
      <SnowGround size={120} segments={quality.tier === "high" ? 160 : 100} height={ground} sparkle={1.3} />
      <Firs spots={firs} nearShadows={0} snow={0.8} />
      <Boughs />
      <Present />
      <Fountain count={quality.tier === "high" ? 900 : 500} />
      {/* Out-of-focus lights in the forest behind. */}
      <Motes count={160} center={[0, 0, -7]} extent={[22, 6, 10]} colors={["#9fb8ff", "#ffd28a", "#ffffff", "#7f9cff"]} size={[0.15, 0.6]} rise={0.03} wander={0.3} intensity={1.1} seed={11} />
      <Snowfall count={Math.round(quality.snowCount * 0.12)} />
    </>
  );
}

function GiftLighting({ quality }: { quality: QualitySettings }) {
  const key = useRef<THREE.SpotLight>(null);
  const inner = useRef<THREE.PointLight>(null);
  const target = useMemo(() => new THREE.Object3D(), []);
  useEffect(() => {
    if (key.current) key.current.target = target;
  }, [target]);
  useFrame(() => {
    const t = worldUniforms.uSeq.value;
    const open = phase(t, [POUR - 0.5, POUR + 2.5]);
    if (inner.current) inner.current.intensity = (0.6 + 9 * open) * (0.94 + 0.06 * Math.sin(worldUniforms.uTime.value * 5));
  });
  return (
    <>
      <hemisphereLight args={["#6f84d4", "#141a36", 0.55]} />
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
      <directionalLight color="#8ea6ff" intensity={0.6} position={[2, 3, -5]} />
      <pointLight ref={inner} color="#ffbf62" position={[0, 1.05, 0]} distance={5} decay={1.8} />
    </>
  );
}

/* ------------------------------------------------------------------------ */

/** Red wrapping paper with hand-drawn gold vines and leaves. */
function wrappingTextures() {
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
  grad.addColorStop(0, "#c8222c");
  grad.addColorStop(1, "#8f1018");
  p.fillStyle = grad;
  p.fillRect(0, 0, size, size);
  g.fillStyle = "#000";
  g.fillRect(0, 0, size, size);
  const rng = mulberry32(5);
  for (const ctx of [p, g]) {
    ctx.strokeStyle = ctx === p ? "#e6b65e" : "#fff";
    ctx.fillStyle = ctx === p ? "#efc56d" : "#fff";
    ctx.lineCap = "round";
  }
  // Curling vines with leaves and dots, drawn on both canvases at once.
  for (let v = 0; v < 26; v++) {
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

function Present() {
  const mats = useMemo(() => {
    const { map, emissive } = wrappingTextures();
    return {
      paper: new THREE.MeshStandardMaterial({ map, emissiveMap: emissive, emissive: new THREE.Color("#ffb347"), emissiveIntensity: 0.12, roughness: 0.42, metalness: 0.05 }),
      ribbon: new THREE.MeshStandardMaterial({ color: RIBBON, roughness: 0.28, metalness: 0.35, emissive: "#3a0308" }),
      seam: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.4, 0.5), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }),
      inside: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.7, 0.7) }),
    };
  }, []);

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
    const t = worldUniforms.uSeq.value;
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
function Fountain({ count }: { count: number }) {
  const beamMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: { uOpen: { value: 0 }, uTime: worldUniforms.uTime },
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
          varying vec2 vUv;
          varying vec3 vN;
          varying vec3 vV;
          void main() {
            float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.5);
            float fall = pow(1.0 - vUv.y, 2.4);
            float rays = 0.75 + 0.25 * sin(vUv.x * 50.0 + uTime * 0.8) * sin(vUv.x * 23.0 - uTime * 0.5);
            float a = edge * fall * rays * uOpen;
            gl_FragColor = vec4(vec3(1.0, 0.72, 0.32) * a * 0.6, 1.0);
          }
        `,
      }),
    [],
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
      uniforms: { uScale: { value: 800 }, uOpen: { value: 0 }, uBurst: { value: 0 } },
      vertexShader: /* glsl */ `
        uniform float uTime, uScale, uOpen, uBurst;
        attribute vec4 aParams;
        varying float vA;
        varying float vWhite;
        void main() {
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
        varying float vA;
        varying float vWhite;
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float d = length(c) * 2.0;
          // Four-pointed twinkle.
          float star = exp(-abs(c.x) * 40.0) * exp(-abs(c.y) * 6.0) + exp(-abs(c.y) * 40.0) * exp(-abs(c.x) * 6.0);
          float a = exp(-d * d * 8.0) + star * 0.6;
          if (a * vA < 0.004) discard;
          vec3 col = mix(vec3(1.0, 0.75, 0.3), vec3(1.0, 0.95, 0.85), vWhite);
          gl_FragColor = vec4(col * a * vA * 2.4, 1.0);
        }
      `,
    });
    m.uniforms.uTime = worldUniforms.uTime;
    return { geometry: g, material: m };
  }, [count]);

  useFrame(() => {
    const t = worldUniforms.uSeq.value;
    const open = phase(t, [POUR, POUR + 2.5]);
    material.uniforms.uOpen.value = open;
    beamMat.uniforms.uOpen.value = open;
    material.uniforms.uBurst.value = t > UNTIE[0] && t < UNTIE[0] + 2 ? (t - UNTIE[0]) / 2 : 0;
  });

  return (
    <group>
      <points
        geometry={geometry}
        material={material}
        frustumCulled={false}
        onBeforeRender={(r) => (material.uniforms.uScale.value = r.getDrawingBufferSize(new THREE.Vector2()).y * 0.9)}
      />
      <mesh material={beamMat} position={[0, 0.72 + 1.6, 0]}>
        <cylinderGeometry args={[0.95, 0.5, 3.2, 48, 1, true]} />
      </mesh>
    </group>
  );
}
