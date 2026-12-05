"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { ShotList } from "../camera/shots";
import { createSnowMaterial, worldUniforms } from "../materials/shared";
import type { QualitySettings } from "../quality";
import { GlowField, LightPools, type GlowSpec } from "../scene/Glow";
import { Sky } from "../scene/Sky";
import { Snowfall } from "../scene/Snowfall";
import type { ChapterSpan } from "../timeline";
import { GeometryBucket, m4, paint } from "../utils/geometry";
import { mulberry32 } from "../utils/random";
import { WorldCanvas, type WorldProps } from "../WorldCanvas";
import { coneLights, FairyLights, Firs, glowMaterial, rolling, scatterFirs, SnowGround, stringLights, type FairyLight } from "./kit";

/*
 * Ice Palace: an avenue of snow-laden firs leads to a frosted palace. As the
 * camera arrives, thousands of fairy lights climb its towers from the
 * ground to the tips of the spires.
 */

export const PALACE_CHAPTERS: ChapterSpan[] = [
  { id: "opening", start: 0, end: 12 },
  { id: "discovery", start: 12, end: 24 },
  { id: "exploration", start: 24, end: 38 },
  { id: "finale", start: 38, end: 48 },
];

/** Seconds over which the palace lights climb from base to spire. */
const LIGHTS_ON: [number, number] = [11, 22];

const PZ = -42; // palace centre (z)
const TOP = 58;

const roll = rolling(3);
function ground(x: number, z: number) {
  const plaza = THREE.MathUtils.smoothstep(Math.hypot(x * 0.8, z - PZ), 34, 62);
  const avenue = z > PZ ? THREE.MathUtils.smoothstep(Math.abs(x), 9, 26) : 1;
  return roll(x, z) * Math.min(plaza, avenue);
}

const C = (x: number, y: number, z: number): [number, number, number] => [x, y, z];
const SHOTS: ShotList = {
  floor: (x, z) => ground(x, z),
  portraitDrop: 0.16,
  keyframes: [
    // Opening: low among the firs at the far end of the avenue.
    { t: 0, pos: C(3, 2.2, 72), target: C(0, 9, PZ), fov: 38 },
    { t: 6, pos: C(1.5, 2.8, 52), target: C(0, 13, PZ), fov: 40 },
    { t: 12, pos: C(-2.5, 4, 30), target: C(0, 20, PZ), fov: 44 },
    // Discovery: the lights climb as we approach the gate.
    { t: 18, pos: C(5, 3.2, 8), target: C(0, 24, PZ), fov: 50 },
    { t: 24, pos: C(-15, 6, -2), target: C(0, 24, PZ), fov: 50 },
    // Exploration: around the towers and up to the spires.
    { t: 30, pos: C(-42, 13, -24), target: C(-2, 22, PZ - 2), fov: 46 },
    { t: 35, pos: C(-24, 36, -14), target: C(0, 34, PZ), fov: 46 },
    // Finale: back out along the avenue to frame the whole palace.
    { t: 42, pos: C(5, 10, 4), target: C(0, 22, PZ), fov: 48 },
    { t: 48, pos: C(4, 4.5, 22), target: C(0, 21, PZ), fov: 46 },
  ],
  orbit: {
    radius: Math.hypot(4, 22 - PZ),
    height: 4.5,
    target: new THREE.Vector3(0, 21, PZ),
    startAngle: Math.atan2(4, 22 - PZ),
    swing: 0.09,
    dragLimit: 0.2,
    speed: 0.05,
  },
};

const SKY = {
  zenith: "#050918",
  mid: "#151d46",
  horizon: "#28325f",
  glow: "#33407a",
  moonDir: new THREE.Vector3(0.42, 0.34, -1).normalize(),
  clouds: 0.5,
};

export function IcePalaceWorld(props: WorldProps) {
  return (
    <WorldCanvas
      {...props}
      shots={SHOTS}
      background={SKY.horizon}
      fogDensity={0.0075}
      bloom={{ intensity: 1.0, threshold: 0.78 }}
    >
      {(quality) => <PalaceScene quality={quality} />}
    </WorldCanvas>
  );
}

