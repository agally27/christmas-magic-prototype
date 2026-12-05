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

export type GlobeScene = "village" | "snowman" | "reindeer" | "gingerbread" | "tree";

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

/* ------------------------------------------------------------------------ */

/** A red-and-white striped cane: hook at the top, standing on the ground. */
function candyCane(bucket: GeometryBucket, x: number, z: number, h: number, ry: number, r = 0.22) {
  const y = groundHeight(x, z) - 0.2;
  const hook = 0.75;
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 10; i++) pts.push(v(0, (i / 10) * h, 0));
  for (let i = 1; i <= 12; i++) {
    const a = (i / 12) * Math.PI;
    pts.push(v(hook - Math.cos(a) * hook, h + Math.sin(a) * hook, 0));
  }
  pts.push(v(hook * 2, h - 0.5, 0));
  const at = m4(x, y, z, 0, ry, 0);
  for (let i = 0; i < pts.length - 1; i++) {
    bucket.add("painted", paint(limb(pts[i], pts[i + 1], r, r, 10), i % 2 ? "#f6f1e8" : "#c4202e"), at);
    bucket.add("painted", paint(new THREE.SphereGeometry(r, 10, 8), i % 2 ? "#f6f1e8" : "#c4202e"), at.clone().multiply(m4(pts[i + 1].x, pts[i + 1].y, pts[i + 1].z)));
  }
}

function lollipop(bucket: GeometryBucket, x: number, z: number, h: number, colors: [string, string]) {
  const y = groundHeight(x, z) - 0.2;
  bucket.add("painted", paint(limb(v(x, y, z), v(x, y + h, z), 0.12), "#f6f1e8"));
  const face = m4(x, y + h + 1.0, z, Math.PI / 2, 0, 0);
  bucket.add("painted", paint(new THREE.CylinderGeometry(1.1, 1.1, 0.35, 28), colors[0]), face);
  bucket.add("painted", paint(new THREE.CylinderGeometry(0.75, 0.75, 0.4, 28), colors[1]), face);
  bucket.add("painted", paint(new THREE.CylinderGeometry(0.38, 0.38, 0.45, 20), colors[0]), face);
}

const GUMDROPS = ["#d9334a", "#f2b632", "#3c9a5b", "#7b4fc9", "#f07a2a", "#e8559a"];

