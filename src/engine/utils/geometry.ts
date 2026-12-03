import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Rng } from "./random";

/**
 * Procedural modelling helpers. Instead of hundreds of individual meshes,
 * each prop is built from parts that are painted with vertex colours and
 * merged per material: a whole village of cottages renders in a few calls.
 */

const tmpColor = new THREE.Color();

export function paint(geometry: THREE.BufferGeometry, color: THREE.ColorRepresentation, jitter = 0, rng?: Rng) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  const count = g.attributes.position.count;
  const colors = new Float32Array(count * 3);
  // Colour management converts sRGB hex to linear on set().
  tmpColor.set(color);
  const k = jitter && rng ? 1 + (rng() - 0.5) * jitter : 1;
  for (let i = 0; i < count; i++) {
    colors[i * 3] = tmpColor.r * k;
    colors[i * 3 + 1] = tmpColor.g * k;
    colors[i * 3 + 2] = tmpColor.b * k;
  }
  g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return g;
}

/** Strip to the attribute set every merged bucket shares. */
function normalise(g: THREE.BufferGeometry, extra: string[]) {
  const geo = g.index ? g.toNonIndexed() : g;
  if (!geo.attributes.normal) geo.computeVertexNormals();
  if (!geo.attributes.uv) {
    geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
  }
  if (!geo.attributes.color) paint(geo, "#ffffff");
  const keep = new Set(["position", "normal", "uv", "color", ...extra]);
  for (const name of Object.keys(geo.attributes)) if (!keep.has(name)) geo.deleteAttribute(name);
  return geo;
}

export class GeometryBucket {
  private parts = new Map<string, THREE.BufferGeometry[]>();
  constructor(private extraAttributes: Record<string, string[]> = {}) {}

  add(key: string, geometry: THREE.BufferGeometry, matrix?: THREE.Matrix4) {
    const g = normalise(geometry, this.extraAttributes[key] ?? []);
    if (matrix) g.applyMatrix4(matrix);
    if (!this.parts.has(key)) this.parts.set(key, []);
    this.parts.get(key)!.push(g);
  }

  build(key: string): THREE.BufferGeometry | null {
    const list = this.parts.get(key);
    if (!list?.length) return null;
    const merged = mergeGeometries(list, false);
    list.forEach((g) => g.dispose());
    merged.computeBoundingSphere();
    return merged;
  }
}

export function setFloatAttribute(g: THREE.BufferGeometry, name: string, value: number) {
  const geo = g.index ? g.toNonIndexed() : g;
  geo.setAttribute(name, new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count).fill(value), 1));
  return geo;
}

export const m4 = (
  x = 0,
  y = 0,
  z = 0,
  rx = 0,
  ry = 0,
  rz = 0,
  sx = 1,
  sy = sx,
  sz = sx,
) =>
  new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")),
    new THREE.Vector3(sx, sy, sz),
  );

export interface TierOptions {
  radius: number;
  height: number;
  branches: number;
  droop: number;
  rng: Rng;
  /** 0..1 how much snow sits on the upper surface. */
  snow: number;
  green: THREE.Color;
  greenDark: THREE.Color;
  snowColor?: THREE.Color;
  rings?: number;
}

/**
 * One skirt of a conifer: a star-shaped, drooping cone with jagged branch
 * tips, a darker underside and snow settled on the upward faces. Stacking
 * tiers gives a stylised feature-film fir rather than a plain cone.
 */
