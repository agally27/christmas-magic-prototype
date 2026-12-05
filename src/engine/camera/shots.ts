import * as THREE from "three";
import { heightAt, TREE } from "../layout";

/**
 * The shot list. Each keyframe is a camera position, a look-at target and
 * a lens (vertical FOV). The director interpolates them with time-aware
 * Hermite splines, so the camera never stops or jerks between beats, only
 * easing in at the very start and settling at the very end.
 *
 *  0–13s   Opening      sky and moon, tilt down to reveal the valley
 *  13–26s  Discovery    glide down the lantern path, through the market
 *  26–42s  Exploration  sweep past the tree to the frozen lake and skaters
 *  42–52s  Finale       rise toward the tree and frame it for the greeting
 */
export interface Orbit {
  radius: number;
  height: number;
  target: THREE.Vector3;
  startAngle: number;
  swing: number;
  /** Extra angle the viewer may add by dragging. */
  dragLimit: number;
  speed: number;
}

/** A world's complete camera plan: the sequence, then the epilogue arc. */
export interface ShotList {
  keyframes: Keyframe[];
  orbit: Orbit;
  /** Scales pointer parallax and breathing for miniature scenes. */
  scale?: number;
  /** Portrait finale: how far to tilt down so the subject clears the greeting (default 0.1). */
  portraitDrop?: number;
  /** Ground height, so the camera never dips below the surface. */
  floor?: (x: number, z: number) => number;
}

export interface Keyframe {
  t: number;
  pos: [number, number, number];
  target: [number, number, number];
  fov: number;
}

export const KEYFRAMES: Keyframe[] = [
  // Opening — high above, looking toward the moon over the mountains.
  { t: 0, pos: [8, 52, 98], target: [2, 66, -60], fov: 42 },
  { t: 6.5, pos: [4, 40, 80], target: [-1, 22, -20], fov: 44 },
  { t: 13, pos: [-5, 17, 52], target: [-1, 5.5, 0], fov: 42 },
  // Discovery — down the lantern-lit path into the market.
  { t: 19.5, pos: [1.2, 4.6, 32], target: [0, 5.5, 0], fov: 46 },
  { t: 26, pos: [2.6, 3.0, 17], target: [0, 8.5, 0], fov: 52 },
  // Exploration — past the tree, out to the lake.
  { t: 31, pos: [-13, 5, 1], target: [-7, 2, -30], fov: 50 },
  { t: 36.5, pos: [-15.5, 1.9, -37.5], target: [-4, 0.9, -50], fov: 44 },
  { t: 42, pos: [6, 1.6, -38.5], target: [-10, 0.9, -49], fov: 40 },
  // Finale — up from the lake shore to the tree.
  { t: 47, pos: [10, 7, -17], target: [0, 7.5, 0], fov: 42 },
  { t: 52, pos: [1.5, 5.4, -23], target: [TREE.x, 7.2, TREE.z], fov: 44 },
];

/**
 * Epilogue: a slow, breathing arc around the tree that continues on from
 * the last keyframe. It swings rather than circles, keeping clear of the
 * cottages that ring the plaza.
 */
export const ORBIT: Orbit = {
  radius: Math.hypot(1.5, 23),
  height: 5.4,
  target: new THREE.Vector3(TREE.x, 7.2, TREE.z),
  startAngle: Math.atan2(1.5, -23),
  swing: 0.42,
  /** Extra angle the viewer may add by dragging. */
  dragLimit: 0.32,
  speed: 0.045,
};

function hermite(p0: number, p1: number, m0: number, m1: number, s: number, dt: number) {
  const s2 = s * s;
  const s3 = s2 * s;
  return (
    (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s) * dt * m0 + (-2 * s3 + 3 * s2) * p1 + (s3 - s2) * dt * m1
  );
}

type Getter = (k: Keyframe) => number[];