/** A gingerbread cottage iced with snow, candy canes and a gingerbread man. */
export function GingerbreadScene() {
  const built = useMemo(() => {
    const bucket = new GeometryBucket();
    const glows: GlowSpec[] = [];
    const rng = mulberry32(17);
    const ginger = "#a8612f";
    const cx = 0.5;
    const cz = -1.5;
    const y0 = groundHeight(cx, cz) - 0.15;
    const at = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => m4(cx + x, y0 + y, cz + z, rx, ry, rz);
    const W = 5; // half width
    const D = 4; // half depth
    const EAVE = 6;
    const RIDGE = 10.2;

    // Walls: the house's profile extruded front to back.
    const profile = new THREE.Shape();
    profile.moveTo(-W, 0);
    profile.lineTo(W, 0);
    profile.lineTo(W, EAVE);
    profile.lineTo(0, RIDGE);
    profile.lineTo(-W, EAVE);
    profile.closePath();
    const walls = new THREE.ExtrudeGeometry(profile, { depth: D * 2, bevelEnabled: true, bevelSize: 0.15, bevelThickness: 0.15, bevelSegments: 2 });
    walls.translate(0, 0, -D);
    bucket.add("painted", paint(walls, ginger), at(0, 0, 0));

    // Iced roof slabs, overhanging the walls.
    const slope = Math.atan2(RIDGE - EAVE, W);
    const run = Math.hypot(W, RIDGE - EAVE);
    for (const s of [-1, 1]) {
      const nx = Math.sin(slope) * s;
      const ny = Math.cos(slope);
      const cxs = (s * W) / 2 + nx * 0.35 + s * Math.cos(slope) * 0.55;
      const cys = (EAVE + RIDGE) / 2 + ny * 0.35 - Math.sin(slope) * 0.55;
      bucket.add("snow", paint(new THREE.BoxGeometry(run + 1.6, 0.6, D * 2 + 1.6), "#ffffff"), at(cxs, cys, 0, 0, 0, -s * slope));
      // Icing drips along the eave.
      const ex = s * (W + 1.0);
      const ey = EAVE - 0.55;
      for (let i = 0; i <= 12; i++) {
        const z = -D - 0.6 + (i / 12) * (D * 2 + 1.2);
        const r = 0.28 + rng() * 0.12;
        bucket.add("snow", paint(new THREE.SphereGeometry(r, 10, 8), "#ffffff"), at(ex, ey - r * 0.4, z));
      }
      // Rows of sweets on the roof.
      for (let row = 0; row < 2; row++) {
        const k = 0.3 + row * 0.35;
        for (let i = 0; i < 6; i++) {
          const z = -D + 0.4 + (i / 5) * (D * 2 - 0.8);
          const px = s * W * k + nx * 0.75;
          const py = RIDGE - (RIDGE - EAVE) * k + ny * 0.75;
          const drop = new THREE.SphereGeometry(0.38, 12, 8, 0, Math.PI * 2, 0, Math.PI / 1.7);
          bucket.add("painted", paint(drop, GUMDROPS[(i + row * 3 + (s > 0 ? 1 : 0)) % GUMDROPS.length]), at(px, py, z, 0, 0, -s * slope));
        }
      }
    }
    // Ridge of big gumdrops.
    for (let i = 0; i < 7; i++) {
      const z = -D + (i / 6) * D * 2;
      bucket.add("painted", paint(new THREE.SphereGeometry(0.5, 14, 10, 0, Math.PI * 2, 0, Math.PI / 1.8), GUMDROPS[i % GUMDROPS.length]), at(0, RIDGE + 0.55, z));
    }
    // Chimney with a snow cap.
    bucket.add("painted", paint(new THREE.BoxGeometry(1.4, 3.2, 1.4), "#8a4a24"), at(2.6, RIDGE - 0.6, -1.6));
    bucket.add("snow", paint(new THREE.BoxGeometry(1.7, 0.4, 1.7), "#ffffff"), at(2.6, RIDGE + 1.1, -1.6));

    // Front: door and two glowing windows, all piped with icing.
    const front = D + 0.16;
    bucket.add("painted", paint(new THREE.BoxGeometry(2.0, 3.4, 0.3), "#5b2f1c"), at(0, 1.7, front));
    const arch = new THREE.TorusGeometry(1.0, 0.13, 8, 20, Math.PI);
    bucket.add("snow", paint(arch, "#ffffff"), at(0, 3.4, front + 0.15));
    for (const s of [-1, 1]) bucket.add("snow", paint(new THREE.BoxGeometry(0.26, 3.4, 0.26), "#ffffff"), at(s * 1.0, 1.7, front + 0.15));
    bucket.add("painted", paint(new THREE.SphereGeometry(0.15, 8, 6), "#e2b04a"), at(0.6, 1.7, front + 0.2));
    for (const s of [-1, 1]) {
      const wx = s * 3.0;
      bucket.add("painted", paint(new THREE.BoxGeometry(1.7, 1.7, 0.2), "#ffd36e"), at(wx, 3.4, front));
      bucket.add("snow", paint(new THREE.BoxGeometry(2.0, 0.24, 0.3), "#ffffff"), at(wx, 4.3, front + 0.1));
      bucket.add("snow", paint(new THREE.BoxGeometry(2.0, 0.24, 0.3), "#ffffff"), at(wx, 2.5, front + 0.1));
      bucket.add("snow", paint(new THREE.BoxGeometry(0.2, 1.7, 0.3), "#ffffff"), at(wx, 3.4, front + 0.1));
      bucket.add("snow", paint(new THREE.BoxGeometry(1.7, 0.2, 0.3), "#ffffff"), at(wx, 3.4, front + 0.1));
      for (const e of [-1, 1]) bucket.add("snow", paint(new THREE.BoxGeometry(0.24, 2.0, 0.3), "#ffffff"), at(wx + e * 0.95, 3.4, front + 0.1));
      glows.push({ position: [cx + wx, y0 + 3.4, cz + front + 0.6], color: "#ffb860", size: 4.5, flicker: 0.3, base: 0.75 });
    }
    // Icing zig-zag along the walls' top edge on the front and back.
    for (const zf of [front, -front]) {
      for (let i = 0; i < 14; i++) {
        const x = -W + (i / 13) * W * 2;
        bucket.add("snow", paint(new THREE.SphereGeometry(0.2, 8, 6), "#ffffff"), at(x, 0.45 + (i % 2) * 0.3, zf));
      }
    }
    // Gumdrop path to the door.
    for (let i = 0; i < 5; i++) {
      const z = front + 1.4 + i * 1.5;
      for (const s of [-1, 1]) {
        const x = cx + s * 1.5;
        bucket.add("painted", paint(new THREE.SphereGeometry(0.42, 12, 8, 0, Math.PI * 2, 0, Math.PI / 1.8), GUMDROPS[(i * 2 + (s > 0 ? 1 : 0)) % GUMDROPS.length]), m4(x, groundHeight(x, cz + z) - 0.05, cz + z));
      }
    }

    candyCane(bucket, cx - 6.8, cz + 7, 5.5, 0.3);
    candyCane(bucket, cx + 6.8, cz + 7, 5.5, Math.PI - 0.3);
    candyCane(bucket, cx + 8.5, cz - 3, 4.2, 2.2);
    lollipop(bucket, cx - 8.5, cz - 1.5, 4.5, ["#d9334a", "#f6f1e8"]);
    lollipop(bucket, cx - 9.8, cz + 2.2, 3.4, ["#3c9a5b", "#f6f1e8"]);
    lollipop(bucket, cx + 9.5, cz + 2.8, 3.8, ["#7b4fc9", "#f2b632"]);

    // A gingerbread man waving at the door.
    const gx = cx - 4.6;
    const gz = cz + 8.2;
    const gy = groundHeight(gx, gz) - 0.1;
    const man = m4(gx, gy, gz, 0, 0.35, 0);
    const part = (g: THREE.BufferGeometry, color: string, local: THREE.Matrix4) => bucket.add("painted", paint(g, color), man.clone().multiply(local));
    const flat = (r: number, sx: number, sy: number) => {
      const g = new THREE.SphereGeometry(r, 20, 14);
      g.scale(sx, sy, 0.5);
      return g;
    };
    part(flat(1.0, 1.25, 1.4), ginger, m4(0, 3.3, 0));
    part(flat(0.95, 1.05, 1.0), ginger, m4(0, 5.4, 0));
    for (const s of [-1, 1]) {
      part(new THREE.CapsuleGeometry(0.42, 1.6, 6, 12), ginger, m4(s * 0.6, 1.25, 0, 0, 0, s * 0.18));
      part(new THREE.CapsuleGeometry(0.4, 1.3, 6, 12), ginger, m4(s * 1.55, s > 0 ? 4.6 : 3.9, 0, 0, 0, s > 0 ? -2.3 : 1.1));
      part(new THREE.SphereGeometry(0.13, 8, 6), "#2a1610", m4(s * 0.33, 5.65, 0.47));
    }
    for (let i = 0; i < 3; i++) part(new THREE.SphereGeometry(0.17, 8, 6), GUMDROPS[i], m4(0, 3.9 - i * 0.6, 0.5));
    // Piped icing smile.
    const smile = new THREE.TorusGeometry(0.36, 0.055, 6, 16, Math.PI * 0.8);
    smile.rotateZ(Math.PI + Math.PI * 0.1);
    part(smile, "#ffffff", m4(0, 5.22, 0.46));
    // Icing squiggles at wrists and ankles.
    for (const s of [-1, 1]) {
      const cuff = new THREE.TorusGeometry(0.42, 0.07, 6, 14);
      cuff.rotateX(Math.PI / 2);
      part(cuff, "#ffffff", m4(s * 0.72, 0.6, 0, 0, 0, s * 0.18));
    }

    lamppost(bucket, glows, cx + 7.5, cz + 8.5);

    return {
      painted: bucket.build("painted")!,
      snow: bucket.build("snow")!,
      trees: miniTrees([60, 105, 145, 180, 215, 250, 290, 315], 97),
      glows,
    };
  }, []);
  return <SceneMeshes built={built} />;
}

