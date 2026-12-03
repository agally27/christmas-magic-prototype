"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { heightAt, lakeDistance, pathDistance, TREE } from "../layout";
import { createSnowMaterial } from "../materials/shared";
import { PALETTE } from "../palette";
import { valueNoise2D } from "../utils/random";

const SIZE = 460;

/**
 * Snow-covered ground: flat plaza, trodden paths, gentle drifts and rolling
 * hills toward the treeline. Resolution is concentrated in the village by
 * warping the grid, so far hills stay cheap.
 */
export function Terrain({ segments }: { segments: number }) {
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(SIZE, SIZE, segments, segments);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const snow = new THREE.Color(PALETTE.snow);
    const path = new THREE.Color(PALETTE.snowPath);
    const shade = new THREE.Color("#c9d3ef");
    const n = valueNoise2D(31);
    const c = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      // Warp: denser vertices near the centre.
      const u = pos.getX(i) / (SIZE / 2);
      const v = pos.getZ(i) / (SIZE / 2);
      const warp = (t: number) => Math.sign(t) * Math.pow(Math.abs(t), 1.7);
      const x = warp(u) * (SIZE / 2) + TREE.x;
      const z = warp(v) * (SIZE / 2) + TREE.z;
      pos.setXYZ(i, x, heightAt(x, z), z);

      const pd = pathDistance(x, z);
      const trodden = 1 - Math.min(1, Math.max(0, (pd + 0.6) / 1.6));
      const mottling = n(x * 0.35, z * 0.35);
      c.copy(snow).lerp(shade, mottling * 0.35);
      c.lerp(path, trodden * (0.55 + 0.25 * n(x * 1.3, z * 1.3)));
      // Lake shore: slightly blue, wind-scoured snow.
      const ld = lakeDistance(x, z);
      if (ld < 1.3) c.lerp(shade, (1.3 - ld) * 0.8);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, [segments]);

  const material = useMemo(() => createSnowMaterial({ sparkle: 1 }), []);

  return <mesh geometry={geometry} material={material} receiveShadow />;
}
