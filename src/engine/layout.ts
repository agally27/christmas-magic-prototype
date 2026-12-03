import { fbm, valueNoise2D } from "./utils/random";

/**
 * World layout: the single source of truth for where things are.
 * Terrain, props, paths and the camera director all read from here, so the
 * village stays coherent when anything moves. Units are metres; +z is south,
 * the direction the opening shot looks back from.
 */

export const TREE = { x: 0, z: 0, height: 15.5, radius: 5.4 };

export const LAKE = { x: -6, z: -50, rx: 22, rz: 14, iceY: 0.04 };

export const PLAZA_RADIUS = 11;
export const LANE_RADIUS = 19;

export interface CottageSpec {
  x: number;
  z: number;
  rotation: number;
  width: number;
  depth: number;
  wallHeight: number;
  gableHeight: number;
  wall: string;
  roof: string;
  trim: string;
  door: string;
  storeys: 1 | 2;
  seed: number;
}

const WALLS = ["#efe3cf", "#e7d3b8", "#c9b79c", "#a8553f", "#d9c7a6", "#8c5a3c", "#e9dccb"];
const ROOFS = ["#5b3a2e", "#4a3b3a", "#6d3b2d", "#3d3b45", "#5a4636"];
const TRIMS = ["#f4efe6", "#3d2b22", "#efe6d8", "#2f3a33"];
const DOORS = ["#7a1f1f", "#1f4a36", "#3b2a1e", "#22385a", "#8a2f1c"];

/** [angleDeg (0 = south/+z), radius, footprint scale] */
const COTTAGE_RING: [number, number, number][] = [
  [27, 26, 1.0],
  [54, 29, 1.15],
  [82, 25.5, 0.95],
  [109, 30, 1.1],
  [136, 27, 1.0],
  [-27, 26.5, 1.05],
  [-55, 28, 0.95],
  [-82, 26, 1.15],
  [-108, 31, 1.0],
  [-134, 27.5, 1.1],
  // Outer row for depth.
  [14, 44, 1.1],
  [70, 46, 1.0],
  [122, 47, 1.2],
  [-40, 45, 1.0],
  [-96, 48, 1.15],
  [-122, 50, 0.95],
];

function seededPick<T>(items: T[], seed: number) {
  return items[Math.abs(Math.floor(seed)) % items.length];
}

export const COTTAGES: CottageSpec[] = COTTAGE_RING.map(([deg, r, s], i) => {
  const a = (deg * Math.PI) / 180;
  const x = Math.sin(a) * r;
  const z = Math.cos(a) * r;
  const twoStorey = i % 3 === 1;
  return {
    x,
    z,
    // Face the plaza, with a touch of irregularity.
    rotation: a + Math.PI + ((i * 37) % 11 - 5) * 0.02,
    width: (5.2 + (i % 4) * 0.5) * s,
    depth: (4.4 + (i % 3) * 0.6) * s,
    wallHeight: (twoStorey ? 4.6 : 3.0) * s,
    gableHeight: (2.3 + (i % 2) * 0.6) * s,
    wall: seededPick(WALLS, i * 5 + 1),
    roof: seededPick(ROOFS, i * 3 + 2),
    trim: seededPick(TRIMS, i * 7),
    door: seededPick(DOORS, i * 11 + 3),
    storeys: twoStorey ? 2 : 1,
    seed: 1000 + i * 17,
  };
});

// A lakeside cottage looking over the ice.
COTTAGES.push({
  x: -36,
  z: -38,
  rotation: Math.atan2(LAKE.x - -36, LAKE.z - -38) + 0.25,
  width: 5.6,
  depth: 4.6,
  wallHeight: 3.1,
  gableHeight: 2.6,
  wall: "#a8553f",
  roof: "#3d3b45",
  trim: "#f4efe6",
  door: "#1f4a36",
  storeys: 1,
  seed: 4242,
});

export interface StallSpec {
  x: number;
  z: number;
  rotation: number;
  canopy: "red" | "green" | "gold";
  seed: number;
}

