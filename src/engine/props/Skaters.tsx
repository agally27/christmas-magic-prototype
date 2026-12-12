"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { LAKE } from "../layout";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { paint } from "../utils/geometry";

/* -------------------------------------------------------------------------- */
/*  Paths                                                                     */
/* -------------------------------------------------------------------------- */

interface SkatePath {
  /** Position at parameter θ. */
  at(theta: number, out: THREE.Vector3): THREE.Vector3;
}

const ellipse = (cx: number, cz: number, a: number, b: number, wobble = 0): SkatePath => ({
  at(t, out) {
    const w = 1 + Math.sin(t * 3) * wobble;
    return out.set(cx + Math.cos(t) * a * w, LAKE.iceY, cz + Math.sin(t) * b * w);
  },
});

const figureEight = (cx: number, cz: number, a: number, b: number): SkatePath => ({
  at(t, out) {
    return out.set(cx + Math.sin(t) * a, LAKE.iceY, cz + Math.sin(t) * Math.cos(t) * b);
  },
});

/* -------------------------------------------------------------------------- */
/*  Rig                                                                       */
/* -------------------------------------------------------------------------- */

/** Lathe a profile of [radius, y] pairs, slightly flattened front to back. */
function lathe(profile: [number, number][], segments = 20, depth = 0.82) {
  const g = new THREE.LatheGeometry(
    profile.map(([r, y]) => new THREE.Vector2(r, y)),
    segments,
  );
  g.scale(1, 1, depth);
  g.computeVertexNormals();
  return g;
}

const geo = {
  // Coat body: hips, waist, chest, shoulders, closing at the collar.
  torso: lathe([
    [0.0, -0.02],
    [0.15, 0.0],
    [0.16, 0.08],
    [0.155, 0.16],
    [0.18, 0.3],
    [0.185, 0.38],
    [0.16, 0.45],
    [0.09, 0.5],
    [0.0, 0.51],
  ]),
  // A flared coat skirt, closed so it has thickness from every angle.
  coatSkirt: lathe(
    [
      [0.15, 0.06],
      [0.19, -0.1],
      [0.255, -0.32],
      [0.24, -0.33],
      [0.17, -0.12],
      [0.13, 0.04],
    ],
    24,
  ),
  collar: new THREE.TorusGeometry(0.085, 0.03, 10, 24),
  button: new THREE.SphereGeometry(0.014, 8, 6),
  neck: new THREE.CylinderGeometry(0.048, 0.055, 0.1, 12),
  head: new THREE.SphereGeometry(0.115, 28, 20),
  // Hair at the back and sides, below the hat.
  hair: new THREE.SphereGeometry(0.121, 24, 12, Math.PI, Math.PI, Math.PI * 0.28, Math.PI * 0.42),
  ponytail: new THREE.CapsuleGeometry(0.04, 0.16, 6, 12),
  eye: new THREE.SphereGeometry(0.012, 10, 8),
  nose: new THREE.SphereGeometry(0.019, 12, 10),
  cheek: new THREE.SphereGeometry(0.024, 12, 8),
  ear: new THREE.SphereGeometry(0.025, 10, 8),
  hat: new THREE.SphereGeometry(0.126, 24, 12, 0, Math.PI * 2, 0, Math.PI / 1.95),
  hatBand: new THREE.TorusGeometry(0.122, 0.03, 10, 28),
  pompom: new THREE.IcosahedronGeometry(0.052, 2),
  scarf: new THREE.TorusGeometry(0.085, 0.042, 10, 24),
  scarfTail: new THREE.BoxGeometry(0.085, 0.3, 0.022, 1, 4, 1),
  shoulder: new THREE.SphereGeometry(0.068, 14, 10),
  upperArm: new THREE.CapsuleGeometry(0.056, 0.22, 6, 14),
  elbow: new THREE.SphereGeometry(0.052, 12, 8),
  forearm: new THREE.CapsuleGeometry(0.05, 0.19, 6, 14),
  cuff: new THREE.TorusGeometry(0.05, 0.018, 8, 16),
  mitten: new THREE.SphereGeometry(0.056, 14, 10),
  thumb: new THREE.CapsuleGeometry(0.018, 0.03, 4, 8),
  thigh: new THREE.CapsuleGeometry(0.08, 0.3, 6, 14),
  knee: new THREE.SphereGeometry(0.072, 12, 8),
  shin: new THREE.CapsuleGeometry(0.066, 0.28, 6, 14),
  boot: new RoundedBoxGeometry(0.115, 0.15, 0.27, 3, 0.045),
  bootTop: new THREE.CylinderGeometry(0.072, 0.068, 0.12, 14),
  bladePost: new THREE.BoxGeometry(0.012, 0.05, 0.02),
  blade: bladeGeometry(),
};
geo.hatBand.rotateX(Math.PI / 2);
geo.scarf.rotateX(Math.PI / 2);
geo.collar.rotateX(Math.PI / 2);
geo.cuff.rotateX(Math.PI / 2);
geo.head.scale(1, 1.08, 1);
geo.mitten.scale(1, 1.25, 0.8);
geo.cheek.scale(1, 0.7, 0.35);
geo.ear.scale(0.5, 1, 0.8);
geo.button.scale(1, 1, 0.5);

