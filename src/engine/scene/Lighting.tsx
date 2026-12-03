"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { LAKE, TREE } from "../layout";
import { worldUniforms } from "../materials/shared";
import { PALETTE } from "../palette";
import { MOON_DIR } from "./Sky";
import type { QualitySettings } from "../quality";

/**
 * Cool moonlight and sky fill against warm practical lights. Only a few real
 * lights are used; most "light" in the village is emissive geometry, glow
 * sprites and light pools, which bloom picks up.
 */
export function Lighting({ quality }: { quality: QualitySettings }) {
  const moon = useRef<THREE.DirectionalLight>(null);
  const treeLight = useRef<THREE.PointLight>(null);
  const marketLight = useRef<THREE.PointLight>(null);
  const lakeLight = useRef<THREE.PointLight>(null);
  const target = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    if (moon.current) moon.current.target = target;
  }, [target]);

  useFrame(() => {
    const l = worldUniforms.uLights.value;
    const t = worldUniforms.uTime.value;
    const glow = worldUniforms.uTreeGlow.value;
    if (treeLight.current) {
      treeLight.current.intensity =
        (60 + glow * 50) * l * (0.94 + 0.04 * Math.sin(t * 3.1) + 0.02 * Math.sin(t * 8.7));
    }
    if (marketLight.current) marketLight.current.intensity = 40 * l * (0.96 + 0.04 * Math.sin(t * 5.3));
    if (lakeLight.current) lakeLight.current.intensity = 34 * l;
  });

  const moonPos = MOON_DIR.clone().multiplyScalar(80);
  const shadowSize = 46;

  return (
    <>
      <hemisphereLight args={[PALETTE.hemiSky, PALETTE.hemiGround, 0.75]} />
      <primitive object={target} position={[-4, 0, -12]} />
      <directionalLight
        ref={moon}
        color={PALETTE.moon}
        intensity={0.85}
        position={[moonPos.x - 4, moonPos.y, moonPos.z - 12]}
        castShadow={quality.shadows}
        shadow-mapSize={[quality.shadowMapSize, quality.shadowMapSize]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
        shadow-camera-near={1}
        shadow-camera-far={200}
        shadow-camera-left={-shadowSize}
        shadow-camera-right={shadowSize}
        shadow-camera-top={shadowSize}
        shadow-camera-bottom={-shadowSize}
      />
      <pointLight
        ref={treeLight}
        color={PALETTE.warm}
        position={[TREE.x, 6, TREE.z + 1.5]}
        distance={42}
        decay={1.6}
      />
      <pointLight ref={marketLight} color={PALETTE.warmDeep} position={[0, 3.2, 14]} distance={22} decay={1.7} />
      <pointLight
        ref={lakeLight}
        color={PALETTE.warm}
        position={[LAKE.x + 6, 5, LAKE.z + LAKE.rz + 3]}
        distance={32}
        decay={1.6}
      />
    </>
  );
}
