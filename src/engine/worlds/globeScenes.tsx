"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { applyWindSway, createSnowMaterial } from "../materials/shared";
import { GlowField, type GlowSpec } from "../scene/Glow";
import { conifer, GeometryBucket, m4, paint } from "../utils/geometry";
import { mulberry32 } from "../utils/random";

/*
 * Scenes that can sit inside the snow globe. All are modelled in "village
 * metres" on a disc of radius ~17.8 and scaled down by the globe, so they
 * share the same generators and materials as the big world.
 */

export type GlobeScene = "village" | "snowman" | "reindeer";

const EDGE_IN = 13.5;
const EDGE_OUT = 17.8;

/** Height of the snowy floor: flat in the middle, rolling off at the glass. */
export function groundHeight(x: number, z: number) {
  const r = Math.hypot(x, z);
  const k = THREE.MathUtils.smoothstep(r, EDGE_IN, EDGE_OUT);
  return (Math.sin(x * 0.7) * Math.cos(z * 0.6) * 0.18 + 0.05) * (1 - k) - k * k * 1.2;
}

export function miniGround(radius: number) {
  const disc = new THREE.CircleGeometry(radius, 72, 0, Math.PI * 2);
  disc.rotateX(-Math.PI / 2);
  const pos = disc.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, groundHeight(pos.getX(i), pos.getZ(i)));
  disc.computeVertexNormals();
  return paint(disc, "#ffffff");
}

/** A ring of small firs at the given compass angles (degrees). */
export function miniTrees(angles: number[], seed = 61, radius: [number, number] = [13.8, 15.2]) {
  const rng = mulberry32(seed);
  const trees = angles.map((deg, i) => {
    const a = ((deg + (rng() - 0.5) * 10) * Math.PI) / 180;
    const r = radius[0] + rng() * (radius[1] - radius[0]);
    const h = 4.5 + rng() * 2.5;
    const g = conifer({ height: h, radius: h * 0.32, tiers: 4, rng, snow: 0.3, green: "#1d4a2c", branches: 8 });
    g.rotateY(i);
    const x = Math.sin(a) * r;
    const z = Math.cos(a) * r;
    g.translate(x, groundHeight(x, z) - 0.15, z);
    return g;
  });
  return mergeGeometries(trees, false);
}

const treeMaterial = () =>
  applyWindSway(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), 0, 10);

/** Cylinder from a to b, for sticks, antlers and posts. */
function limb(a: THREE.Vector3, b: THREE.Vector3, r0: number, r1 = r0, seg = 8) {
  const len = a.distanceTo(b);
  const g = new THREE.CylinderGeometry(r1, r0, len, seg);
  g.translate(0, len / 2, 0);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  g.applyQuaternion(q);
  g.translate(a.x, a.y, a.z);
  return g;
}

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

function present(bucket: GeometryBucket, x: number, z: number, w: number, h: number, box: string, ribbon: string, rot = 0) {
  const y = groundHeight(x, z) - 0.05;
  const at = m4(x, y, z, 0, rot, 0);
  bucket.add("painted", paint(new THREE.BoxGeometry(w, h, w), box), at.clone().multiply(m4(0, h / 2, 0)));
  bucket.add("painted", paint(new THREE.BoxGeometry(w * 1.02, h * 1.02, w * 0.22), ribbon), at.clone().multiply(m4(0, h / 2, 0)));
  bucket.add("painted", paint(new THREE.BoxGeometry(w * 0.22, h * 1.02, w * 1.02), ribbon), at.clone().multiply(m4(0, h / 2, 0)));
  const bow = new THREE.TorusGeometry(w * 0.16, w * 0.06, 6, 12);
  bucket.add("painted", paint(bow, ribbon), at.clone().multiply(m4(-w * 0.12, h + w * 0.1, 0, 0, 0, 0.6)));
  bucket.add("painted", paint(bow.clone(), ribbon), at.clone().multiply(m4(w * 0.12, h + w * 0.1, 0, 0, 0, -0.6)));
}

function lamppost(bucket: GeometryBucket, glows: GlowSpec[], x: number, z: number) {
  const y = groundHeight(x, z);
  const iron = "#1c1b20";
  bucket.add("painted", paint(new THREE.CylinderGeometry(0.22, 0.32, 0.6, 10), iron), m4(x, y + 0.3, z));
  bucket.add("painted", paint(new THREE.CylinderGeometry(0.1, 0.13, 6, 10), iron), m4(x, y + 3.3, z));
  bucket.add("painted", paint(new THREE.CylinderGeometry(0.55, 0.38, 1.0, 6), "#ffd89a"), m4(x, y + 6.8, z));
  bucket.add("painted", paint(new THREE.ConeGeometry(0.75, 0.6, 6), iron), m4(x, y + 7.6, z));
  bucket.add("snow", paint(new THREE.SphereGeometry(0.62, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2.4), "#ffffff"), m4(x, y + 7.75, z));
  glows.push({ position: [x, y + 6.8, z], color: "#ffbb66", size: 7, flicker: 0.25, base: 0.7 });
  glows.push({ position: [x, y + 6.8, z], color: "#fff1cf", size: 1.6, flicker: 0.1, base: 0.8 });
}