/** Skate blade with a curved toe, extruded thin. */
function bladeGeometry() {
  const s = new THREE.Shape();
  s.moveTo(-0.17, 0);
  s.lineTo(0.15, 0);
  s.quadraticCurveTo(0.2, 0.0, 0.2, 0.035);
  s.quadraticCurveTo(0.19, 0.045, 0.16, 0.035);
  s.lineTo(-0.17, 0.035);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: false });
  g.translate(0, 0, -0.004);
  g.rotateY(-Math.PI / 2);
  return g;
}

const materialCache = new Map<string, THREE.Material>();
function mat(color: string, opts: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  const key = color + JSON.stringify(opts);
  if (!materialCache.has(key)) {
    materialCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...opts }));
  }
  return materialCache.get(key)!;
}

export interface Outfit {
  coat: string;
  legs: string;
  hat: string;
  scarf: string;
  skin: string;
  boots: string;
  hair?: string;
  /** Long hair gets a ponytail. */
  long?: boolean;
}

export interface Rig {
  root: THREE.Group;
  pelvis: THREE.Group;
  chest: THREE.Group;
  head: THREE.Group;
  scarfTail: THREE.Mesh;
  hips: [THREE.Group, THREE.Group];
  knees: [THREE.Group, THREE.Group];
  shoulders: [THREE.Group, THREE.Group];
  elbows: [THREE.Group, THREE.Group];
}

