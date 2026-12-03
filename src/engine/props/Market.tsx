"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { heightAt, STALLS, type StallSpec } from "../layout";
import { createSnowMaterial } from "../materials/shared";
import { GlowField, LightPools, type GlowSpec } from "../scene/Glow";
import { GeometryBucket, m4, paint } from "../utils/geometry";
import { mulberry32, pick, range, type Rng } from "../utils/random";
import { stripeTexture } from "../utils/textures";
import { BulbField, festoon, type Bulb } from "./Bulbs";

const CANOPY = {
  red: ["#a3161f", "#f1e8d8"],
  green: ["#1d4d34", "#f1e8d8"],
  gold: ["#b5822e", "#f6ecd4"],
} as const;

const STRING_COLORS = ["#ffcf8a", "#ffcf8a", "#ff5a4a", "#7dff9a", "#ffb04a", "#fff0cf"];

/**
 * Wooden market chalets with striped awnings, snow on the roofs, goods on
 * the counters, and festoon lights strung between them and across the path.
 */
export function Market() {
  const built = useMemo(() => {
    const bucket = new GeometryBucket();
    const bulbs: Bulb[] = [];
    const glows: GlowSpec[] = [];
    const pools: { x: number; y: number; z: number; radius: number; color: string; strength?: number }[] = [];
    const anchors: THREE.Vector3[] = [];
    STALLS.forEach((spec) => buildStall(bucket, spec, bulbs, glows, pools, anchors));

    // Festoons between neighbouring stalls and an arch across the path.
    const rng = mulberry32(12);
    const strings: [THREE.Vector3, THREE.Vector3, number][] = [
      [anchors[0], anchors[1], 0.5],
      [anchors[1], anchors[2], 0.5],
      [anchors[3], anchors[4], 0.5],
      [anchors[4], anchors[5], 0.5],
      [anchors[2], anchors[3], 0.9],
    ];
    const wire: THREE.BufferGeometry[] = [];
    for (const [a, b, sag] of strings) {
      const pts = festoon(a, b, sag, 0.42);
      pts.forEach((p, i) => {
        if (i === 0 || i === pts.length - 1) return;
        bulbs.push({ position: p.clone().add(new THREE.Vector3(0, -0.08, 0)), color: pick(rng, STRING_COLORS), phase: rng() });
      });
      wire.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 3, 0.012, 3));
    }
    wire.forEach((w) => bucket.add("painted", paint(w, "#1b1a1c")));

    return {
      painted: bucket.build("painted")!,
      snow: bucket.build("snow")!,
      red: bucket.build("canopy-red")!,
      green: bucket.build("canopy-green")!,
      gold: bucket.build("canopy-gold")!,
      warm: bucket.build("warm")!,
      bulbs,
      glows,
      pools,
    };
  }, []);

  const materials = useMemo(() => {
    const canopy = (k: keyof typeof CANOPY) => {
      const tex = stripeTexture(CANOPY[k][0], CANOPY[k][1]);
      return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, side: THREE.DoubleSide });
    };
    return {
      painted: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 }),
      snow: createSnowMaterial(),
      red: canopy("red"),
      green: canopy("green"),
      gold: canopy("gold"),
      warm: new THREE.MeshStandardMaterial({
        vertexColors: true,
        emissive: "#ff9a4a",
        emissiveIntensity: 0.9,
        roughness: 0.9,
      }),
    };
  }, []);

  return (
    <group>
      <mesh geometry={built.painted} material={materials.painted} castShadow receiveShadow />
      <mesh geometry={built.snow} material={materials.snow} castShadow receiveShadow />
      <mesh geometry={built.red} material={materials.red} castShadow receiveShadow />
      <mesh geometry={built.green} material={materials.green} castShadow receiveShadow />
      <mesh geometry={built.gold} material={materials.gold} castShadow receiveShadow />
      <mesh geometry={built.warm} material={materials.warm} />
      <BulbField bulbs={built.bulbs} radius={0.07} intensity={4.5} twinkle={0.25} />
      <GlowField glows={built.glows} intensity={1.1} />
      <LightPools pools={built.pools} />
    </group>
  );
}

