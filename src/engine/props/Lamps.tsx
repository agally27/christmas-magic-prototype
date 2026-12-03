"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { heightAt, lakeDistance, LAMPS, TREE } from "../layout";
import { bindWorldUniforms, createSnowMaterial, createWindowMaterial } from "../materials/shared";
import { GlowField, LightPools, type GlowSpec } from "../scene/Glow";
import { GeometryBucket, m4, paint, setFloatAttribute } from "../utils/geometry";

/**
 * Victorian-style lantern posts lining the paths: cast-iron post, a glazed
 * lantern with a flickering flame, a snow cap and a festive bow.
 */
export function Lamps() {
  const built = useMemo(() => {
    const bucket = new GeometryBucket({ glass: ["aPhase"] });
    const glows: GlowSpec[] = [];
    const pools: { x: number; y: number; z: number; radius: number; color: string; strength?: number }[] = [];
    const iron = "#1c1b20";
    LAMPS.forEach((lamp, i) => {
      const y = heightAt(lamp.x, lamp.z);
      // Face the lantern toward the tree so the arm reads nicely.
      const face = Math.atan2(TREE.x - lamp.x, TREE.z - lamp.z);
      const w = m4(lamp.x, y, lamp.z, 0, face, 0);
      const add = (key: string, g: THREE.BufferGeometry, local: THREE.Matrix4) =>
        bucket.add(key, g, w.clone().multiply(local));

      add("painted", paint(new THREE.CylinderGeometry(0.16, 0.22, 0.5, 8), iron), m4(0, 0.25, 0));
      add("painted", paint(new THREE.CylinderGeometry(0.05, 0.07, 3.0, 8), iron), m4(0, 1.75, 0));
      add("painted", paint(new THREE.TorusGeometry(0.07, 0.02, 6, 10).rotateX(Math.PI / 2), iron), m4(0, 1.2, 0));
      // Lantern housing.
      const top = 3.25;
      add("painted", paint(new THREE.CylinderGeometry(0.07, 0.2, 0.1, 6), iron), m4(0, top - 0.42, 0));
      add("painted", paint(new THREE.ConeGeometry(0.28, 0.3, 6), iron), m4(0, top + 0.15, 0));
      add("painted", paint(new THREE.SphereGeometry(0.05, 6, 5), iron), m4(0, top + 0.33, 0));
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        add("painted", paint(new THREE.BoxGeometry(0.025, 0.5, 0.025), iron), m4(Math.sin(a) * 0.21, top - 0.15, Math.cos(a) * 0.21));
      }
      const glass = setFloatAttribute(
        paint(new THREE.CylinderGeometry(0.2, 0.17, 0.48, 6, 1, true), "#f2c98a"),
        "aPhase",
        0.2 + ((i * 0.37) % 0.8),
      );
      add("glass", glass, m4(0, top - 0.15, 0));
      add("snow", paint(new THREE.SphereGeometry(0.27, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.45, 1), "#ffffff"), m4(0, top + 0.12, 0));
      // Red bow and a sprig of greenery on the post.
      add("painted", paint(new THREE.TorusGeometry(0.1, 0.035, 6, 10), "#a3141f"), m4(-0.07, 2.3, 0.06, 0, 0, 0.6));
      add("painted", paint(new THREE.TorusGeometry(0.1, 0.035, 6, 10), "#a3141f"), m4(0.07, 2.3, 0.06, 0, 0, -0.6));
      add("painted", paint(new THREE.ConeGeometry(0.16, 0.45, 6), "#1f4a2c"), m4(0, 2.45, 0.02));

      const p = new THREE.Vector3(0, top - 0.15, 0).applyMatrix4(w);
      glows.push({ position: [p.x, p.y, p.z], color: "#ffb257", size: 2.8, flicker: 0.5 });
      glows.push({ position: [p.x, p.y, p.z], color: "#fff0d0", size: 0.7, flicker: 0.3 });
      // Near the lake, keep the pool on the bank: the ice shows reflections instead.
      const nearIce = lakeDistance(lamp.x, lamp.z) < 1.35;
      pools.push({ x: lamp.x, y, z: lamp.z, radius: nearIce ? 2.2 : 4.2, color: "#ffa04d", strength: 0.42 });
    });
    return {
      painted: bucket.build("painted")!,
      snow: bucket.build("snow")!,
      glass: bucket.build("glass")!,
      glows,
      pools,
    };
  }, []);

  const materials = useMemo(
    () => ({
      painted: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.4 }),
      snow: createSnowMaterial(),
      glass: (() => {
        const m = bindWorldUniforms(createWindowMaterial());
        m.uniforms.uIntensity.value = 3.2;
        m.uniforms.uCurtains.value = 0;
        m.side = THREE.DoubleSide;
        return m;
      })(),
    }),
    [],
  );

  return (
    <group>
      <mesh geometry={built.painted} material={materials.painted} castShadow receiveShadow />
      <mesh geometry={built.snow} material={materials.snow} />
      <mesh geometry={built.glass} material={materials.glass} />
      <GlowField glows={built.glows} intensity={1.15} />
      <LightPools pools={built.pools} />
    </group>
  );
}