function part(g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(g, m);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function joint(parent: THREE.Object3D, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

/** Blend a hex colour toward another (for cheeks, shading on trims). */
function mix(a: string, b: string, t: number) {
  return `#${new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()}`;
}

/** A stylised skater, about 1.75 m tall at scale 1. Forward is +z. */
export function buildRig(o: Outfit, scale: number): Rig {
  const root = new THREE.Group();
  root.scale.setScalar(scale);
  const pelvis = joint(root, 0, 0.98, 0);
  const coat = mat(o.coat);
  const trim = mat(o.scarf, { roughness: 0.95 });
  part(geo.torso, coat, pelvis, 0, 0.0, 0);
  part(geo.coatSkirt, coat, pelvis, 0, 0.02, 0);
  // Buttons down the front.
  for (let i = 0; i < 3; i++) part(geo.button, mat(mix(o.coat, "#000000", 0.55)), pelvis, 0, 0.12 + i * 0.1, 0.152 - i * 0.002);

  const chest = joint(pelvis, 0, 0.36, 0);
  part(geo.collar, coat, chest, 0, 0.13, 0);
  part(geo.scarf, trim, chest, 0, 0.17, 0.005);
  const scarfTail = part(geo.scarfTail, trim, chest, 0.06, 0.02, -0.13);
  const skin = mat(o.skin, { roughness: 0.55 });
  part(geo.neck, skin, chest, 0, 0.22, 0);

  const head = joint(chest, 0, 0.34, 0.01);
  part(geo.head, skin, head);
  const hair = mat(o.hair ?? "#3a2618", { roughness: 0.85 });
  part(geo.hair, hair, head, 0, -0.005, -0.004);
  if (o.long) {
    const tail = part(geo.ponytail, hair, head, 0, -0.1, -0.12);
    tail.rotation.x = 0.35;
  }
  const dark = mat("#1c1412", { roughness: 0.3 });
  part(geo.eye, dark, head, -0.04, 0.012, 0.103);
  part(geo.eye, dark, head, 0.04, 0.012, 0.103);
  part(geo.nose, mat(mix(o.skin, "#d0685a", 0.25), { roughness: 0.55 }), head, 0, -0.016, 0.115);
  const cheek = mat(mix(o.skin, "#e0626a", 0.45), { roughness: 0.6 });
  part(geo.cheek, cheek, head, -0.06, -0.03, 0.088);
  part(geo.cheek, cheek, head, 0.06, -0.03, 0.088);
  part(geo.ear, skin, head, -0.113, -0.005, 0);
  part(geo.ear, skin, head, 0.113, -0.005, 0);
  const hat = mat(o.hat, { roughness: 0.95 });
  part(geo.hat, hat, head, 0, 0.025, 0);
  part(geo.hatBand, trim, head, 0, 0.035, 0);
  part(geo.pompom, trim, head, 0, 0.165, 0);

  const mitten = mat(o.scarf, { roughness: 1 });
  const shoulders = [-1, 1].map((side) => {
    const sh = joint(chest, side * 0.2, 0.08, 0);
    part(geo.shoulder, coat, sh, 0, 0, 0);
    part(geo.upperArm, coat, sh, 0, -0.15, 0);
    const el = joint(sh, 0, -0.3, 0);
    part(geo.elbow, coat, el, 0, 0, 0);
    part(geo.forearm, coat, el, 0, -0.13, 0);
    part(geo.cuff, trim, el, 0, -0.245, 0);
    part(geo.mitten, mitten, el, 0, -0.3, 0.008);
    const thumb = part(geo.thumb, mitten, el, -side * 0.035, -0.27, 0.035);
    thumb.rotation.z = side * 0.6;
    return [sh, el] as const;
  });

  const legMat = mat(o.legs);
  const bootMat = mat(o.boots, { roughness: 0.4 });
  const steel = mat("#d9dee8", { metalness: 1, roughness: 0.2 });
  const legs = [-1, 1].map((side) => {
    const hip = joint(pelvis, side * 0.095, 0, 0);
    part(geo.thigh, legMat, hip, 0, -0.22, 0);
    const knee = joint(hip, 0, -0.45, 0);
    part(geo.knee, legMat, knee, 0, 0, 0);
    part(geo.shin, legMat, knee, 0, -0.19, 0);
    part(geo.bootTop, bootMat, knee, 0, -0.37, 0);
    part(geo.boot, bootMat, knee, 0, -0.44, 0.035);
    part(geo.bladePost, steel, knee, 0, -0.535, -0.06);
    part(geo.bladePost, steel, knee, 0, -0.535, 0.12);
    part(geo.blade, steel, knee, 0, -0.585, 0.035);
    return [hip, knee] as const;
  });

  bakeJoints(root, scarfTail);

  return {
    root,
    pelvis,
    chest,
    head,
    scarfTail,
    hips: [legs[0][0], legs[1][0]],
    knees: [legs[0][1], legs[1][1]],
    shoulders: [shoulders[0][0], shoulders[1][0]],
    elbows: [shoulders[0][1], shoulders[1][1]],
  };
}

const skaterMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, envMapIntensity: 0.6 });