/** Market stalls in an arc on the south side of the plaza, leaving the path open. */
export const STALLS: StallSpec[] = [-66, -44, -22, 22, 44, 66].map((deg, i) => {
  const a = (deg * Math.PI) / 180;
  const r = 14;
  return {
    x: Math.sin(a) * r,
    z: Math.cos(a) * r,
    // Stalls face outward, toward visitors arriving along the lane.
    rotation: a,
    canopy: (["red", "green", "gold"] as const)[i % 3],
    seed: 300 + i * 13,
  };
});

export interface LampSpec {
  x: number;
  z: number;
}

const lamps: LampSpec[] = [];
// The approach path from the south.
for (const z of [19, 27, 35, 43, 51]) {
  lamps.push({ x: -3.3, z }, { x: 3.3, z: z + 4 });
}
// Around the plaza.
for (const deg of [70, 115, 245, 290]) {
  const a = (deg * Math.PI) / 180;
  lamps.push({ x: Math.sin(a) * 9.6, z: Math.cos(a) * 9.6 });
}
// Path to the lake.
lamps.push({ x: -4.4, z: -19 }, { x: 0.6, z: -27 });
// Lake shore.
for (const deg of [20, 75, 130, 200, 255]) {
  const a = (deg * Math.PI) / 180;
  lamps.push({
    x: LAKE.x + Math.sin(a) * (LAKE.rx + 3.2),
    z: LAKE.z + Math.cos(a) * (LAKE.rz + 3.2),
  });
}
export const LAMPS = lamps;

/** Trodden paths (polyline segments) shade the snow and keep trees away. */
export const PATHS: [number, number, number, number, number][] = [
  // x1, z1, x2, z2, half-width
  [0, 11, 0, 90, 2.4],
  [-0.5, -10, -5, -35, 2],
];

/** Distance from a point to the nearest path centreline, minus its half-width. */
export function pathDistance(x: number, z: number) {
  let best = Infinity;
  for (const [x1, z1, x2, z2, w] of PATHS) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const t = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / (dx * dx + dz * dz)));
    const d = Math.hypot(x - (x1 + dx * t), z - (z1 + dz * t)) - w;
    best = Math.min(best, d);
  }
  // Ring lane and plaza.
  const r = Math.hypot(x - TREE.x, z - TREE.z);
  best = Math.min(best, Math.abs(r - LANE_RADIUS) - 1.8, r - PLAZA_RADIUS);
  // Spurs from the lane to each cottage door.
  for (const c of COTTAGES) {
    if (Math.hypot(c.x, c.z) > 40) continue;
    const doorX = c.x + Math.sin(c.rotation) * (c.depth / 2 + 0.6);
    const doorZ = c.z + Math.cos(c.rotation) * (c.depth / 2 + 0.6);
    const len = Math.hypot(doorX, doorZ);
    const laneX = (doorX / len) * LANE_RADIUS;
    const laneZ = (doorZ / len) * LANE_RADIUS;
    const dx = laneX - doorX;
    const dz = laneZ - doorZ;
    const t = Math.max(0, Math.min(1, ((x - doorX) * dx + (z - doorZ) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - (doorX + dx * t), z - (doorZ + dz * t)) - 0.9);
  }
  return best;
}

/** Normalised elliptical distance to the lake: < 1 is on the ice. */
export function lakeDistance(x: number, z: number) {
  return Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz);
}

const noise = valueNoise2D(7);
const drift = valueNoise2D(19);

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Terrain height in metres. Village is near-flat, hills rise beyond it. */
export function heightAt(x: number, z: number) {
  const r = Math.hypot(x, z);
  const hills = fbm(noise, x * 0.012, z * 0.012, 4) - 0.35;
  const hillAmp = 1.2 + smoothstep(38, 140, r) * 26;
  const drifts = (fbm(drift, x * 0.09, z * 0.09, 3) - 0.5) * 0.7;
  let h = hills * hillAmp + drifts;

  // Keep the village floor gentle and the plaza flat.
  h *= 0.25 + 0.75 * smoothstep(PLAZA_RADIUS, 42, r);

  // Lake basin: flat ice, soft snow banks around it.
  const ld = lakeDistance(x, z);
  const basin = 1 - smoothstep(0.92, 1.35, ld);
  h = h * (1 - basin) + -0.35 * basin;
  h += smoothstep(0.98, 1.12, ld) * (1 - smoothstep(1.12, 1.5, ld)) * 0.45;

  return h;
}
