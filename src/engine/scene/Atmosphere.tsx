"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { heightAt, lakeDistance, LAKE } from "../layout";
import { PALETTE } from "../palette";
import { fbm, mulberry32, valueNoise2D } from "../utils/random";
import { mistTexture } from "../utils/textures";

/**
 * Low-lying mist: soft billboards drifting slowly over the lake and between
 * the trees, thickest over the ice where cold air pools.
 */
export function Mist({ count }: { count: number }) {
  const group = useRef<THREE.Group>(null);
  const sprites = useMemo(() => {
    const rng = mulberry32(77);
    const tex = mistTexture();
    const list: { sprite: THREE.Sprite; base: THREE.Vector3; speed: number; phase: number }[] = [];
    for (let i = 0; i < count; i++) {
      let x: number;
      let z: number;
      if (i < count * 0.45) {
        // Over the lake.
        const a = rng() * Math.PI * 2;
        const r = Math.sqrt(rng()) * 1.05;
        x = LAKE.x + Math.sin(a) * LAKE.rx * r;
        z = LAKE.z + Math.cos(a) * LAKE.rz * r;
      } else {
        const a = rng() * Math.PI * 2;
        const r = 30 + rng() * 70;
        x = Math.sin(a) * r;
        z = Math.cos(a) * r;
      }
      const onLake = lakeDistance(x, z) < 1.1;
      const scale = onLake ? 14 + rng() * 10 : 22 + rng() * 18;
      const mat = new THREE.SpriteMaterial({
        map: tex,
        color: new THREE.Color(PALETTE.fog).lerp(new THREE.Color("#9aa6d8"), 0.55),
        transparent: true,
        opacity: onLake ? 0.5 : 0.38,
        depthWrite: false,
        fog: true,
      });
      mat.rotation = rng() * Math.PI * 2;
      const sprite = new THREE.Sprite(mat);
      sprite.scale.set(scale, scale * 0.42, 1);
      const base = new THREE.Vector3(x, heightAt(x, z) + 0.8 + rng() * 1.2, z);
      sprite.position.copy(base);
      sprite.renderOrder = 3;
      list.push({ sprite, base, speed: 0.15 + rng() * 0.25, phase: rng() * 100 });
    }
    return list;
  }, [count]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    for (const s of sprites) {
      s.sprite.position.x = s.base.x + Math.sin(t * 0.05 * s.speed + s.phase) * 4;
      s.sprite.position.z = s.base.z + Math.cos(t * 0.04 * s.speed + s.phase) * 3;
      s.sprite.material.rotation += 0.0004 * s.speed;
    }
  });

  return (
    <group ref={group}>
      {sprites.map((s, i) => (
        <primitive key={i} object={s.sprite} />
      ))}
    </group>
  );
}

/**
 * Distant mountain ring. Fog turns these into soft layered silhouettes,
 * giving the valley a sense of scale and enclosure.
 */
export function Mountains() {
  const geometry = useMemo(() => {
    const n = valueNoise2D(3);
    const segs = 220;
    const g = new THREE.CylinderGeometry(1, 1, 1, segs, 6, true);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const snow = new THREE.Color("#8e99c4");
    const rock = new THREE.Color("#22263f");
    const fog = new THREE.Color(PALETTE.fog);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const yRel = pos.getY(i) + 0.5; // 0 bottom .. 1 top
      const a = Math.atan2(x, z);
      // Ridged noise gives sharp alpine peaks rather than rolling dunes.
      const ridgedAt = (f: number) => 1 - Math.abs(fbm(n, Math.cos(a) * f + 10, Math.sin(a) * f + 10, 4) * 2 - 1);
      const ridge = Math.pow(ridgedAt(2.2), 2) * 0.65 + Math.pow(ridgedAt(7), 3) * 0.35;
      const peak = 6 + ridge * 58;
      // Lower behind the afterglow so the southern sky stays open.
      const southDip = 1 - 0.45 * Math.max(0, Math.cos(a - 0.35)) ** 3;
      const radius = 400 + (fbm(n, a * 4, 3, 2) - 0.5) * 60;
      const h = yRel * peak * southDip - 8;
      const inward = 1 - yRel * 0.18;
      pos.setXYZ(i, Math.sin(a) * radius * inward, h, Math.cos(a) * radius * inward);
      const streak = fbm(n, a * 9, yRel * 3, 3);
      c.copy(rock).lerp(snow, Math.min(1, Math.max(0, yRel * 1.4 - 0.25 + (streak - 0.5) * 1.2)));
      // Aerial perspective is baked in: fog is too dense out here to see them otherwise.
      c.lerp(fog, 0.9 - yRel * 0.22);
      colors.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, []);

  return (
    <mesh geometry={geometry} renderOrder={-5}>
      <meshBasicMaterial vertexColors fog={false} side={THREE.DoubleSide} />
    </mesh>
  );
}