/**
 * Merge the meshes rigidly attached to each joint into one vertex-coloured
 * mesh: ~12 draw calls per skater instead of ~25, which matters because the
 * skaters are drawn three times (camera, ice reflection, shadow map).
 */
function bakeJoints(root: THREE.Object3D, keep: THREE.Object3D) {
  const groups: THREE.Object3D[] = [];
  root.traverse((o) => {
    if (o.children.some((c) => (c as THREE.Mesh).isMesh && c !== keep)) groups.push(o);
  });
  for (const group of groups) {
    const meshes = group.children.filter((c): c is THREE.Mesh => (c as THREE.Mesh).isMesh && c !== keep);
    const parts = meshes.map((m) => {
      m.updateMatrix();
      const color = ((m.material as THREE.MeshStandardMaterial).color as THREE.Color).getHexString();
      const g = paint(m.geometry.clone(), `#${color}`);
      g.applyMatrix4(m.matrix);
      return g;
    });
    const merged = mergeGeometries(parts, false);
    parts.forEach((g) => g.dispose());
    meshes.forEach((m) => group.remove(m));
    const baked = new THREE.Mesh(merged, skaterMaterial);
    baked.castShadow = true;
    group.add(baked);
  }
}

/* -------------------------------------------------------------------------- */
/*  Skaters                                                                   */
/* -------------------------------------------------------------------------- */

type Style = "stroll" | "speed" | "partnerLeft" | "partnerRight" | "child" | "glider";

interface SkaterDef {
  path: SkatePath;
  speed: number;
  direction: 1 | -1;
  phase: number;
  /** Sideways offset from the path (for couples). */
  offset: number;
  style: Style;
  scale: number;
  outfit: Outfit;
}

const C = LAKE;
const big = ellipse(C.x, C.z, 16, 9.5, 0.04);
const mid = ellipse(C.x + 1.5, C.z + 0.5, 9.5, 5.5, 0.05);
const eight = figureEight(C.x - 1, C.z, 6, 7);

const SKIN = ["#f1c7a5", "#d9a27e", "#a8704e", "#f3d2b8", "#7d4f35"];
const DEFS: SkaterDef[] = [
  { path: big, speed: 3.1, direction: 1, phase: 0, offset: 0.4, style: "partnerLeft", scale: 1, outfit: { coat: "#8e1b22", legs: "#2a2a35", hat: "#efe8dc", scarf: "#efe8dc", skin: SKIN[0], hair: "#6b3a1f", long: true, boots: "#f2f0ea" } },
  { path: big, speed: 3.1, direction: 1, phase: 0, offset: -0.4, style: "partnerRight", scale: 1.04, outfit: { coat: "#1f3a5c", legs: "#22252c", hat: "#8e1b22", scarf: "#8e1b22", skin: SKIN[1], hair: "#1b1210", long: false, boots: "#1a1a1d" } },
  { path: mid, speed: 2.2, direction: -1, phase: 1.4, offset: 0.35, style: "partnerLeft", scale: 1, outfit: { coat: "#2f5a44", legs: "#33302d", hat: "#c9a24a", scarf: "#c9a24a", skin: SKIN[2], hair: "#2a1a12", long: true, boots: "#1a1a1d" } },
  { path: mid, speed: 2.2, direction: -1, phase: 1.4, offset: -0.3, style: "child", scale: 0.62, outfit: { coat: "#d14b3c", legs: "#2b3a66", hat: "#f2f0ea", scarf: "#2b3a66", skin: SKIN[0], hair: "#c98d4a", long: true, boots: "#f2f0ea" } },
  { path: big, speed: 3.8, direction: 1, phase: 2.6, offset: 0, style: "speed", scale: 1, outfit: { coat: "#3b2f4a", legs: "#1d1d22", hat: "#3b2f4a", scarf: "#d6b46a", skin: SKIN[3], hair: "#d8b27a", long: false, boots: "#1a1a1d" } },
  { path: eight, speed: 1.9, direction: 1, phase: 0.5, offset: 0, style: "glider", scale: 0.97, outfit: { coat: "#e8e1d4", legs: "#e8e1d4", hat: "#a51d2d", scarf: "#a51d2d", skin: SKIN[4], hair: "#1b1210", long: true, boots: "#f2f0ea" } },
  { path: big, speed: 2.7, direction: 1, phase: 4.4, offset: 0, style: "stroll", scale: 0.98, outfit: { coat: "#6b4a2f", legs: "#2a2a35", hat: "#2f5a44", scarf: "#2f5a44", skin: SKIN[1], hair: "#4a2e1c", long: false, boots: "#2a1d15" } },
  { path: mid, speed: 2.5, direction: -1, phase: 4.2, offset: 0, style: "stroll", scale: 0.92, outfit: { coat: "#b04a6a", legs: "#26262e", hat: "#efe8dc", scarf: "#efe8dc", skin: SKIN[3], hair: "#a0522d", long: true, boots: "#f2f0ea" } },
  { path: big, speed: 2.9, direction: 1, phase: 5.5, offset: 0, style: "stroll", scale: 1.02, outfit: { coat: "#2c4f6e", legs: "#1d1d22", hat: "#d6b46a", scarf: "#a51d2d", skin: SKIN[2], hair: "#2a1a12", long: false, boots: "#1a1a1d" } },
];