/** Time-aware cubic Hermite (Catmull-Rom tangents), zero velocity at the ends. */
function sample(ks: Keyframe[], get: Getter, t: number, out: number[]) {
  if (t <= ks[0].t) return get(ks[0]).forEach((v, i) => (out[i] = v));
  if (t >= ks[ks.length - 1].t) return get(ks[ks.length - 1]).forEach((v, i) => (out[i] = v));
  let i = 0;
  while (t > ks[i + 1].t) i++;
  const k0 = ks[i];
  const k1 = ks[i + 1];
  const dt = k1.t - k0.t;
  const s = (t - k0.t) / dt;
  const a = get(k0);
  const b = get(k1);
  const prev = ks[i - 1];
  const next = ks[i + 2];
  for (let c = 0; c < a.length; c++) {
    const m0 = prev ? (b[c] - get(prev)[c]) / (k1.t - prev.t) : 0;
    const m1 = next ? (get(next)[c] - a[c]) / (next.t - k0.t) : 0;
    out[c] = hermite(a[c], b[c], m0, m1, s, dt);
  }
}

const tmpA = [0, 0, 0];
const tmpB = [0, 0, 0];
const tmpF = [0];

export const VILLAGE_SHOTS: ShotList = { keyframes: KEYFRAMES, orbit: ORBIT, floor: heightAt };

/**
 * Lantern Night. Starts on the frozen lake under the aurora, turns to watch
 * the first lanterns rise, climbs with them over the village and comes back
 * down to the tree beneath a sky full of lights.
 *
 *  0–12s   Opening      on the ice, looking up at the aurora
 *  12–24s  Discovery    turn toward the village, rise with the lanterns
 *  24–38s  Exploration  a wide, high sweep among the lanterns
 *  38–48s  Finale       descend to the tree, looking up into the lights
 */
export const LANTERN_SHOTS: ShotList = {
  floor: heightAt,
  keyframes: [
    { t: 0, pos: [-3, 1.5, -40], target: [-10, 26, -120], fov: 52 },
    { t: 6, pos: [-5, 1.7, -44], target: [-8, 14, -110], fov: 50 },
    { t: 12, pos: [-11, 2.2, -47], target: [-2, 6, 0], fov: 46 },
    { t: 18, pos: [-9, 6.5, -31], target: [0, 11, 0], fov: 46 },
    { t: 24, pos: [9, 15, -22], target: [0, 18, 4], fov: 50 },
    { t: 31, pos: [34, 30, 6], target: [-4, 26, -18], fov: 52 },
    { t: 38, pos: [16, 22, -40], target: [-2, 14, 0], fov: 48 },
    { t: 43, pos: [6, 8, -26], target: [0, 9.5, 0], fov: 46 },
    { t: 48, pos: [2, 3.8, -21], target: [TREE.x, 9.2, TREE.z], fov: 48 },
  ],
  orbit: {
    radius: Math.hypot(2, 21),
    height: 3.8,
    target: new THREE.Vector3(TREE.x, 9.2, TREE.z),
    startAngle: Math.atan2(2, -21),
    swing: 0.38,
    dragLimit: 0.3,
    speed: 0.045,
  },
};

export function sampleShot(shots: ShotList, t: number, pos: THREE.Vector3, target: THREE.Vector3) {
  const ks = shots.keyframes;
  sample(ks, (k) => k.pos, t, tmpA);
  sample(ks, (k) => k.target, t, tmpB);
  sample(ks, (k) => [k.fov], t, tmpF);
  pos.set(tmpA[0], tmpA[1], tmpA[2]);
  target.set(tmpB[0], tmpB[1], tmpB[2]);
  return tmpF[0];
}

/** Points along the low part of each camera path, so props can keep clear. */
export function cameraClearings(lists: ShotList[] = [VILLAGE_SHOTS, LANTERN_SHOTS], step = 0.5): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  const p = new THREE.Vector3();
  const t = new THREE.Vector3();
  for (const shots of lists) {
    const end = shots.keyframes[shots.keyframes.length - 1].t;
    for (let time = 0; time <= end; time += step) {
      sampleShot(shots, time, p, t);
      if (p.y < 16) pts.push(p.clone());
    }
    const o = shots.orbit;
    const reach = o.swing + o.dragLimit;
    for (let a = -reach; a <= reach; a += 0.05) {
      const ang = o.startAngle + a;
      // Portrait screens pull the camera further back; keep that ring clear too.
      for (const k of [1, 1.3, 1.6]) {
        pts.push(
          new THREE.Vector3(o.target.x + Math.sin(ang) * o.radius * k, o.height, o.target.z + Math.cos(ang) * o.radius * k),
        );
      }
    }
  }
  return pts;
}
