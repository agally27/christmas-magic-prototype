"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { worldUniforms } from "../materials/shared";
import { mulberry32 } from "../utils/random";

interface SnowLayerProps {
  count: number;
  /** Size of the box of snow that travels with the camera. */
  extent: [number, number, number];
  size: [number, number];
  fallSpeed: [number, number];
  opacity: number;
  seed: number;
  /** Softness of the flake: 0 crisp, 1 very soft bokeh. */
  softness: number;
}

/**
 * A wrapping volume of snowflakes that follows the camera, so snow is
 * always falling around the viewer without simulating the whole world.
 * Every flake has its own size, fall speed, sway and spin; distance fading
 * and fog give it real depth.
 */
function SnowLayer({ count, extent, size, fallSpeed, opacity, seed, softness }: SnowLayerProps) {
  const { gl } = useThree();
  const { geometry, material } = useMemo(() => {
    const rng = mulberry32(seed);
    const positions = new Float32Array(count * 3);
    const params = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = rng() * extent[0];
      positions[i * 3 + 1] = rng() * extent[1];
      positions[i * 3 + 2] = rng() * extent[2];
      params[i * 4] = size[0] + Math.pow(rng(), 2.2) * (size[1] - size[0]);
      params[i * 4 + 1] = fallSpeed[0] + rng() * (fallSpeed[1] - fallSpeed[0]);
      params[i * 4 + 2] = rng() * Math.PI * 2;
      params[i * 4 + 3] = 0.4 + rng() * 1.2;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    g.setAttribute("aParams", new THREE.BufferAttribute(params, 4));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);

    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: true,
      uniforms: THREE.UniformsUtils.merge([
        THREE.UniformsLib.fog,
        {
          uExtent: { value: new THREE.Vector3(...extent) },
          uCamera: { value: new THREE.Vector3() },
          uPixelRatio: { value: 1 },
          uOpacity: { value: opacity },
          uSoftness: { value: softness },
          uWind: { value: new THREE.Vector2(0.6, 0.2) },
        },
      ]),
      vertexShader: /* glsl */ `
        #include <common>
        #include <fog_pars_vertex>
        uniform float uTime;
        uniform vec3 uExtent;
        uniform vec3 uCamera;
        uniform float uPixelRatio;
        uniform vec2 uWind;
        attribute vec4 aParams;
        varying float vAlpha;
        void main() {
          float sz = aParams.x;
          float speed = aParams.y;
          float phase = aParams.z;
          float swayAmt = aParams.w;
          vec3 p = position;
          p.y -= uTime * speed;
          p.x += uTime * uWind.x * (0.5 + speed * 0.3) + sin(uTime * 0.6 * swayAmt + phase) * swayAmt;
          p.z += uTime * uWind.y + cos(uTime * 0.5 * swayAmt + phase * 1.7) * swayAmt * 0.7;
          // Wrap into a box centred on the camera.
          vec3 origin = uCamera - uExtent * vec3(0.5, 0.35, 0.5);
          p = mod(p - origin, uExtent) + origin;

          vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          float depth = -mvPosition.z;
          gl_PointSize = min(sz * uPixelRatio * (260.0 / max(depth, 0.1)), 64.0 * uPixelRatio);

          // Fade flakes right at the lens and at the edge of the volume.
          float nearFade = smoothstep(0.4, 2.2, depth);
          float farFade = 1.0 - smoothstep(uExtent.z * 0.32, uExtent.z * 0.5, depth);
          vAlpha = nearFade * farFade;
          #include <fog_vertex>
        }
      `,
      fragmentShader: /* glsl */ `
        #include <common>
        #include <fog_pars_fragment>
        uniform float uOpacity;
        uniform float uSoftness;
        uniform float uLights;
        varying float vAlpha;
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float d = length(c) * 2.0;
          float a = 1.0 - smoothstep(mix(0.35, 0.0, uSoftness), 1.0, d);
          a *= vAlpha * uOpacity;
          if (a < 0.003) discard;
          // Flakes catch a hint of warm village light.
          vec3 col = mix(vec3(0.86, 0.9, 1.0), vec3(1.0, 0.93, 0.85), 0.25 * uLights);
          gl_FragColor = vec4(col * 1.15, a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }
      `,
    });
    m.uniforms.uTime = worldUniforms.uTime;
    m.uniforms.uLights = worldUniforms.uLights;
    return { geometry: g, material: m };
    // Layer props are static per instance; rebuild only when the budget changes.
  }, [count, seed]);

  useFrame(({ camera }) => {
    material.uniforms.uCamera.value.copy(camera.position);
    material.uniforms.uPixelRatio.value = gl.getPixelRatio();
  });

  return <points geometry={geometry} material={material} frustumCulled={false} />;
}

const MAIN_EXTENT: [number, number, number] = [70, 34, 70];
const NEAR_EXTENT: [number, number, number] = [14, 10, 14];
const FAR_EXTENT: [number, number, number] = [180, 60, 180];

export function Snowfall({ count }: { count: number }) {
  return (
    <>
      {/* Mid-ground: the bulk of the snowfall. */}
      <SnowLayer
        count={count}
        extent={MAIN_EXTENT}
        size={[0.05, 0.16]}
        fallSpeed={[0.6, 1.4]}
        opacity={0.85}
        seed={11}
        softness={0.3}
      />
      {/* Foreground: a few large, soft, out-of-focus flakes. */}
      <SnowLayer
        count={Math.round(count * 0.025)}
        extent={NEAR_EXTENT}
        size={[0.12, 0.3]}
        fallSpeed={[0.35, 0.8]}
        opacity={0.45}
        seed={23}
        softness={1}
      />
      {/* Distance: fine flakes giving the air volume. */}
      <SnowLayer
        count={Math.round(count * 0.5)}
        extent={FAR_EXTENT}
        size={[0.18, 0.4]}
        fallSpeed={[0.8, 1.6]}
        opacity={0.5}
        seed={37}
        softness={0.6}
      />
    </>
  );
}