interface SkaterState {
  def: SkaterDef;
  rig: Rig;
  theta: number;
  stride: number;
  prevHeading: number;
  lean: number;
}

const p0 = new THREE.Vector3();
const p1 = new THREE.Vector3();
const tangent = new THREE.Vector3();
const normal = new THREE.Vector3();

/** Arc-length speed: how far θ moves for `dist` metres along the path. */
function advance(path: SkatePath, theta: number, dist: number) {
  path.at(theta, p0);
  path.at(theta + 0.001, p1);
  const ds = p0.distanceTo(p1) / 0.001;
  return theta + dist / Math.max(ds, 0.01);
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function Skaters({ count }: { count: number }) {
  const skaters = useMemo<SkaterState[]>(() => {
    // Drop solo skaters first on lower budgets; couples stay together.
    const order = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    const keep = new Set(order.slice(0, Math.max(4, count)));
    return DEFS.filter((_, i) => keep.has(i)).map((def) => ({
      def,
      rig: buildRig(def.outfit, def.scale),
      theta: def.phase,
      stride: def.phase * 3,
      prevHeading: 0,
      lean: 0,
    }));
  }, [count]);

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20);
    const t = clock.elapsedTime;
    for (const s of skaters) {
      const { def, rig } = s;
      // Speed breathes: bursts of pushing, then long glides.
      const glide = def.style === "glider" ? 0.75 : smooth(0.55, 0.95, Math.sin(t * 0.21 + def.phase * 2));
      const speed = def.speed * (0.88 + 0.12 * Math.sin(t * 0.31 + def.phase)) * (1 - glide * 0.12);
      s.theta = advance(def.path, s.theta, speed * dt * def.direction);

      def.path.at(s.theta, p0);
      def.path.at(s.theta + 0.01 * def.direction, p1);
      tangent.subVectors(p1, p0).normalize();
      normal.set(tangent.z, 0, -tangent.x);
      const heading = Math.atan2(tangent.x, tangent.z);

      // Curvature → lean into the turn like a real skater.
      let dh = heading - s.prevHeading;
      dh = Math.atan2(Math.sin(dh), Math.cos(dh));
      const yawRate = dt > 0 ? dh / dt : 0;
      s.prevHeading = heading;
      const targetLean = THREE.MathUtils.clamp((speed * yawRate) / 9.8, -0.32, 0.32);
      s.lean += (targetLean - s.lean) * Math.min(1, dt * 3);

      rig.root.position.copy(p0).addScaledVector(normal, def.offset);
      rig.root.rotation.set(0, heading, 0, "YXZ");
      rig.root.rotateZ(-s.lean);

      // Stride: alternate pushes outward and back, knees bent.
      const strideRate = (speed / (def.style === "child" ? 1.3 : 2.3)) * Math.PI;
      s.stride += dt * strideRate * (1 - glide * 0.85);
      const ph = s.stride;
      const push = 1 - glide;
      const wobble = def.style === "child" ? Math.sin(t * 5.3 + def.phase) * 0.06 : 0;

      for (let i = 0; i < 2; i++) {
        const side = i === 0 ? -1 : 1;
        const phase = Math.sin(ph + (i === 0 ? 0 : Math.PI));
        const pushing = Math.max(0, phase) * push;
        const recovering = Math.max(0, -phase) * push;
        const hip = rig.hips[i];
        const knee = rig.knees[i];
        hip.rotation.x = -0.32 + pushing * 0.55 - recovering * 0.12 + (def.style === "speed" ? -0.25 : 0);
        hip.rotation.z = side * (0.05 + pushing * 0.42);
        hip.rotation.y = side * pushing * 0.25;
        knee.rotation.x = 0.42 + recovering * 0.75 - pushing * 0.25 + (def.style === "speed" ? 0.3 : 0);
      }

      const crouch = def.style === "speed" ? 0.12 : 0.06;
      rig.pelvis.position.y = 0.98 - crouch - 0.025 * Math.cos(ph * 2) * push;
      rig.pelvis.position.x = Math.sin(ph) * 0.06 * push;
      rig.pelvis.rotation.z = Math.sin(ph) * 0.07 * push + wobble;
      rig.pelvis.rotation.y = Math.sin(ph) * 0.08 * push;

      const forward = def.style === "speed" ? 0.75 : def.style === "glider" ? 0.12 : 0.3;
      rig.chest.rotation.x = forward + Math.cos(ph * 2) * 0.03 * push;
      rig.chest.rotation.y = -Math.sin(ph) * 0.14 * push;
      rig.head.rotation.x = -forward * 0.8;
      rig.head.rotation.y = Math.sin(t * 0.4 + def.phase) * 0.25;
      rig.scarfTail.rotation.x = 0.5 + speed * 0.12 + Math.sin(t * 6 + def.phase) * 0.12;

      for (let i = 0; i < 2; i++) {
        const side = i === 0 ? -1 : 1;
        const sh = rig.shoulders[i];
        const el = rig.elbows[i];
        const swing = Math.sin(ph + (i === 0 ? Math.PI : 0)) * push;
        switch (def.style) {
          case "speed":
            // Classic hands-behind-the-back speed skating.
            sh.rotation.set(0.55, 0, side * 0.12);
            el.rotation.set(0.25, 0, -side * 1.45);
            break;
          case "glider":
            // Arms open wide, like a figure skater on a long edge.
            sh.rotation.set(-0.2 + Math.sin(t * 0.8) * 0.1, 0, side * (1.25 + Math.sin(t * 0.6 + side) * 0.12));
            el.rotation.set(-0.25, 0, side * 0.2);
            break;
          case "partnerLeft":
          case "partnerRight":
          case "child": {
            // The arm nearest the partner reaches across to hold hands.
            const holdSide = def.offset > 0 ? -1 : 1;
            if (side === holdSide) {
              sh.rotation.set(-0.3, 0, side * 0.55);
              el.rotation.set(-0.15, 0, 0);
            } else {
              sh.rotation.set(swing * 0.5, 0, side * 0.22);
              el.rotation.set(-0.45, 0, 0);
            }
            break;
          }
          default:
            sh.rotation.set(swing * 0.55, 0, side * (0.2 + glide * 0.25));
            el.rotation.set(-0.5 - Math.max(0, swing) * 0.3, 0, 0);
        }
      }
    }
  });

  return (
    <group>
      {skaters.map((s, i) => (
        <primitive key={i} object={s.rig.root} />
      ))}
    </group>
  );
}