/** Warm twinkling bulbs spiralling round a fir. */
function treeLights(glows: GlowSpec[], x: number, z: number, h: number, r: number) {
  const n = 26;
  const base = groundHeight(x, z);
  const colors = ["#ffcf7a", "#ff6b5a", "#fff2cf", "#7fd6c2"];
  for (let i = 0; i < n; i++) {
    const k = i / n;
    const a = k * Math.PI * 7;
    const rr = r * (1 - k) * 0.95 + 0.2;
    glows.push({
      position: [x + Math.sin(a) * rr, base + h * 0.18 + k * h * 0.75, z + Math.cos(a) * rr],
      color: colors[i % colors.length],
      size: 0.9,
      flicker: 0.5,
      base: 0.5,
    });
  }
}

/* ------------------------------------------------------------------------ */

/** A jolly snowman in a top hat, with presents, a lamppost and a lit fir. */
export function SnowmanScene() {
  const built = useMemo(() => {
    const bucket = new GeometryBucket();
    const glows: GlowSpec[] = [];
    const coal = "#17161a";
    const sx = 0.5;
    const sz = 1.5;
    const y0 = groundHeight(sx, sz);
    const at = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => m4(sx + x, y0 + y, sz + z, rx, ry, rz);
    // Body.
    bucket.add("snow", paint(new THREE.SphereGeometry(4, 36, 24), "#ffffff"), at(0, 3.4, 0));
    bucket.add("snow", paint(new THREE.SphereGeometry(3, 32, 22), "#ffffff"), at(0, 8.5, 0));
    bucket.add("snow", paint(new THREE.SphereGeometry(2.15, 30, 20), "#ffffff"), at(0, 12.5, 0));
    // Face.
    for (const s of [-1, 1]) bucket.add("painted", paint(new THREE.SphereGeometry(0.28, 10, 8), coal), at(s * 0.72, 12.95, 1.85));
    const nose = new THREE.ConeGeometry(0.32, 2.1, 12);
    nose.rotateX(Math.PI / 2);
    bucket.add("painted", paint(nose, "#e8752a"), at(0, 12.45, 3.0));
    for (let i = 0; i < 5; i++) {
      const t = (i - 2) / 2;
      bucket.add("painted", paint(new THREE.SphereGeometry(0.17, 8, 6), coal), at(t * 0.85, 11.55 - (1 - t * t) * 0.35, 1.92 - Math.abs(t) * 0.2));
    }
    // Buttons.
    for (let i = 0; i < 3; i++) {
      const a = 0.35 - i * 0.35;
      bucket.add("painted", paint(new THREE.SphereGeometry(0.32, 10, 8), coal), at(0, 8.5 + Math.sin(a) * 3, Math.cos(a) * 2.95));
    }
    // Top hat, tipped jauntily.
    const hat = at(0.2, 14.3, -0.1, -0.08, 0, -0.14);
    bucket.add("painted", paint(new THREE.CylinderGeometry(2.3, 2.3, 0.22, 28), coal), hat);
    bucket.add("painted", paint(new THREE.CylinderGeometry(1.5, 1.6, 2.5, 28), coal), hat.clone().multiply(m4(0, 1.3, 0)));
    bucket.add("painted", paint(new THREE.CylinderGeometry(1.62, 1.65, 0.5, 28), "#a51d2d"), hat.clone().multiply(m4(0, 0.45, 0)));
    const holly = new THREE.SphereGeometry(0.22, 8, 6);
    for (const [dx, dy] of [[0.5, 0.5], [0.85, 0.4], [0.7, 0.75]]) bucket.add("painted", paint(holly.clone(), "#c4202e"), hat.clone().multiply(m4(dx, dy, 1.5)));
    // Scarf.
    const scarf = new THREE.TorusGeometry(2.0, 0.55, 12, 32);
    scarf.rotateX(Math.PI / 2);
    bucket.add("painted", paint(scarf, "#2f6a8a"), at(0, 10.8, 0));
    bucket.add("painted", paint(new THREE.BoxGeometry(0.95, 3.2, 0.35, 1, 4, 1), "#2f6a8a"), at(1.3, 9.3, 2.0, 0.1, 0, 0.28));
    for (let i = 0; i < 4; i++) bucket.add("painted", paint(new THREE.BoxGeometry(0.96, 0.25, 0.36), "#f2ede2"), at(1.3 + (i - 1.5) * 0.24 * 0.28, 8.3 + i * 0.75, 2.02, 0.1, 0, 0.28));
    // Stick arms with twigs.
    const twig = "#4a3020";
    for (const s of [-1, 1]) {
      const a = v(sx + s * 2.6, y0 + 9.2, sz);
      const b = v(sx + s * 7.2, y0 + 11.6 + (s > 0 ? 1.2 : -0.2), sz + 0.4);
      bucket.add("painted", paint(limb(a, b, 0.2, 0.12), twig));
      const m = a.clone().lerp(b, 0.7);
      bucket.add("painted", paint(limb(m, m.clone().add(v(s * 1.2, 1.4, 0)), 0.12, 0.06), twig));
      bucket.add("painted", paint(limb(b, b.clone().add(v(s * 0.9, 0.8, 0.2)), 0.1, 0.05), twig));
      bucket.add("painted", paint(limb(b, b.clone().add(v(s * 1.0, -0.4, 0.3)), 0.1, 0.05), twig));
    }
    // A little pile of snowballs and some presents.
    for (const [x, z, r] of [[-6, 4.5, 0.9], [-5, 5.4, 0.8], [-5.6, 4.9, 0.7]]) {
      bucket.add("snow", paint(new THREE.SphereGeometry(r, 16, 12), "#ffffff"), m4(x, groundHeight(x, z) + r * 0.7 + (r < 0.75 ? 1.0 : 0), z));
    }
    present(bucket, 5.4, 4.6, 2.0, 1.7, "#a51d2d", "#f3dca6", 0.4);
    present(bucket, 7.2, 3.0, 1.5, 1.2, "#e7c27a", "#a51d2d", -0.3);
    present(bucket, 6.0, 6.4, 1.2, 1.0, "#2f6a8a", "#f3dca6", 0.9);
    lamppost(bucket, glows, -7.5, -3.5);

    // A lit fir behind the snowman.
    const fir = conifer({ height: 11, radius: 3.6, tiers: 5, rng: mulberry32(9), snow: 0.3, green: "#1d4a2c", branches: 9 });
    fir.translate(6.5, groundHeight(6.5, -6) - 0.1, -6);
    treeLights(glows, 6.5, -6, 11, 3.6);
    bucket.add("painted", paint(new THREE.OctahedronGeometry(0.55), "#ffd77a"), m4(6.5, groundHeight(6.5, -6) + 11.3, -6));
    glows.push({ position: [6.5, groundHeight(6.5, -6) + 11.3, -6], color: "#ffc66b", size: 3.5, flicker: 0.1, base: 0.7 });

    return {
      painted: bucket.build("painted")!,
      snow: bucket.build("snow")!,
      trees: mergeGeometries([miniTrees([20, 70, 120, 160, 205, 250, 290, 330], 71), fir], false),
      glows,
    };
  }, []);
  return <SceneMeshes built={built} />;
}

