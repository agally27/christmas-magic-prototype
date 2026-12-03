"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { LAKE } from "../layout";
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

const geo = {
  torso: new THREE.CapsuleGeometry(0.17, 0.36, 4, 12),
  coatSkirt: new THREE.CylinderGeometry(0.19, 0.26, 0.34, 14, 1, true),
  head: new THREE.SphereGeometry(0.115, 16, 12),
  hat: new THREE.SphereGeometry(0.125, 14, 8, 0, Math.PI * 2, 0, Math.PI / 1.9),
  hatBand: new THREE.TorusGeometry(0.118, 0.025, 6, 16),
  pompom: new THREE.IcosahedronGeometry(0.05, 1),
  scarf: new THREE.TorusGeometry(0.1, 0.045, 6, 14),
  scarfTail: new THREE.BoxGeometry(0.09, 0.32, 0.025),
  upperArm: new THREE.CapsuleGeometry(0.055, 0.22, 3, 8),
  forearm: new THREE.CapsuleGeometry(0.05, 0.2, 3, 8),
  mitten: new THREE.SphereGeometry(0.058, 8, 6),
  thigh: new THREE.CapsuleGeometry(0.078, 0.3, 3, 8),
  shin: new THREE.CapsuleGeometry(0.066, 0.3, 3, 8),
  boot: new THREE.BoxGeometry(0.11, 0.15, 0.27),
  blade: new THREE.BoxGeometry(0.014, 0.05, 0.36),
};
geo.coatSkirt.translate(0, 0, 0);
geo.hatBand.rotateX(Math.PI / 2);
geo.scarf.rotateX(Math.PI / 2);

const materialCache = new Map<string, THREE.Material>();
function mat(color: string, opts: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  const key = color + JSON.stringify(opts);
  if (!materialCache.has(key)) {
    materialCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...opts }));
  }
  return materialCache.get(key)!;
}

interface Outfit {
  coat: string;
  legs: string;
  hat: string;
  scarf: string;
  skin: string;
  boots: string;
}

interface Rig {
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

/** A stylised skater, about 1.75 m tall at scale 1. Forward is +z. */
function buildRig(o: Outfit, scale: number): Rig {
  const root = new THREE.Group();
  root.scale.setScalar(scale);
  const pelvis = joint(root, 0, 0.98, 0);
  const coat = mat(o.coat);
  part(geo.torso, coat, pelvis, 0, 0.3, 0);
  part(geo.coatSkirt, coat, pelvis, 0, 0.02, 0);

  const chest = joint(pelvis, 0, 0.36, 0);
  part(geo.scarf, mat(o.scarf), chest, 0, 0.17, 0);
  const scarfTail = part(geo.scarfTail, mat(o.scarf), chest, 0.06, 0.02, -0.14);
  const head = joint(chest, 0, 0.33, 0);
  part(geo.head, mat(o.skin, { roughness: 0.6 }), head);
  part(geo.hat, mat(o.hat, { roughness: 0.95 }), head, 0, 0.02, 0);
  part(geo.hatBand, mat(o.scarf, { roughness: 0.95 }), head, 0, 0.03, 0);
  part(geo.pompom, mat(o.scarf, { roughness: 1 }), head, 0, 0.16, 0);

  const shoulders = [-1, 1].map((side) => {
    const sh = joint(chest, side * 0.21, 0.12, 0);
    part(geo.upperArm, coat, sh, 0, -0.15, 0);
    const el = joint(sh, 0, -0.3, 0);
    part(geo.forearm, coat, el, 0, -0.13, 0);
    part(geo.mitten, mat(o.scarf, { roughness: 1 }), el, 0, -0.28, 0.01);
    return [sh, el] as const;
  });

  const legMat = mat(o.legs);
  const bootMat = mat(o.boots, { roughness: 0.45 });
  const bladeMat = mat("#d9dee8", { metalness: 1, roughness: 0.2 });
  const legs = [-1, 1].map((side) => {
    const hip = joint(pelvis, side * 0.1, 0, 0);
    part(geo.thigh, legMat, hip, 0, -0.22, 0);
    const knee = joint(hip, 0, -0.45, 0);
    part(geo.shin, legMat, knee, 0, -0.2, 0);
    part(geo.boot, bootMat, knee, 0, -0.44, 0.04);
    part(geo.blade, bladeMat, knee, 0, -0.53, 0.04);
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

const skaterMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 });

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
  { path: big, speed: 3.1, direction: 1, phase: 0, offset: 0.4, style: "partnerLeft", scale: 1, outfit: { coat: "#8e1b22", legs: "#2a2a35", hat: "#efe8dc", scarf: "#efe8dc", skin: SKIN[0], boots: "#f2f0ea" } },
  { path: big, speed: 3.1, direction: 1, phase: 0, offset: -0.4, style: "partnerRight", scale: 1.04, outfit: { coat: "#1f3a5c", legs: "#22252c", hat: "#8e1b22", scarf: "#8e1b22", skin: SKIN[1], boots: "#1a1a1d" } },
  { path: mid, speed: 2.2, direction: -1, phase: 1.4, offset: 0.35, style: "partnerLeft", scale: 1, outfit: { coat: "#2f5a44", legs: "#33302d", hat: "#c9a24a", scarf: "#c9a24a", skin: SKIN[2], boots: "#1a1a1d" } },
  { path: mid, speed: 2.2, direction: -1, phase: 1.4, offset: -0.3, style: "child", scale: 0.62, outfit: { coat: "#d14b3c", legs: "#2b3a66", hat: "#f2f0ea", scarf: "#2b3a66", skin: SKIN[0], boots: "#f2f0ea" } },
  { path: big, speed: 3.8, direction: 1, phase: 2.6, offset: 0, style: "speed", scale: 1, outfit: { coat: "#3b2f4a", legs: "#1d1d22", hat: "#3b2f4a", scarf: "#d6b46a", skin: SKIN[3], boots: "#1a1a1d" } },
  { path: eight, speed: 1.9, direction: 1, phase: 0.5, offset: 0, style: "glider", scale: 0.97, outfit: { coat: "#e8e1d4", legs: "#e8e1d4", hat: "#a51d2d", scarf: "#a51d2d", skin: SKIN[4], boots: "#f2f0ea" } },
  { path: big, speed: 2.7, direction: 1, phase: 4.4, offset: 0, style: "stroll", scale: 0.98, outfit: { coat: "#6b4a2f", legs: "#2a2a35", hat: "#2f5a44", scarf: "#2f5a44", skin: SKIN[1], boots: "#2a1d15" } },
  { path: mid, speed: 2.5, direction: -1, phase: 4.2, offset: 0, style: "stroll", scale: 0.92, outfit: { coat: "#b04a6a", legs: "#26262e", hat: "#efe8dc", scarf: "#efe8dc", skin: SKIN[3], boots: "#f2f0ea" } },
  { path: big, speed: 2.9, direction: 1, phase: 5.5, offset: 0, style: "stroll", scale: 1.02, outfit: { coat: "#2c4f6e", legs: "#1d1d22", hat: "#d6b46a", scarf: "#a51d2d", skin: SKIN[2], boots: "#1a1a1d" } },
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