function PalaceScene({ quality }: { quality: QualitySettings }) {
  const firs = useMemo(() => {
    const avenue: { x: number; y: number; z: number; scale: number; rot: number }[] = [];
    const rng = mulberry32(44);
    for (let z = 78; z > PZ + 20; z -= 6 + rng() * 3) {
      for (const s of [-1, 1]) {
        const x = s * (13 + rng() * 4);
        // Keep the camera's path clear of branches.
        if (SHOTS.keyframes.some((k) => Math.hypot(k.pos[0] - x, k.pos[2] - z) < 7.5)) continue;
        avenue.push({ x, y: ground(x, z) - 0.15, z, scale: 1.2 + rng() * 0.5, rot: rng() * 6 });
      }
    }
    const clearings = SHOTS.keyframes.map((k) => k.pos);
    const rest = scatterFirs({
      count: quality.tier === "high" ? 380 : 220,
      seed: 9,
      center: [0, PZ + 10],
      radius: [24, 190],
      ground,
      keepClear: (x, z) =>
        (Math.abs(x) < 34 && z < PZ + 22 && z > PZ - 30) ||
        (Math.abs(x) < 17 && z > PZ) ||
        clearings.some((p) => Math.hypot(p[0] - x, p[2] - z) < 8),
    });
    return [...avenue, ...rest];
  }, [quality.tier]);

  return (
    <>
      <Sky look={SKY} />
      <PalaceLighting quality={quality} />
      <SnowGround
        size={460}
        segments={quality.tier === "high" ? 180 : 110}
        center={[0, -10]}
        height={ground}
        tint={(x, z) => {
          // A trodden path up the avenue and across the forecourt.
          const onPath = z > PZ + 12 ? 1 - THREE.MathUtils.smoothstep(Math.abs(x + Math.sin(z * 0.08) * 0.8), 2.4, 3.6) : 0;
          return onPath > 0 ? [0.78 - onPath * 0.12, 0.79 - onPath * 0.12, 0.86 - onPath * 0.1] : null;
        }}
      />
      <Palace quality={quality} />
      <AvenueLanterns />
      <Firs spots={firs} nearShadows={50} snow={0.65} />
      <Snowfall count={Math.round(quality.snowCount * 0.45)} />
    </>
  );
}

/* ------------------------------------------------------------------------ */

function PalaceLighting({ quality }: { quality: QualitySettings }) {
  const moon = useRef<THREE.DirectionalLight>(null);
  const warm = useRef<THREE.PointLight>(null);
  const warm2 = useRef<THREE.PointLight>(null);
  const gate = useRef<THREE.PointLight>(null);
  const target = useMemo(() => new THREE.Object3D(), []);
  useEffect(() => {
    if (moon.current) moon.current.target = target;
  }, [target]);
  useFrame(() => {
    const t = worldUniforms.uSeq.value;
    const on = t <= 0 ? 0 : THREE.MathUtils.smoothstep(t, LIGHTS_ON[0], LIGHTS_ON[1]);
    if (warm.current) warm.current.intensity = 140 * on;
    if (warm2.current) warm2.current.intensity = 140 * on;
    if (gate.current) gate.current.intensity = (30 + 60 * on) * (0.95 + 0.05 * Math.sin(worldUniforms.uTime.value * 4));
  });
  return (
    <>
      <hemisphereLight args={["#5d74c4", "#1a1d3a", 0.55]} />
      <primitive object={target} position={[0, 10, PZ]} />
      <directionalLight
        ref={moon}
        color="#a9bcff"
        intensity={0.9}
        position={[48, 70, PZ - 80]}
        castShadow={quality.shadows}
        shadow-mapSize={[quality.shadowMapSize, quality.shadowMapSize]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.05}
        shadow-camera-near={10}
        shadow-camera-far={260}
        shadow-camera-left={-60}
        shadow-camera-right={60}
        shadow-camera-top={60}
        shadow-camera-bottom={-60}
      />
      {/* The fairy lights' warm wash over the stone. */}
      <pointLight ref={warm} color="#ffb76a" position={[-14, 18, PZ + 22]} distance={70} decay={1.6} />
      <pointLight ref={warm2} color="#ffc27e" position={[14, 26, PZ + 18]} distance={70} decay={1.6} />
      <pointLight ref={gate} color="#ff9e4a" position={[0, 5, PZ + 19]} distance={36} decay={1.6} />
    </>
  );
}

