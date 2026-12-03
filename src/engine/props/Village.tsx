"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { COTTAGES } from "../layout";
import { bindWorldUniforms, createSnowMaterial, createWindowMaterial, worldUniforms } from "../materials/shared";
import { GlowField, LightPools } from "../scene/Glow";
import { GeometryBucket } from "../utils/geometry";
import { mulberry32 } from "../utils/random";
import { buildCottage, type CottageOutputs } from "./cottage";

/** All cottages, merged by material: a handful of draw calls for the whole village. */
export function Village() {
  const built = useMemo(() => {
    const bucket = new GeometryBucket({ glass: ["aPhase"] });
    const out: CottageOutputs = { glows: [], pools: [], chimneys: [] };
    for (const spec of COTTAGES) buildCottage(bucket, spec, out);
    return {
      painted: bucket.build("painted")!,
      snow: bucket.build("snow")!,
      glass: bucket.build("glass")!,
      ice: bucket.build("ice")!,
      ...out,
    };
  }, []);

  const materials = useMemo(
    () => ({
      painted: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 }),
      snow: createSnowMaterial(),
      glass: bindWorldUniforms(createWindowMaterial()),
      ice: new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.08,
        metalness: 0.1,
        transparent: true,
        opacity: 0.82,
        envMapIntensity: 2,
      }),
    }),
    [],
  );

  return (
    <group>
      <mesh geometry={built.painted} material={materials.painted} castShadow receiveShadow />
      <mesh geometry={built.snow} material={materials.snow} castShadow receiveShadow />
      <mesh geometry={built.glass} material={materials.glass} />
      <mesh geometry={built.ice} material={materials.ice} />
      <GlowField glows={built.glows} intensity={1.2} />
      <LightPools pools={built.pools} />
      <ChimneySmoke chimneys={built.chimneys} />
    </group>
  );
}

/** Lazy wood smoke curling from every chimney, drifting with the breeze. */
function ChimneySmoke({ chimneys }: { chimneys: THREE.Vector3[] }) {
  const { geometry, material } = useMemo(() => {
    const perChimney = 26;
    const n = chimneys.length * perChimney;
    const origin = new Float32Array(n * 3);
    const params = new Float32Array(n * 2);
    const rng = mulberry32(51);
    chimneys.forEach((c, ci) => {
      // A few chimneys are cold tonight.
      const active = ci % 4 !== 3;
      for (let i = 0; i < perChimney; i++) {
        const k = ci * perChimney + i;
        origin.set([c.x, c.y, c.z], k * 3);
        params.set([i / perChimney + rng() * 0.02, active ? 0.7 + rng() * 0.6 : 0], k * 2);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(origin, 3));
    g.setAttribute("aParams", new THREE.BufferAttribute(params, 2));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: true,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uScale: { value: 600 } }]),
      vertexShader: /* glsl */ `
        #include <common>
        #include <fog_pars_vertex>
        uniform float uTime;
        uniform float uScale;
        attribute vec2 aParams;
        varying float vAlpha;
        varying float vLife;
        void main() {
          float life = fract(aParams.x + uTime * 0.045 * aParams.y);
          vLife = life;
          vec3 p = position;
          float rise = life * 7.0;
          p.y += rise;
          p.x += life * life * 5.0 + sin(life * 6.0 + aParams.x * 30.0) * 0.4 * life;
          p.z += life * 1.5 + cos(life * 5.0 + aParams.x * 20.0) * 0.3 * life;
          vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          gl_PointSize = (0.8 + life * 4.5) * length(modelMatrix[0].xyz) * uScale / max(-mvPosition.z, 0.1);
          vAlpha = smoothstep(0.0, 0.08, life) * (1.0 - smoothstep(0.45, 1.0, life)) * step(0.01, aParams.y);
          #include <fog_vertex>
        }
      `,
      fragmentShader: /* glsl */ `
        #include <common>
        #include <fog_pars_fragment>
        varying float vAlpha;
        varying float vLife;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          float a = (1.0 - smoothstep(0.0, 1.0, d)) * vAlpha * 0.075;
          if (a < 0.002) discard;
          vec3 col = mix(vec3(0.55, 0.52, 0.55), vec3(0.42, 0.45, 0.6), vLife);
          gl_FragColor = vec4(col, a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }
      `,
    });
    m.uniforms.uTime = worldUniforms.uTime;
    return { geometry: g, material: m };
  }, [chimneys]);

  return (
    <points
      geometry={geometry}
      material={material}
      frustumCulled={false}
      renderOrder={4}
      onBeforeRender={(renderer) => {
        material.uniforms.uScale.value = renderer.getDrawingBufferSize(tmp).y * 0.9;
      }}
    />
  );
}

const tmp = new THREE.Vector2();