function buildStall(
  bucket: GeometryBucket,
  spec: StallSpec,
  bulbs: Bulb[],
  glows: GlowSpec[],
  pools: { x: number; y: number; z: number; radius: number; color: string; strength?: number }[],
  anchors: THREE.Vector3[],
) {
  const rng = mulberry32(spec.seed);
  const W = 3.0;
  const D = 2.0;
  const H = 2.5;
  const y0 = heightAt(spec.x, spec.z) - 0.05;
  const world = m4(spec.x, y0, spec.z, 0, spec.rotation, 0);
  const add = (key: string, g: THREE.BufferGeometry, local = new THREE.Matrix4()) =>
    bucket.add(key, g, world.clone().multiply(local));
  const toWorld = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(world);
  const wood = ["#7a5236", "#6b4630", "#835a3b"][spec.seed % 3];

  // Floor deck, posts, side and back walls with board seams.
  add("painted", paint(new THREE.BoxGeometry(W + 0.3, 0.2, D + 0.3), "#4d3626"), m4(0, 0.1, 0));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      add("painted", paint(new THREE.BoxGeometry(0.14, H, 0.14), "#4a3122"), m4(sx * (W / 2), H / 2, sz * (D / 2)));
    }
  }
  add("painted", paint(new THREE.BoxGeometry(W, H, 0.1), wood, 0.08, rng), m4(0, H / 2, -D / 2));
  for (let i = -6; i <= 6; i++) {
    add("painted", paint(new THREE.BoxGeometry(0.02, H, 0.02), "#3e2a1d"), m4((i / 6) * (W / 2 - 0.1), H / 2, -D / 2 + 0.06));
  }
  for (const sx of [-1, 1]) {
    add("painted", paint(new THREE.BoxGeometry(0.1, H, D), wood, 0.08, rng), m4(sx * (W / 2), H / 2, 0));
  }
  // Warm interior back panel: the glow of lamps inside the chalet.
  add("warm", paint(new THREE.PlaneGeometry(W - 0.3, H - 0.6), "#c98a4a"), m4(0, H / 2 + 0.1, -D / 2 + 0.08));

  // Counter with a snowy lip.
  add("painted", paint(new THREE.BoxGeometry(W - 0.1, 1.0, 0.5), wood, 0.1, rng), m4(0, 0.6, D / 2 - 0.25));
  add("painted", paint(new THREE.BoxGeometry(W + 0.1, 0.08, 0.7), "#5a3c28"), m4(0, 1.14, D / 2 - 0.2));
  add("snow", paint(new RoundedBoxGeometry(W * 0.25, 0.06, 0.3, 2, 0.02), "#ffffff"), m4(-W * 0.38, 1.2, D / 2 + 0.03));

  // Goods on the counter and shelves.
  addGoods(add, rng, W, D);

  // Gabled, striped awning with a scalloped valance and a snow blanket.
  const pitch = 0.42;
  const half = D / 2 + 0.55;
  const slope = half / Math.cos(pitch);
  const ridgeY = H + Math.tan(pitch) * half;
  const canopyKey = `canopy-${spec.canopy}`;
  for (const side of [-1, 1]) {
    const roof = new THREE.BoxGeometry(W + 0.6, 0.06, slope);
    roof.translate(0, 0, side * slope / 2);
    const local = m4(0, ridgeY, 0, side * pitch, 0, 0);
    add(canopyKey, roof, local);
    const snow = new RoundedBoxGeometry(W + 0.5, 0.22, slope - 0.05, 2, 0.09);
    snow.translate(0, 0.13, side * (slope / 2 - 0.02));
    add("snow", paint(snow, "#ffffff"), local);
  }
  add("snow", paint(new THREE.CapsuleGeometry(0.14, W + 0.3, 3, 8).rotateZ(Math.PI / 2), "#ffffff"), m4(0, ridgeY + 0.16, 0));
  // Gable triangles in wood.
  const gable = new THREE.Shape();
  gable.moveTo(-half + 0.55, 0);
  gable.lineTo(half - 0.55, 0);
  gable.lineTo(0, ridgeY - H - 0.02);
  gable.closePath();
  for (const sx of [-1, 1]) {
    const g = new THREE.ShapeGeometry(gable);
    g.rotateY(Math.PI / 2);
    add("painted", paint(g, wood), m4(sx * (W / 2 + 0.06), H, 0, 0, sx < 0 ? Math.PI : 0, 0));
  }
  // Scalloped valance along the front eave.
  const eaveY = ridgeY - Math.tan(pitch) * half;
  const scallops = 9;
  for (let i = 0; i < scallops; i++) {
    const s = new THREE.CircleGeometry((W + 0.6) / scallops / 2, 10, Math.PI, Math.PI);
    add(canopyKey, s, m4(-((W + 0.6) / 2) + ((i + 0.5) * (W + 0.6)) / scallops, eaveY - 0.02, half + 0.02));
  }
  // Wooden sign above the counter.
  add("painted", paint(new THREE.BoxGeometry(1.4, 0.36, 0.06), "#3d2a1d"), m4(0, H + 0.05, half - 0.1));
  add("painted", paint(new THREE.BoxGeometry(1.2, 0.2, 0.065), "#d8c8a0"), m4(0, H + 0.05, half - 0.09));
  // Little fir sprigs on the corners.
  for (const sx of [-1, 1]) {
    add("painted", paint(new THREE.ConeGeometry(0.28, 0.8, 7), "#1f4a2c"), m4(sx * (W / 2 + 0.25), 0.4, D / 2 + 0.3));
  }

  // Fairy lights along the eave.
  const left = toWorld(-W / 2 - 0.3, eaveY - 0.05, half);
  const right = toWorld(W / 2 + 0.3, eaveY - 0.05, half);
  festoon(left, right, 0.18, 0.3).forEach((p) =>
    bulbs.push({ position: p, color: pick(rng, ["#ffcf8a", "#ffcf8a", "#fff0cf", "#ffb04a"]), phase: rng() }),
  );
  anchors.push(toWorld(0, ridgeY + 0.05, half * 0.2));

  // Interior lamp: a halo and a pool of warm light on the snow in front.
  const lamp = toWorld(0, H - 0.35, 0);
  glows.push({ position: [lamp.x, lamp.y, lamp.z], color: "#ffb35c", size: 3.2, flicker: 0.35 });
  const pool = toWorld(0, 0, D / 2 + 1.4);
  pools.push({ x: pool.x, y: heightAt(pool.x, pool.z), z: pool.z, radius: 3.6, color: "#ff9a48", strength: 0.38 });
}