/* ------------------------------------------------------------------------ */

const STONE = "#d4d8e2";
const STONE_DARK = "#aeb3c3";
const ICE = "#86aee6";
const GOLD = "#e0b25a";
const BLUE_BULBS = ["#9fd2ff", "#d8eeff", "#bfe0ff", "#ffcf78"];
const GOLD_BULBS = ["#ffcf78", "#ffe2a8", "#ffbf5e"];

interface TowerSpec {
  x: number;
  z: number;
  r: number;
  h: number;
  roof: number;
  y?: number;
}

const TOWERS: TowerSpec[] = [
  // Corners of the curtain wall.
  { x: -19, z: PZ + 14, r: 3.4, h: 19, roof: 11 },
  { x: 19, z: PZ + 14, r: 3.4, h: 19, roof: 11 },
  { x: -19, z: PZ - 14, r: 3.2, h: 17, roof: 10 },
  { x: 19, z: PZ - 14, r: 3.2, h: 17, roof: 10 },
  // Gatehouse.
  { x: -5.2, z: PZ + 15, r: 2.4, h: 16, roof: 8.5 },
  { x: 5.2, z: PZ + 15, r: 2.4, h: 16, roof: 8.5 },
  // Inner towers, rising toward the keep.
  { x: -11, z: PZ + 4, r: 3.6, h: 26, roof: 13 },
  { x: 11, z: PZ + 4, r: 3.6, h: 26, roof: 13 },
  { x: -8, z: PZ - 7, r: 3.0, h: 31, roof: 13 },
  { x: 8, z: PZ - 7, r: 3.0, h: 31, roof: 13 },
  // Little turrets corbelled out of the keep.
  { x: -5.4, z: PZ + 3.5, r: 1.3, h: 6, roof: 5, y: 24 },
  { x: 5.4, z: PZ + 3.5, r: 1.3, h: 6, roof: 5, y: 24 },
  { x: 0, z: PZ + 5.2, r: 1.1, h: 5, roof: 4.5, y: 33 },
];

const orderOf = (y: number) => THREE.MathUtils.clamp(y / TOP, 0, 1);