/* ------------------------------------------------------------------------ */

const FUR = "#7a5236";
const FUR_LIGHT = "#d9c2a0";
const ANTLER = "#d8c4a0";

/** A stylised reindeer facing +x, standing on y = 0. */
function reindeer(bucket: GeometryBucket, world: THREE.Matrix4, antlers: boolean) {
  const add = (g: THREE.BufferGeometry, color: string, local?: THREE.Matrix4) =>
    bucket.add("painted", paint(g, color), local ? world.clone().multiply(local) : world);
  const body = new THREE.CapsuleGeometry(1.55, 3.4, 8, 20);
  body.rotateZ(Math.PI / 2);
  add(body, FUR, m4(0, 5.3, 0));
  add(new THREE.SphereGeometry(1.35, 18, 14), FUR_LIGHT, m4(2.3, 5.2, 0));
  add(new THREE.SphereGeometry(0.5, 12, 10), FUR_LIGHT, m4(-2.6, 6.0, 0));
  for (const [x, z] of [[1.8, 0.75], [1.8, -0.75], [-1.7, 0.8], [-1.7, -0.8]]) {
    add(new THREE.CapsuleGeometry(0.4, 3.2, 6, 12), FUR, m4(x, 2.4, z));
    add(new THREE.CylinderGeometry(0.42, 0.46, 0.55, 12), "#2a1d15", m4(x, 0.28, z));
  }
  add(limb(v(2.4, 5.8, 0), v(3.4, 8.2, 0), 0.85, 0.7, 14), FUR);
  const head = new THREE.SphereGeometry(1.0, 20, 16);
  head.scale(1.45, 0.95, 0.9);
  add(head, FUR, m4(3.9, 8.6, 0, 0, 0, -0.25));
  add(new THREE.SphereGeometry(0.62, 14, 10), FUR_LIGHT, m4(5.1, 8.15, 0));
  add(new THREE.SphereGeometry(0.3, 12, 10), "#2a1512", m4(5.65, 8.3, 0));
  for (const s of [-1, 1]) {
    add(new THREE.SphereGeometry(0.15, 10, 8), "#120c0a", m4(4.35, 9.0, s * 0.68));
    const ear = new THREE.SphereGeometry(0.5, 10, 8);
    ear.scale(0.35, 1, 0.5);
    add(ear, FUR, m4(3.2, 9.4, s * 0.85, s * 0.7, 0, 0.3));
    if (antlers) {
      const a = v(3.4, 9.4, s * 0.45);
      const b = v(3.0, 11.2, s * 1.2);
      const c = v(2.3, 12.8, s * 1.9);
      const d = v(1.6, 13.9, s * 2.2);
      add(limb(a, b, 0.16, 0.13), ANTLER);
      add(limb(b, c, 0.13, 0.1), ANTLER);
      add(limb(c, d, 0.1, 0.06), ANTLER);
      add(limb(b, b.clone().add(v(0.9, 1.1, s * 0.15)), 0.09, 0.05), ANTLER);
      add(limb(c, c.clone().add(v(0.8, 1.0, s * 0.1)), 0.08, 0.04), ANTLER);
      add(limb(c, c.clone().add(v(-0.6, 0.9, s * 0.3)), 0.07, 0.04), ANTLER);
    }
  }
  // A red harness with a little gold bell.
  const collar = new THREE.TorusGeometry(0.95, 0.18, 8, 20);
  collar.rotateY(Math.PI / 2);
  add(collar, "#a51d2d", m4(2.9, 7.0, 0, 0, 0, -0.65));
  add(new THREE.SphereGeometry(0.3, 12, 10), "#e2b04a", m4(3.6, 6.3, 0));
}

