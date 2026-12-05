"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { cameraClearings } from "../camera/shots";
import { COTTAGES, heightAt, lakeDistance, LAMPS, pathDistance, STALLS, TREE } from "../layout";
import { applyWindSway } from "../materials/shared";
import { conifer } from "../utils/geometry";
import { mulberry32 } from "../utils/random";

export interface Placement {
  x: number;
  y: number;
  z: number;
  scale: number;
  rot: number;
}

const VARIANTS = [
  { height: 9, radius: 2.6, tiers: 7, snow: 0.75, green: "#0b2616", seed: 1 },
  { height: 11, radius: 2.4, tiers: 8, snow: 0.6, green: "#0a211a", seed: 2 },
  { height: 7.5, radius: 2.9, tiers: 6, snow: 0.85, green: "#0d2a17", seed: 3 },
];

/**
 * Snow-laden firs ringing the valley. Placement keeps clear of paths,
 * cottages, the lake and the camera's flight path; density grows with
 * distance so the village sits in a clearing within a forest. The near ring
 * casts shadows, the rest doesn't, to save fill rate.
 */
export function PineForest({ count }: { count: number }) {
  const placements = useMemo(() => {
    const rng = mulberry32(808);
    const clear = cameraClearings();
    const near: Placement[][] = VARIANTS.map(() => []);
    const far: Placement[][] = VARIANTS.map(() => []);
    let placed = 0;
    let attempts = 0;
    while (placed < count && attempts < count * 40) {
      attempts++;
      const a = rng() * Math.PI * 2;
      const r = 18 + Math.pow(rng(), 0.8) * 160;
      const x = TREE.x + Math.sin(a) * r;
      const z = TREE.z + Math.cos(a) * r;
      // Sparse inside the village, dense beyond.
      if (r < 55 && rng() > 0.28) continue;
      if (lakeDistance(x, z) < 1.3) continue;
      if (pathDistance(x, z) < 2.2) continue;
      if (COTTAGES.some((c) => Math.hypot(c.x - x, c.z - z) < Math.max(c.width, c.depth) / 2 + 3.2)) continue;
      if (STALLS.some((s) => Math.hypot(s.x - x, s.z - z) < 4.5)) continue;
      if (LAMPS.some((l) => Math.hypot(l.x - x, l.z - z) < 2)) continue;
      if (clear.some((p) => Math.hypot(p.x - x, p.z - z) < 4 + Math.max(0, 10 - p.y) * 0.25)) continue;
      // Keep the market approach open in the opening shots.
      if (Math.abs(x) < 9 && z > 10 && z < 100) continue;

      const variant = Math.floor(rng() * VARIANTS.length);
      const scale = (0.7 + rng() * 0.7) * (r > 90 ? 1.25 : 1);
      const p = { x, y: heightAt(x, z) - 0.15, z, scale, rot: rng() * Math.PI * 2 };
      (r < 60 ? near : far)[variant].push(p);
      placed++;
    }
    return { near, far };
  }, [count]);

  const geometries = useMemo(
    () => VARIANTS.map((v) => conifer({ ...v, rng: mulberry32(v.seed * 97) })),
    [],
  );
  const material = useMemo(
    () => applyWindSway(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, envMapIntensity: 0.5 }), 0.12, 10),
    [],
  );

  return (
    <group>
      {VARIANTS.map((_, i) => (
        <InstancedTrees key={`n${i}`} geometry={geometries[i]} material={material} items={placements.near[i]} shadows />
      ))}
      {VARIANTS.map((_, i) => (
        <InstancedTrees key={`f${i}`} geometry={geometries[i]} material={material} items={placements.far[i]} />
      ))}
    </group>
  );
}

export function InstancedTrees({
  geometry,
  material,
  items,
  shadows = false,
}: {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  items: Placement[];
  shadows?: boolean;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    const p = new THREE.Vector3();
    items.forEach((it, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), it.rot);
      s.set(it.scale, it.scale * (0.9 + ((i * 7) % 5) * 0.05), it.scale);
      p.set(it.x, it.y, it.z);
      m.compose(p, q, s);
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [items]);
  if (!items.length) return null;
  return (
    <instancedMesh
      ref={ref}
      args={[geometry, material, items.length]}
      castShadow={shadows}
      receiveShadow={shadows}
    />
  );
}