/* ------------------------------------------------------------------------ */

const TRACK_R = 10.2;

/** A great decorated tree with presents and a toy train going round it. */
export function TreeScene() {
  const built = useMemo(() => {
    const bucket = new GeometryBucket();
    const glows: GlowSpec[] = [];
    const rng = mulberry32(5);
    const tx = 0;
    const tz = -0.5;
    const base = groundHeight(tx, tz) - 0.2;
    const H = 17;
    const R = 6.2;
    const fir = conifer({ height: H, radius: R, tiers: 7, rng: mulberry32(21), snow: 0.15, green: "#1f5230", branches: 11 });
    fir.translate(tx, base, tz);

    // Baubles, spread over the cone's surface with a golden-angle spiral.
    const colours = ["#b3122a", "#d9a84a", "#2c5f9e", "#e8e2d6", "#7a1f4a"];
    const n = 46;
    for (let i = 0; i < n; i++) {
      const k = 0.12 + (i / n) * 0.78;
      const a = i * 2.39996;
      const rr = R * (1 - k) * 0.92 + 0.25;
      const y = base + H * 0.16 + k * H * 0.8 - 0.6;
      const r = 0.32 + rng() * 0.18;
      const x = tx + Math.sin(a) * rr;
      const z = tz + Math.cos(a) * rr;
      bucket.add("shiny", paint(new THREE.SphereGeometry(r, 14, 10), colours[i % colours.length]), m4(x, y, z));
      bucket.add("shiny", paint(new THREE.CylinderGeometry(r * 0.3, r * 0.3, r * 0.35, 8), "#d9a84a"), m4(x, y + r * 1.05, z));
    }
    // Golden garland swags.
    for (let turn = 0; turn < 3; turn++) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 60; i++) {
        const t = i / 60;
        const k = 0.2 + turn * 0.22 + t * 0.14;
        const a = t * Math.PI * 2 + turn;
        const rr = R * (1 - k) * 0.97 + 0.4;
        pts.push(v(tx + Math.sin(a) * rr, base + H * 0.16 + k * H * 0.8 - 0.9 + Math.sin(t * Math.PI * 10) * 0.25, tz + Math.cos(a) * rr));
      }
      bucket.add("shiny", paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.09, 6), "#e2b04a"));
    }
    treeLights(glows, tx, tz, H, R);

    // Star on top.
    const star = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const r = i % 2 ? 0.55 : 1.35;
      const p: [number, number] = [Math.sin(a) * r, Math.cos(a) * r];
      if (i === 0) star.moveTo(...p);
      else star.lineTo(...p);
    }
    star.closePath();
    const starGeo = new THREE.ExtrudeGeometry(star, { depth: 0.3, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 1 });
    starGeo.translate(0, 0, -0.15);
    const starY = base + H + 0.9;
    bucket.add("shiny", paint(starGeo, "#ffd77a"), m4(tx, starY, tz));
    glows.push({ position: [tx, starY, tz], color: "#ffc66b", size: 6, flicker: 0.1, base: 0.8 });
    glows.push({ position: [tx, starY, tz], color: "#fff4d6", size: 2, flicker: 0.05, base: 0.9 });

    // Presents under the tree.
    const gifts: [number, number, number, number, string, string][] = [
      [4.6, 3.6, 2.0, 1.6, "#a51d2d", "#f3dca6"],
      [2.4, 5.2, 1.5, 1.2, "#2f6a8a", "#f3dca6"],
      [-3.4, 4.6, 1.8, 2.0, "#e7c27a", "#a51d2d"],
      [-5.2, 2.4, 1.3, 1.0, "#2f5a44", "#f3dca6"],
      [0.2, 6.0, 1.1, 0.9, "#f2ede2", "#a51d2d"],
      [5.6, -1.2, 1.4, 1.3, "#7a1f4a", "#e7c27a"],
      [-4.8, -2.6, 1.6, 1.4, "#a51d2d", "#e7c27a"],
    ];
    for (const [x, z, w, h, c, r] of gifts) present(bucket, x, z, w, h, c, r, x * 0.3);

    // The track: two rails and sleepers in a ring.
    const trackY = 0.25;
    for (const rr of [TRACK_R - 0.55, TRACK_R + 0.55]) {
      const rail = new THREE.TorusGeometry(rr, 0.09, 6, 120);
      rail.rotateX(Math.PI / 2);
      bucket.add("painted", paint(rail, "#3a3740"), m4(0, trackY + 0.22, 0));
    }
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      bucket.add("painted", paint(new THREE.BoxGeometry(1.7, 0.18, 0.4), "#5a3a26"), m4(Math.cos(a) * TRACK_R, trackY + 0.05, -Math.sin(a) * TRACK_R, 0, a, 0));
    }

    lamppost(bucket, glows, -7.8, -7.5);

    return {
      painted: bucket.build("painted")!,
      shiny: bucket.build("shiny")!,
      snow: bucket.build("snow") ?? new THREE.BufferGeometry(),
      trees: mergeGeometries([miniTrees([30, 75, 120, 165, 210, 255, 300, 340], 41, [14.4, 15.6]), fir], false),
      glows,
    };
  }, []);
  const shiny = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.18, metalness: 0.55 }), []);
  return (
    <SceneMeshes built={built}>
      <mesh geometry={built.shiny} material={shiny} castShadow />
      <ToyTrain />
    </SceneMeshes>
  );
}