export function branchTier(o: TierOptions) {
  const rings = o.rings ?? 4;
  const segs = o.branches * 2;
  const positions: number[] = [];
  const colors: number[] = [];
  const snowC = o.snowColor ?? new THREE.Color(0.92, 0.95, 1.0);

  const tips: number[] = [];
  const angles: number[] = [];
  for (let i = 0; i < segs; i++) {
    const isTip = i % 2 === 0;
    tips.push(isTip ? 1 + (o.rng() - 0.5) * 0.18 : 0.68 + o.rng() * 0.08);
    angles.push(((i + (o.rng() - 0.5) * 0.35) / segs) * Math.PI * 2);
  }
  const snowNoise = tips.map(() => o.rng());

  const top: THREE.Vector3[][] = [];
  for (let j = 0; j <= rings; j++) {
    const u = j / rings;
    const row: THREE.Vector3[] = [];
    for (let i = 0; i < segs; i++) {
      const r = u * o.radius * tips[i];
      const y = o.height * (1 - u) - o.droop * u * u * (i % 2 === 0 ? 1 : 0.55);
      row.push(new THREE.Vector3(Math.cos(angles[i]) * r, y, Math.sin(angles[i]) * r));
    }
    top.push(row);
  }
  const under: THREE.Vector3[] = [];
  for (let i = 0; i < segs; i++) {
    const r = o.radius * 0.12;
    under.push(new THREE.Vector3(Math.cos(angles[i]) * r, o.height * 0.12, Math.sin(angles[i]) * r));
  }

  const c = new THREE.Color();
  const pushTri = (a: THREE.Vector3, b: THREE.Vector3, d: THREE.Vector3, ca: THREE.Color, cb: THREE.Color, cd: THREE.Color) => {
    positions.push(a.x, a.y, a.z, b.x, b.y, b.z, d.x, d.y, d.z);
    colors.push(ca.r, ca.g, ca.b, cb.r, cb.g, cb.b, cd.r, cd.g, cd.b);
  };
  const topColor = (j: number, i: number) => {
    const u = j / rings;
    c.copy(o.greenDark).lerp(o.green, Math.min(1, u * 1.3));
    const s = o.snow * (i % 2 === 0 ? 1 : 0.55) * (0.55 + snowNoise[i] * 0.45);
    const snowAmt = Math.max(0, Math.min(1, (u - 0.25) * 1.6)) * s;
    return c.clone().lerp(snowC, snowAmt);
  };

  for (let j = 0; j < rings; j++) {
    for (let i = 0; i < segs; i++) {
      const i2 = (i + 1) % segs;
      const a = top[j][i];
      const b = top[j + 1][i];
      const d = top[j + 1][i2];
      const e = top[j][i2];
      // Counter-clockwise when viewed from above/outside.
      pushTri(a, d, b, topColor(j, i), topColor(j + 1, i2), topColor(j + 1, i));
      if (j > 0) pushTri(a, e, d, topColor(j, i), topColor(j, i2), topColor(j + 1, i2));
    }
  }
  const dark = o.greenDark.clone().multiplyScalar(0.55);
  const edge = o.greenDark.clone().multiplyScalar(0.85);
  for (let i = 0; i < segs; i++) {
    const i2 = (i + 1) % segs;
    const a = top[rings][i];
    const b = top[rings][i2];
    pushTri(a, b, under[i2], edge, edge, dark);
    pushTri(a, under[i2], under[i], edge, dark, dark);
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  // Weld shared vertices for soft shading; the coloured underside edge stays crisp.
  const welded = mergeVertices(g, 1e-4);
  welded.computeVertexNormals();
  g.dispose();
  return welded;
}

/**
 * A full conifer: trunk plus stacked tiers. Returned geometry sits on y = 0.
 */
export function conifer(opts: {
  height: number;
  radius: number;
  tiers: number;
  rng: Rng;
  snow: number;
  green?: string;
  branches?: number;
}) {
  const { height, radius, tiers, rng, snow } = opts;
  const green = new THREE.Color(opts.green ?? "#2f5a3c");
  const greenDark = green.clone().multiplyScalar(0.42);
  const parts: THREE.BufferGeometry[] = [];

  const trunkH = height * 0.16;
  const trunk = new THREE.CylinderGeometry(radius * 0.07, radius * 0.11, trunkH * 1.6, 7);
  trunk.translate(0, trunkH * 0.8, 0);
  parts.push(paint(trunk, "#3a2a20"));

  const foliageH = height - trunkH;
  for (let t = 0; t < tiers; t++) {
    const k = t / (tiers - 1 || 1);
    const tierR = radius * (1 - k * 0.82) * (0.92 + rng() * 0.12);
    const tierH = (foliageH / tiers) * 1.9;
    const y = trunkH + (foliageH - tierH * 0.6) * k * 0.98;
    const tier = branchTier({
      radius: tierR,
      height: tierH,
      branches: (opts.branches ?? 9) - Math.round(k * 3),
      droop: tierR * 0.28,
      rng,
      snow,
      green,
      greenDark,
      rings: 3,
    });
    tier.rotateY(rng() * Math.PI);
    tier.translate(0, y, 0);
    parts.push(tier);
  }
  const prepared = parts.map((p) => {
    const g = p.index ? p.toNonIndexed() : p;
    for (const name of Object.keys(g.attributes)) {
      if (!["position", "normal", "color"].includes(name)) g.deleteAttribute(name);
    }
    if (!g.attributes.normal) g.computeVertexNormals();
    return g;
  });
  const merged = mergeGeometries(prepared, false);
  prepared.forEach((p) => p.dispose());
  return merged;
}
