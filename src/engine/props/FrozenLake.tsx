"use client";

import { MeshReflectorMaterial } from "@react-three/drei";
import { useMemo } from "react";
import * as THREE from "three";
import { heightAt, LAKE } from "../layout";
import { createSnowMaterial } from "../materials/shared";
import { GeometryBucket, m4, paint } from "../utils/geometry";
import { mulberry32, range } from "../utils/random";
import { iceTexture } from "../utils/textures";
import type { QualitySettings } from "../quality";

/**
 * The frozen lake: a real-time planar reflection with blur and a scratch/
 * crack roughness map, so lights and skaters reflect softly in worn ice.
 * Rocks, reeds, a little jetty and a bench dress the shoreline.
 */
export function FrozenLake({ quality }: { quality: QualitySettings }) {
  const iceGeometry = useMemo(() => {
    const g = new THREE.CircleGeometry(1, 96);
    g.rotateX(-Math.PI / 2);
    g.scale(LAKE.rx * 1.04, 1, LAKE.rz * 1.04);
    // Rescale UVs so the detail map tiles in metres.
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 2);
    return g;
  }, []);
  const detail = useMemo(() => iceTexture(), []);

  const shore = useMemo(() => {
    const rng = mulberry32(64);
    const bucket = new GeometryBucket();
    // Rocks poking through the snow along the bank.
    for (let i = 0; i < 26; i++) {
      const a = rng() * Math.PI * 2;
      const k = range(rng, 1.02, 1.16);
      const x = LAKE.x + Math.sin(a) * LAKE.rx * k;
      const z = LAKE.z + Math.cos(a) * LAKE.rz * k;
      const s = range(rng, 0.3, 0.9);
      const y = heightAt(x, z);
      const rock = new THREE.DodecahedronGeometry(1, 0);
      const mat = m4(x, y - s * 0.3, z, rng() * 3, rng() * 3, 0, s * range(rng, 1, 1.6), s * 0.7, s);
      bucket.add("painted", paint(rock, "#4b4a55", 0.25, rng), mat);
      const cap = new THREE.SphereGeometry(1, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2.4);
      bucket.add("snow", paint(cap, "#ffffff"), m4(x, y + s * 0.18, z, 0, rng() * 3, 0, s * 1.05, s * 0.35, s * 0.95));
    }
    // Reeds and bulrushes.
    for (let i = 0; i < 90; i++) {
      const a = rng() * Math.PI * 2;
      const k = range(rng, 0.97, 1.06);
      const x = LAKE.x + Math.sin(a) * LAKE.rx * k;
      const z = LAKE.z + Math.cos(a) * LAKE.rz * k;
      if (Math.sin(a) > 0.6 && Math.cos(a) > -0.2) continue; // keep the jetty side clear
      const h = range(rng, 0.6, 1.4);
      const reed = new THREE.CylinderGeometry(0.008, 0.018, h, 4);
      reed.translate(0, h / 2, 0);
      bucket.add("painted", paint(reed, rng() > 0.5 ? "#8a7a56" : "#6e6346"), m4(x, Math.max(heightAt(x, z), LAKE.iceY), z, (rng() - 0.5) * 0.4, 0, (rng() - 0.5) * 0.4));
      if (rng() > 0.6) {
        const head = new THREE.CapsuleGeometry(0.03, 0.14, 2, 6);
        bucket.add("painted", paint(head, "#4a3020"), m4(x, Math.max(heightAt(x, z), LAKE.iceY) + h - 0.05, z));
      }
    }
    // A small wooden jetty on the east bank.
    const jx = LAKE.x + LAKE.rx * 0.93;
    const jz = LAKE.z + 3;
    const jettyRot = -Math.PI / 2 + 0.15;
    const jetty = m4(jx, 0.32, jz, 0, jettyRot, 0);
    for (let i = 0; i < 9; i++) {
      const plank = new THREE.BoxGeometry(1.8, 0.07, 0.36);
      bucket.add("painted", paint(plank, i % 2 ? "#6d4c35" : "#7a5539", 0.1, rng), jetty.clone().multiply(m4(0, 0, i * 0.4 - 0.4)));
    }
    for (const sx of [-0.8, 0.8]) {
      for (const pz of [-0.4, 1.4, 3.0]) {
        const post = new THREE.CylinderGeometry(0.08, 0.09, 1.3, 6);
        bucket.add("painted", paint(post, "#4d3727"), jetty.clone().multiply(m4(sx, -0.2, pz)));
        const cap = new THREE.SphereGeometry(0.11, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2);
        bucket.add("snow", paint(cap, "#ffffff"), jetty.clone().multiply(m4(sx, 0.45, pz)));
      }
    }
    const jettySnow = new THREE.BoxGeometry(1.5, 0.06, 3.4);
    bucket.add("snow", paint(jettySnow, "#ffffff"), jetty.clone().multiply(m4(0.05, 0.06, 1.2)));
    // A bench facing the ice.
    const bx = LAKE.x - 4;
    const bz = LAKE.z + LAKE.rz + 2.6;
    const by = heightAt(bx, bz);
    const bench = m4(bx, by, bz, 0, Math.PI, 0);
    const seat = new THREE.BoxGeometry(1.8, 0.08, 0.5);
    bucket.add("painted", paint(seat, "#6b4a33"), bench.clone().multiply(m4(0, 0.48, 0)));
    const back = new THREE.BoxGeometry(1.8, 0.45, 0.06);
    bucket.add("painted", paint(back, "#6b4a33"), bench.clone().multiply(m4(0, 0.8, -0.24, -0.15)));
    for (const sx of [-0.8, 0.8]) {
      const leg = new THREE.BoxGeometry(0.08, 0.48, 0.45);
      bucket.add("painted", paint(leg, "#26221f"), bench.clone().multiply(m4(sx, 0.24, 0)));
    }
    const seatSnow = new THREE.BoxGeometry(1.7, 0.07, 0.42);
    bucket.add("snow", paint(seatSnow, "#ffffff"), bench.clone().multiply(m4(0, 0.55, 0)));
    return { painted: bucket.build("painted")!, snow: bucket.build("snow")! };
  }, []);

  const shoreMaterials = useMemo(
    () => ({
      painted: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }),
      snow: createSnowMaterial(),
    }),
    [],
  );

  return (
    <group>
      <mesh geometry={iceGeometry} position={[LAKE.x, LAKE.iceY, LAKE.z]} receiveShadow>
        <MeshReflectorMaterial
          resolution={quality.reflectorResolution}
          blur={quality.reflectorBlur}
          mixBlur={0.8}
          mixStrength={2.6}
          mixContrast={1}
          mirror={0.6}
          depthScale={0}
          roughness={0.6}
          roughnessMap={detail}
          distortionMap={detail}
          distortion={0.08}
          metalness={0.35}
          color="#a3b6d8"
          envMapIntensity={0.6}
        />
      </mesh>
      <mesh geometry={shore.painted} material={shoreMaterials.painted} castShadow receiveShadow />
      <mesh geometry={shore.snow} material={shoreMaterials.snow} receiveShadow />
    </group>
  );
}