function Palace({ quality }: { quality: QualitySettings }) {
  const built = useMemo(() => {
    const b = new GeometryBucket();
    const lights: FairyLight[] = [];
    const glows: GlowSpec[] = [];
    const rng = mulberry32(12);
    const density = quality.tier === "high" ? 1 : 0.6;

    const ring = (x: number, z: number, y: number, r: number, spacing = 0.3, colors = GOLD_BULBS) => {
      const n = Math.max(8, Math.round((Math.PI * 2 * r) / spacing));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        lights.push({ position: [x + Math.cos(a) * r, y, z + Math.sin(a) * r], color: colors[i % colors.length], order: orderOf(y) });
      }
    };

    const tower = (t: TowerSpec) => {
      const y0 = t.y ?? 0;
      const at = (y: number) => m4(t.x, y0 + y, t.z);
      b.add("stone", paint(new THREE.CylinderGeometry(t.r, t.r * 1.05, t.h, 32), STONE), at(t.h / 2));
      if (!t.y) b.add("stone", paint(new THREE.CylinderGeometry(t.r * 1.14, t.r * 1.2, 1.4, 32), STONE_DARK), at(0.7));
      else b.add("stone", paint(new THREE.ConeGeometry(t.r, 2.4, 24), STONE_DARK), m4(t.x, y0 - 1.2, t.z, Math.PI, 0, 0));
      // Stone bands.
      for (let k = 1; k < t.h / 6; k++) {
        const band = new THREE.TorusGeometry(t.r * 1.02, 0.12, 6, 40);
        band.rotateX(Math.PI / 2);
        b.add("stone", paint(band, STONE_DARK), at(k * 6));
      }
      // Corbelled parapet with merlons.
      b.add("stone", paint(new THREE.CylinderGeometry(t.r * 1.2, t.r * 1.02, 1.4, 32), STONE), at(t.h + 0.2));
      const merlons = Math.round(t.r * 4);
      for (let i = 0; i < merlons; i++) {
        const a = (i / merlons) * Math.PI * 2;
        b.add("stone", paint(new THREE.BoxGeometry(0.7, 0.9, 0.5), STONE), m4(t.x + Math.cos(a) * t.r * 1.12, y0 + t.h + 1.3, t.z + Math.sin(a) * t.r * 1.12, 0, -a + Math.PI / 2, 0));
      }
      // Frosted spire with a gold finial.
      const roofY = y0 + t.h + 0.9;
      b.add("ice", paint(new THREE.ConeGeometry(t.r * 1.22, t.roof, 32, 6), ICE), m4(t.x, roofY + t.roof / 2, t.z));
      b.add("snow", paint(new THREE.CylinderGeometry(t.r * 1.24, t.r * 1.26, 0.35, 32), "#ffffff"), m4(t.x, roofY + 0.1, t.z));
      b.add("gold", paint(new THREE.ConeGeometry(0.16, 2.4, 8), GOLD), m4(t.x, roofY + t.roof + 1.1, t.z));
      b.add("gold", paint(new THREE.SphereGeometry(0.26, 12, 8), GOLD), m4(t.x, roofY + t.roof + 0.1, t.z));
      // Glowing slit windows on the front half.
      for (let k = 0; k < Math.floor(t.h / 5); k++) {
        const a = Math.PI / 2 + (rng() - 0.5) * 2.2;
        const wy = y0 + 3 + k * 5 + rng() * 1.5;
        if (wy > y0 + t.h - 1.5) continue;
        const wx = t.x + Math.cos(a) * t.r * 1.0;
        const wz = t.z + Math.sin(a) * t.r * 1.0;
        b.add("glow", paint(new THREE.BoxGeometry(0.55, 1.4, 0.3), "#ffb35c"), m4(wx, wy, wz, 0, -a + Math.PI / 2, 0));
        glows.push({ position: [wx + Math.cos(a) * 0.3, wy, wz + Math.sin(a) * 0.3], color: "#ffae5c", size: 2.2, flicker: 0.25, base: 0.6 });
      }
      // Lights: gold rings on the shaft, a blue-and-gold frost of bulbs on the spire.
      for (const k of [0.33, 0.66]) if (t.h > 8) ring(t.x, t.z, y0 + t.h * k, t.r * 1.07);
      ring(t.x, t.z, y0 + t.h + 0.95, t.r * 1.25, 0.36);
      lights.push(
        ...coneLights({
          x: t.x,
          y: roofY,
          z: t.z,
          radius: t.r * 1.24,
          height: t.roof,
          count: Math.round(t.r * t.roof * 14 * density),
          colors: BLUE_BULBS,
          seed: Math.round(t.x * 13 + t.z * 7 + t.h),
          order: [orderOf(roofY), orderOf(roofY + t.roof)],
          inset: 1.03,
        }),
      );
      glows.push({ position: [t.x, roofY + t.roof + 2.4, t.z], color: "#ffd890", size: 3.2, flicker: 0.1, base: 0.2 });
    };

    // The keep: stacked drums under the tallest spire.
    const keep = [
      { r: 6.2, h: 22, y: 0 },
      { r: 4.8, h: 9, y: 22 },
      { r: 3.6, h: 8, y: 31 },
    ];
    for (const d of keep) {
      b.add("stone", paint(new THREE.CylinderGeometry(d.r, d.r * 1.03, d.h, 40), STONE), m4(0, d.y + d.h / 2, PZ - 1));
      b.add("stone", paint(new THREE.CylinderGeometry(d.r * 1.12, d.r, 1.2, 40), STONE_DARK), m4(0, d.y + d.h, PZ - 1));
      ring(0, PZ - 1, d.y + d.h + 0.4, d.r * 1.12, 0.36);
      ring(0, PZ - 1, d.y + d.h * 0.5, d.r * 1.04, 0.45);
      for (let i = 0; i < 6; i++) {
        const a = Math.PI / 2 + (i - 2.5) * 0.42;
        const wy = d.y + d.h * 0.62;
        const wx = Math.cos(a) * d.r;
        const wz = PZ - 1 + Math.sin(a) * d.r;
        b.add("glow", paint(new THREE.BoxGeometry(0.8, 1.8, 0.3), "#ffbc6a"), m4(wx, wy, wz, 0, -a + Math.PI / 2, 0));
      }
    }
    const keepRoofY = 39.6;
    const keepRoof = 17;
    b.add("ice", paint(new THREE.ConeGeometry(4.3, keepRoof, 40, 8), ICE), m4(0, keepRoofY + keepRoof / 2, PZ - 1));
    b.add("gold", paint(new THREE.ConeGeometry(0.22, 3.2, 8), GOLD), m4(0, keepRoofY + keepRoof + 1.5, PZ - 1));
    lights.push(
      ...coneLights({ x: 0, y: keepRoofY, z: PZ - 1, radius: 4.3, height: keepRoof, count: Math.round(1300 * density), colors: BLUE_BULBS, seed: 77, order: [0.68, 1], inset: 1.03 }),
      ...coneLights({ x: 0, y: keepRoofY, z: PZ - 1, radius: 4.35, height: keepRoof, count: 160, colors: GOLD_BULBS, seed: 78, order: [0.68, 1], inset: 1.04, spiral: 6 }),
    );
    glows.push({ position: [0, keepRoofY + keepRoof + 3.4, PZ - 1], color: "#ffe2a0", size: 7, flicker: 0.1, base: 0.15 });

    // Great hall with a gabled, frosted roof and a glowing rose window.
    const hall = m4(0, 0, PZ + 8);
    b.add("stone", paint(new THREE.BoxGeometry(13, 15, 9), STONE), hall.clone().multiply(m4(0, 7.5, 0)));
    const gable = new THREE.Shape();
    gable.moveTo(-7.2, 0);
    gable.lineTo(7.2, 0);
    gable.lineTo(0, 8);
    gable.closePath();
    const roof = new THREE.ExtrudeGeometry(gable, { depth: 10, bevelEnabled: false });
    roof.translate(0, 0, -5);
    b.add("ice", paint(roof, ICE), hall.clone().multiply(m4(0, 15, 0)));
    b.add("stone", paint(new THREE.CylinderGeometry(2.1, 2.1, 0.4, 32), STONE_DARK), hall.clone().multiply(m4(0, 10.5, 4.6, Math.PI / 2, 0, 0)));
    b.add("glow", paint(new THREE.CylinderGeometry(1.8, 1.8, 0.45, 32), "#ffbf72"), hall.clone().multiply(m4(0, 10.5, 4.65, Math.PI / 2, 0, 0)));
    glows.push({ position: [0, 10.5, PZ + 13.2], color: "#ffb866", size: 7, flicker: 0.15, base: 0.5 });
    lights.push(
      ...stringLights([new THREE.Vector3(-7.2, 15, PZ + 13.1), new THREE.Vector3(0, 23, PZ + 13.1), new THREE.Vector3(7.2, 15, PZ + 13.1)], 0.32, GOLD_BULBS, [orderOf(15), orderOf(23)]),
    );

    // Curtain walls with crenellations and a gold string along the top.
    const wall = (x0: number, z0: number, x1: number, z1: number, h: number, gap = 0) => {
      const len = Math.hypot(x1 - x0, z1 - z0);
      const ry = Math.atan2(-(z1 - z0), x1 - x0);
      const segs = gap ? [[-len / 2, -gap / 2], [gap / 2, len / 2]] : [[-len / 2, len / 2]];
      const mid = m4((x0 + x1) / 2, 0, (z0 + z1) / 2, 0, ry, 0);
      for (const [a, c] of segs) {
        const w = c - a;
        b.add("stone", paint(new THREE.BoxGeometry(w, h, 2.4), STONE), mid.clone().multiply(m4((a + c) / 2, h / 2, 0)));
        b.add("snow", paint(new THREE.BoxGeometry(w, 0.3, 2.5), "#ffffff"), mid.clone().multiply(m4((a + c) / 2, h + 0.15, 0)));
        for (let s = a + 0.6; s < c - 0.4; s += 1.5) b.add("stone", paint(new THREE.BoxGeometry(0.8, 1, 0.6), STONE), mid.clone().multiply(m4(s, h + 0.7, 1.0)));
      }
      const p0 = new THREE.Vector3(x0, h + 0.4, z0);
      const p1 = new THREE.Vector3(x1, h + 0.4, z1);
      lights.push(...stringLights([p0, p1], 0.4, GOLD_BULBS, [orderOf(h), orderOf(h) + 0.02]));
      // Festoons hanging down the face.
      for (let s = 0; s < len - 2; s += 3) {
        const a = p0.clone().lerp(p1, s / len).add(new THREE.Vector3(0, -0.2, 0));
        const c = p0.clone().lerp(p1, (s + 3) / len).add(new THREE.Vector3(0, -0.2, 0));
        const n = new THREE.Vector3(-(z1 - z0), 0, x1 - x0).normalize().multiplyScalar(-1.3);
        lights.push(...stringLights([a.add(n), c.add(n)], 0.35, GOLD_BULBS, [orderOf(h - 1), orderOf(h)], 0.9));
      }
    };
    wall(-19, PZ + 14, 19, PZ + 14, 11, 7.5);
    wall(-19, PZ - 14, -19, PZ + 14, 10);
    wall(19, PZ + 14, 19, PZ - 14, 10);
    wall(19, PZ - 14, -19, PZ - 14, 10);

    // Gate: an arched opening with warm doors, framed in gold lights.
    const gz = PZ + 14;
    b.add("stone", paint(new THREE.BoxGeometry(7.6, 4, 2.6), STONE), m4(0, 9, gz));
    const arch = new THREE.TorusGeometry(2.9, 0.38, 10, 32, Math.PI);
    b.add("stone", paint(arch, STONE_DARK), m4(0, 5.6, gz + 1.35));
    for (const s of [-1, 1]) b.add("stone", paint(new THREE.BoxGeometry(0.76, 5.6, 0.76), STONE_DARK), m4(s * 2.9, 2.8, gz + 1.35));
    const door = new THREE.Shape();
    door.moveTo(-2.6, 0);
    door.lineTo(2.6, 0);
    door.lineTo(2.6, 5.6);
    door.absarc(0, 5.6, 2.6, 0, Math.PI, false);
    door.closePath();
    b.add("glow", paint(new THREE.ShapeGeometry(door, 24), "#ffa952"), m4(0, 0, gz + 0.9));
    glows.push({ position: [0, 4, gz + 2], color: "#ffa850", size: 11, flicker: 0.2, base: 0.7 });
    const archPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * Math.PI;
      archPts.push(new THREE.Vector3(Math.cos(a) * 3.35, 5.6 + Math.sin(a) * 3.35, gz + 1.7));
    }
    lights.push(...stringLights([new THREE.Vector3(3.35, 0.3, gz + 1.7), ...archPts, new THREE.Vector3(-3.35, 0.3, gz + 1.7)], 0.28, GOLD_BULBS, [0, 0.1]));
    for (const s of [-1, 1]) {
      b.add("gold", paint(new THREE.CylinderGeometry(0.12, 0.12, 2.5, 8), "#2a2630"), m4(s * 4.3, 1.25, gz + 2.2));
      b.add("glow", paint(new THREE.CylinderGeometry(0.32, 0.25, 0.7, 8), "#ffcf87"), m4(s * 4.3, 2.8, gz + 2.2));
      glows.push({ position: [s * 4.3, 2.8, gz + 2.2], color: "#ffb35c", size: 3.5, flicker: 0.4, base: 0.9 });
    }

    TOWERS.forEach(tower);

    // Plinth the palace stands on, softened by drifts.
    b.add("stone", paint(new THREE.BoxGeometry(42, 1.2, 32), STONE_DARK), m4(0, 0.2, PZ));
    for (let i = 0; i < 18; i++) {
      const x = -20 + rng() * 40;
      const drift = new THREE.SphereGeometry(1.5 + rng() * 2, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2);
      drift.scale(1.6, 0.35, 0.8);
      b.add("snow", paint(drift, "#ffffff"), m4(x, 0, gz + 1.6 + rng() * 0.8));
    }

    return {
      stone: b.build("stone")!,
      ice: b.build("ice")!,
      gold: b.build("gold")!,
      snow: b.build("snow")!,
      glow: b.build("glow")!,
      // Gold strings are drawn brighter than the blue frost on the spires.
      goldLights: lights.filter((l) => GOLD_BULBS.includes(l.color as string)),
      frost: lights.filter((l) => !GOLD_BULBS.includes(l.color as string)),
      glows,
    };
  }, [quality.tier]);

  const materials = useMemo(
    () => ({
      stone: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, envMapIntensity: 0.6 }),
      ice: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0.2, emissive: "#14244a", envMapIntensity: 1.4 }),
      gold: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.9 }),
      snow: createSnowMaterial({ sparkle: 0.8 }),
      glow: glowMaterial(2.4),
    }),
    [],
  );

  return (
    <group>
      <mesh geometry={built.stone} material={materials.stone} castShadow receiveShadow />
      <mesh geometry={built.ice} material={materials.ice} castShadow receiveShadow />
      <mesh geometry={built.gold} material={materials.gold} />
      <mesh geometry={built.snow} material={materials.snow} receiveShadow />
      <mesh geometry={built.glow} material={materials.glow} />
      <FairyLights lights={built.frost} size={0.26} intensity={2.6} window={LIGHTS_ON} base={0.03} twinkle={0.45} minPixels={2.2} />
      <FairyLights lights={built.goldLights} size={0.3} intensity={4.2} window={LIGHTS_ON} base={0.03} twinkle={0.3} minPixels={2.4} />
      <GlowField glows={built.glows} intensity={1.1} />
    </group>
  );
}