function addGoods(add: (key: string, g: THREE.BufferGeometry, local?: THREE.Matrix4) => void, rng: Rng, W: number, D: number) {
  const top = 1.2;
  const z = D / 2 - 0.25;
  const kind = Math.floor(rng() * 3);
  for (let i = 0; i < 9; i++) {
    const x = -W / 2 + 0.35 + (i / 8) * (W - 0.7);
    if (kind === 0) {
      // Gingerbread hearts and stars on trays.
      const g = new THREE.CylinderGeometry(0.12, 0.12, 0.04, 8);
      add("painted", paint(g, "#9a5a2c"), m4(x, top + 0.02, z + range(rng, -0.1, 0.1)));
      add("painted", paint(new THREE.TorusGeometry(0.08, 0.008, 4, 12).rotateX(Math.PI / 2), "#f4eee2"), m4(x, top + 0.045, z));
    } else if (kind === 1) {
      // Glass baubles in boxes.
      add("painted", paint(new THREE.SphereGeometry(0.09, 10, 8), pick(rng, ["#9e1622", "#c9a24a", "#1d3a6b", "#e8e2d6"])), m4(x, top + 0.1, z));
    } else {
      // Mugs of mulled wine and candles.
      add("painted", paint(new THREE.CylinderGeometry(0.07, 0.06, 0.14, 10), pick(rng, ["#b3121f", "#efe8dc", "#1f4a2c"])), m4(x, top + 0.07, z));
    }
  }
  // Shelves of produce against the back wall.
  for (let s = 0; s < 2; s++) {
    const y = 1.35 + s * 0.5;
    add("painted", paint(new THREE.BoxGeometry(W - 0.4, 0.05, 0.3), "#4a3122"), m4(0, y, -D / 2 + 0.25));
    for (let i = 0; i < 7; i++) {
      const x = -W / 2 + 0.4 + (i / 6) * (W - 0.8);
      const h = range(rng, 0.12, 0.3);
      add(
        "painted",
        paint(new THREE.BoxGeometry(0.22, h, 0.18), pick(rng, ["#c9a24a", "#9e1622", "#e8e2d6", "#2f5a44", "#8a5a3a"])),
        m4(x, y + h / 2 + 0.03, -D / 2 + 0.25),
      );
    }
  }
}
