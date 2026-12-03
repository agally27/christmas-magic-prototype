"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { bindWorldUniforms, createBulbMaterial } from "../materials/shared";

export interface Bulb {
  position: THREE.Vector3;
  color: THREE.ColorRepresentation;
  phase: number;
}

/** Instanced emissive bulbs: one draw call for any number of fairy lights. */
export function BulbField({
  bulbs,
  radius = 0.08,
  intensity = 4,
  twinkle = 0.4,
}: {
  bulbs: Bulb[];
  radius?: number;
  intensity?: number;
  twinkle?: number;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geometry = useMemo(() => {
    const g = new THREE.SphereGeometry(radius, 10, 8);
    const colors = new Float32Array(bulbs.length * 3);
    const phases = new Float32Array(bulbs.length);
    const c = new THREE.Color();
    bulbs.forEach((b, i) => {
      c.set(b.color);
      colors.set([c.r, c.g, c.b], i * 3);
      phases[i] = b.phase;
    });
    g.setAttribute("aColor", new THREE.InstancedBufferAttribute(colors, 3));
    g.setAttribute("aPhase", new THREE.InstancedBufferAttribute(phases, 1));
    return g;
  }, [bulbs, radius]);
  const material = useMemo(() => bindWorldUniforms(createBulbMaterial({ intensity, twinkle })), [intensity, twinkle]);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    bulbs.forEach((b, i) => {
      m.makeTranslation(b.position.x, b.position.y, b.position.z);
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [bulbs]);

  if (!bulbs.length) return null;
  return <instancedMesh ref={ref} args={[geometry, material, bulbs.length]} frustumCulled={false} />;
}

/** Points along a hanging string between two anchors (a catenary-like sag). */
export function festoon(a: THREE.Vector3, b: THREE.Vector3, sag: number, spacing: number) {
  const len = a.distanceTo(b);
  const n = Math.max(2, Math.round(len / spacing));
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const p = a.clone().lerp(b, t);
    p.y -= Math.sin(t * Math.PI) * sag;
    pts.push(p);
  }
  return pts;
}