/** A little steam engine with two carriages, circling the tree. */
function ToyTrain() {
  const built = useMemo(() => {
    const bucket = new GeometryBucket();
    const glows: GlowSpec[] = [];
    const y = 0.55;
    // At angle a the car sits at (R cos a, -R sin a) and faces -z when a = 0.
    const place = (a: number) => new THREE.Matrix4().makeRotationY(a).multiply(m4(TRACK_R, y, 0));
    const wheels = (at: THREE.Matrix4, zs: number[], r: number) => {
      for (const z of zs)
        for (const s of [-1, 1]) {
          const w = new THREE.CylinderGeometry(r, r, 0.22, 16);
          w.rotateZ(Math.PI / 2);
          bucket.add("painted", paint(w, "#c4202e"), at.clone().multiply(m4(s * 0.6, r, z)));
        }
    };
    // Engine.
    const eng = place(0);
    bucket.add("painted", paint(new THREE.BoxGeometry(1.5, 0.35, 3.6), "#1c1b20"), eng.clone().multiply(m4(0, 0.6, 0)));
    const boiler = new THREE.CylinderGeometry(0.72, 0.72, 2.3, 20);
    boiler.rotateX(Math.PI / 2);
    bucket.add("painted", paint(boiler, "#a51d2d"), eng.clone().multiply(m4(0, 1.45, -0.55)));
    for (const z of [-1.4, -0.5, 0.4]) {
      const band = new THREE.TorusGeometry(0.74, 0.06, 6, 20);
      bucket.add("painted", paint(band, "#e2b04a"), eng.clone().multiply(m4(0, 1.45, z)));
    }
    bucket.add("painted", paint(new THREE.CylinderGeometry(0.28, 0.2, 1.0, 12), "#1c1b20"), eng.clone().multiply(m4(0, 2.5, -1.15)));
    bucket.add("painted", paint(new THREE.CylinderGeometry(0.38, 0.38, 0.2, 12), "#e2b04a"), eng.clone().multiply(m4(0, 3.0, -1.15)));
    bucket.add("painted", paint(new THREE.BoxGeometry(1.5, 1.7, 1.2), "#2f5a44"), eng.clone().multiply(m4(0, 1.65, 1.15)));
    bucket.add("painted", paint(new THREE.BoxGeometry(1.75, 0.18, 1.5), "#1c1b20"), eng.clone().multiply(m4(0, 2.58, 1.15)));
    bucket.add("painted", paint(new THREE.ConeGeometry(0.4, 0.6, 12), "#1c1b20"), eng.clone().multiply(m4(0, 0.55, -2.0, -Math.PI / 2, 0, 0)));
    const lampPos = new THREE.Vector3(0, 1.5, -1.8).applyMatrix4(eng);
    bucket.add("painted", paint(new THREE.SphereGeometry(0.2, 10, 8), "#ffe1a0"), m4(lampPos.x, lampPos.y, lampPos.z));
    glows.push({ position: [lampPos.x, lampPos.y, lampPos.z], color: "#ffcf7a", size: 2.2, flicker: 0.1, base: 0.9 });
    wheels(eng, [-1.1, 0, 1.1], 0.45);
    // Carriages, one of coal and one of presents.
    const cars: [number, string, string][] = [
      [0.42, "#2c5f9e", "#1c1b20"],
      [0.78, "#d9a84a", "#a51d2d"],
    ];
    for (const [a, body, load] of cars) {
      const car = place(a);
      bucket.add("painted", paint(new THREE.BoxGeometry(1.5, 0.3, 2.8), "#1c1b20"), car.clone().multiply(m4(0, 0.6, 0)));
      bucket.add("painted", paint(new THREE.BoxGeometry(1.5, 0.9, 2.6), body), car.clone().multiply(m4(0, 1.2, 0)));
      if (load === "#1c1b20") {
        const coal = new THREE.SphereGeometry(0.8, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2);
        coal.scale(0.85, 0.5, 1.4);
        bucket.add("painted", paint(coal, load), car.clone().multiply(m4(0, 1.65, 0)));
      } else {
        bucket.add("painted", paint(new THREE.BoxGeometry(0.9, 0.8, 0.9), load), car.clone().multiply(m4(0, 2.05, -0.5, 0, 0.3, 0)));
        bucket.add("painted", paint(new THREE.BoxGeometry(0.7, 0.6, 0.7), "#2f6a8a"), car.clone().multiply(m4(0.1, 1.95, 0.6, 0, -0.4, 0)));
      }
      wheels(car, [-0.8, 0.8], 0.35);
    }
    return { geometry: bucket.build("painted")!, glows };
  }, []);
  const material = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.15 }), []);
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += Math.min(dt, 0.05) * 0.32;
  });
  return (
    <group ref={ref}>
      <mesh geometry={built.geometry} material={material} castShadow receiveShadow />
      <GlowField glows={built.glows} intensity={1} />
    </group>
  );
}

function SceneMeshes({
  built,
  children,
}: {
  built: { painted: THREE.BufferGeometry; snow: THREE.BufferGeometry; trees: THREE.BufferGeometry; glows: GlowSpec[] };
  children?: React.ReactNode;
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
      {children}
    </group>
  );
}