/** Lanterns on posts lining the avenue, each leaving a warm pool on the snow. */
function AvenueLanterns() {
  const built = useMemo(() => {
    const b = new GeometryBucket();
    const glows: GlowSpec[] = [];
    const pools: { x: number; y: number; z: number; radius: number; color: string; strength?: number }[] = [];
    for (let z = 66; z > PZ + 22; z -= 12) {
      for (const s of [-1, 1]) {
        const x = s * 5.2;
        const y = ground(x, z);
        b.add("iron", paint(new THREE.CylinderGeometry(0.08, 0.12, 3.2, 8), "#1d1b22"), m4(x, y + 1.6, z));
        b.add("iron", paint(new THREE.ConeGeometry(0.42, 0.4, 6), "#1d1b22"), m4(x, y + 3.85, z));
        b.add("glow", paint(new THREE.CylinderGeometry(0.28, 0.22, 0.55, 6), "#ffd08a"), m4(x, y + 3.4, z));
        glows.push({ position: [x, y + 3.4, z], color: "#ffaa55", size: 4.5, flicker: 0.35, base: 0.85 });
        pools.push({ x, y: y + 0.05, z, radius: 4.5, color: "#ff9a40", strength: 0.55 });
      }
    }
    return { iron: b.build("iron")!, glow: b.build("glow")!, glows, pools };
  }, []);
  const iron = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.4 }), []);
  const glow = useMemo(() => glowMaterial(2.2), []);
  return (
    <group>
      <mesh geometry={built.iron} material={iron} castShadow />
      <mesh geometry={built.glow} material={glow} />
      <GlowField glows={built.glows} />
      <LightPools pools={built.pools} />
    </group>
  );
}
