"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { bindWorldUniforms } from "../materials/shared";

export interface GlowSpec {
  position: [number, number, number];
  color: THREE.ColorRepresentation;
  /** World-space diameter of the halo in metres. */
  size: number;
  /** Flicker amount 0..1 (candle/lantern), 0 for steady light. */
  flicker?: number;
  /** Fraction of the light that's present before the village "lights up". */
  base?: number;
}

/**
 * All halos in the world in a single draw call: additive, size-attenuated
 * point sprites that fade properly in fog and flicker like flames.
 */
export function GlowField({ glows, intensity = 1, strength }: { glows: GlowSpec[]; intensity?: number; strength?: () => number }) {
  const { geometry, material } = useMemo(() => {
    const n = glows.length;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const params = new Float32Array(n * 4);
    const c = new THREE.Color();
    glows.forEach((g, i) => {
      pos.set(g.position, i * 3);
      c.set(g.color);
      col.set([c.r, c.g, c.b], i * 3);
      params.set([g.size, g.flicker ?? 0, (i * 0.618) % 1, g.base ?? 0.25], i * 4);
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
    geo.setAttribute("aParams", new THREE.BufferAttribute(params, 4));

    const mat = bindWorldUniforms(
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: true,
        uniforms: THREE.UniformsUtils.merge([
          THREE.UniformsLib.fog,
          { uIntensity: { value: intensity }, uScale: { value: 1 } },
        ]),
        vertexShader: /* glsl */ `
          #include <common>
          #include <fog_pars_vertex>
          uniform float uTime;
          uniform float uLights;
          uniform float uScale;
          attribute vec3 aColor;
          attribute vec4 aParams;
          varying vec3 vColor;
          varying float vStrength;
          void main() {
            vColor = aColor;
            float f = aParams.y;
            float ph = aParams.z * 50.0;
            float flick = 1.0 - f * (0.18 * (0.5 + 0.5 * sin(uTime * 7.0 + ph)) + 0.12 * (0.5 + 0.5 * sin(uTime * 13.7 + ph * 1.3)));
            float lit = mix(aParams.w, 1.0, smoothstep(aParams.z * 0.7, aParams.z * 0.7 + 0.25, uLights));
            vStrength = flick * lit;
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * mvPosition;
            // Halos scale with their group, so miniature scenes get miniature glows.
            gl_PointSize = aParams.x * length(modelMatrix[0].xyz) * uScale / max(-mvPosition.z, 0.1);
            #include <fog_vertex>
          }
        `,
        fragmentShader: /* glsl */ `
          #include <common>
          #include <fog_pars_fragment>
          uniform float uIntensity;
          varying vec3 vColor;
          varying float vStrength;
          void main() {
            float d = length(gl_PointCoord - 0.5) * 2.0;
            float a = exp(-d * d * 5.0) * 0.8 + exp(-d * d * 40.0) * 0.6;
            a *= 1.0 - smoothstep(0.85, 1.0, d);
            vec3 col = vColor * a * uIntensity * vStrength;
            #ifdef USE_FOG
              #ifdef FOG_EXP2
                float fogFactor = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
              #else
                float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
              #endif
              col *= 1.0 - fogFactor * 0.85;
            #endif
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    );
    return { geometry: geo, material: mat };
  }, [glows, intensity]);

  return (
    <points
      geometry={geometry}
      material={material}
      frustumCulled={false}
      onBeforeRender={(renderer) => {
        // Convert world size to pixels for the current viewport.
        const h = renderer.getDrawingBufferSize(tmpSize).y;
        material.uniforms.uScale.value = h * 0.9;
        if (strength) material.uniforms.uIntensity.value = intensity * strength();
      }}
    />
  );
}

const tmpSize = new THREE.Vector2();

/**
 * Warm pools of light on the snow beneath lanterns and windows: additive
 * decals, one instanced draw call.
 */
export function LightPools({
  pools,
}: {
  pools: { x: number; y: number; z: number; radius: number; color: THREE.ColorRepresentation; strength?: number }[];
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const { geometry, material } = useMemo(() => {
    const geo = new THREE.PlaneGeometry(2, 2);
    geo.rotateX(-Math.PI / 2);
    const colors = new Float32Array(pools.length * 3);
    const c = new THREE.Color();
    pools.forEach((p, i) => {
      c.set(p.color).multiplyScalar(p.strength ?? 1);
      colors.set([c.r, c.g, c.b], i * 3);
    });
    geo.setAttribute("aColor", new THREE.InstancedBufferAttribute(colors, 3));
    const mat = bindWorldUniforms(
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        uniforms: {},
        vertexShader: /* glsl */ `
          attribute vec3 aColor;
          varying vec3 vColor;
          varying vec2 vUv;
          void main() {
            vColor = aColor;
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uLights;
          varying vec3 vColor;
          varying vec2 vUv;
          void main() {
            float d = length(vUv - 0.5) * 2.0;
            float a = pow(max(1.0 - d, 0.0), 2.2);
            gl_FragColor = vec4(vColor * a * (0.15 + 0.85 * uLights), 1.0);
          }
        `,
      }),
    );
    return { geometry: geo, material: mat };
  }, [pools]);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    pools.forEach((p, i) => {
      m.makeScale(p.radius, 1, p.radius).setPosition(p.x, p.y + 0.06, p.z);
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [pools]);

  return <instancedMesh ref={ref} args={[geometry, material, pools.length]} frustumCulled={false} renderOrder={2} />;
}