/** Two reindeer and a little red sleigh full of presents. */
export function ReindeerScene() {
  const built = useMemo(() => {
    const bucket = new GeometryBucket();
    const glows: GlowSpec[] = [];
    reindeer(bucket, m4(0.5, groundHeight(0.5, 1.5) - 0.1, 1.5, 0, -0.25, 0, 1.25), true);
    const fawn = new THREE.Matrix4().multiplyMatrices(m4(8.2, groundHeight(8.2, 4.2) - 0.05, 4.2, 0, Math.PI + 0.5, 0), new THREE.Matrix4().makeScale(0.75, 0.75, 0.75));
    reindeer(bucket, fawn, false);

    // Sleigh, behind the reindeer.
    const sleigh = m4(-7.6, groundHeight(-7.6, 0) + 0.2, -0.8, 0, -0.25, 0);
    const side = new THREE.Shape();
    side.moveTo(-2.8, 1.2);
    side.lineTo(2.0, 1.2);
    side.quadraticCurveTo(3.5, 1.4, 3.3, 3.3);
    side.lineTo(2.7, 3.3);
    side.quadraticCurveTo(2.5, 2.3, 1.6, 2.6);
    side.lineTo(-1.6, 2.6);
    side.quadraticCurveTo(-2.6, 3.0, -2.3, 4.6);
    side.lineTo(-3.0, 4.6);
    side.quadraticCurveTo(-3.5, 2.2, -2.8, 1.2);
    const body = new THREE.ExtrudeGeometry(side, { depth: 3, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 2, curveSegments: 16 });
    body.translate(0, 0, -1.5);
    bucket.add("painted", paint(body, "#a51d2d"), sleigh);
    const gold = "#d9a84a";
    for (const z of [-1.4, 1.4]) {
      const runner = new THREE.CatmullRomCurve3([v(-3.6, 0.3, z), v(0, 0.25, z), v(2.6, 0.3, z), v(3.7, 0.9, z), v(3.6, 1.8, z), v(3.1, 1.9, z)]);
      bucket.add("painted", paint(new THREE.TubeGeometry(runner, 40, 0.15, 8), gold), sleigh);
      for (const x of [-2.2, 0, 1.8]) bucket.add("painted", paint(new THREE.CylinderGeometry(0.1, 0.1, 1.0, 8), gold), sleigh.clone().multiply(m4(x, 0.75, z)));
    }
    bucket.add("painted", paint(new THREE.BoxGeometry(5.0, 0.12, 3.1), gold), sleigh.clone().multiply(m4(-0.3, 2.62, 0)));
    // Presents piled in the sleigh.
    const pile: [number, number, number, number, string, string][] = [
      [-1.4, 0.0, 1.5, 1.4, "#2f6a8a", "#f3dca6"],
      [0.2, -0.5, 1.3, 1.1, "#e7c27a", "#a51d2d"],
      [0.4, 0.7, 1.0, 1.5, "#2f5a44", "#f3dca6"],
      [-0.6, 0.4, 0.9, 0.8, "#f2ede2", "#a51d2d"],
    ];
    for (const [x, z, w, h, c, r] of pile) {
      const base = sleigh.clone().multiply(m4(x, 2.6 + (h < 1 ? 1.3 : 0), z, 0, x, 0));
      bucket.add("painted", paint(new THREE.BoxGeometry(w, h, w), c), base.clone().multiply(m4(0, h / 2, 0)));
      bucket.add("painted", paint(new THREE.BoxGeometry(w * 1.02, h * 1.02, w * 0.22), r), base.clone().multiply(m4(0, h / 2, 0)));
    }
    // Reins from the harness to the sleigh.
    const reinStart = new THREE.Vector3(2.9, 7.0, 0).applyMatrix4(m4(0.5, groundHeight(0.5, 1.5) - 0.1, 1.5, 0, -0.25, 0, 1.25));
    for (const z of [-1.2, 1.2]) {
      const end = new THREE.Vector3(3.1, 2.4, z).applyMatrix4(sleigh);
      const mid = reinStart.clone().lerp(end, 0.5).add(v(0, -0.8, 0));
      const curve = new THREE.QuadraticBezierCurve3(reinStart, mid, end);
      bucket.add("painted", paint(new THREE.TubeGeometry(curve, 20, 0.07, 6), "#5a2e1c"));
    }
    // Sleigh lantern.
    const lantern = new THREE.Vector3(3.3, 3.9, 1.2).applyMatrix4(sleigh);
    bucket.add("painted", paint(new THREE.CylinderGeometry(0.3, 0.25, 0.6, 6), "#ffd89a"), m4(lantern.x, lantern.y, lantern.z));
    glows.push({ position: [lantern.x, lantern.y, lantern.z], color: "#ffbb66", size: 4, flicker: 0.4, base: 0.8 });

    lamppost(bucket, glows, 8.5, -4.5);
    const fir = conifer({ height: 10, radius: 3.3, tiers: 5, rng: mulberry32(12), snow: 0.3, green: "#1d4a2c", branches: 9 });
    fir.translate(-4, groundHeight(-4, -8) - 0.1, -8);
    treeLights(glows, -4, -8, 10, 3.3);
    bucket.add("painted", paint(new THREE.CylinderGeometry(0.9, 1.0, 4.5, 14), "#6b4a2f"), m4(-8.5, groundHeight(-8.5, 7) + 0.7, 7, Math.PI / 2, 0.8, 0));

    return {
      painted: bucket.build("painted")!,
      snow: bucket.build("snow")!,
      trees: mergeGeometries([miniTrees([15, 60, 105, 150, 195, 240, 285, 325], 83), fir], false),
      glows,
    };
  }, []);
  return <SceneMeshes built={built} />;
}

function SceneMeshes({
  built,
}: {
  built: { painted: THREE.BufferGeometry; snow: THREE.BufferGeometry; trees: THREE.BufferGeometry; glows: GlowSpec[] };
}) {
  const ground = useMemo(() => miniGround(1.07 / 0.06), []);
  const materials = useMemo(
    () => ({
      painted: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }),
      snow: createSnowMaterial({ sparkle: 0.6 }),
      trees: treeMaterial(),
    }),
    [],
  );
  const breathe = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    // The tiniest settle, as if the figures were just placed.
    if (breathe.current) breathe.current.scale.y = 1 + Math.sin(clock.elapsedTime * 1.2) * 0.002;
  });
  return (
    <group>
      <mesh geometry={ground} material={materials.snow} receiveShadow />
      <group ref={breathe}>
        <mesh geometry={built.painted} material={materials.painted} castShadow receiveShadow />
        <mesh geometry={built.snow} material={materials.snow} castShadow receiveShadow />
      </group>
      <mesh geometry={built.trees} material={materials.trees} castShadow receiveShadow />
      <GlowField glows={built.glows} intensity={1.15} />
    </group>
  );
}
