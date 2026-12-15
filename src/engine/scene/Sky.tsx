"use client";

import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { worldUniforms } from "../materials/shared";
import { PALETTE } from "../palette";

export const MOON_DIR = new THREE.Vector3(-0.1, 0.24, -1).normalize();
export const AFTERGLOW_DIR = new THREE.Vector3(0.35, 0, 1).normalize();

/**
 * Twilight dome: a deep blue zenith, a violet band and a warm afterglow low
 * in the south, with twinkling stars, a detailed moon and thin moonlit
 * clouds. The horizon colour matches the scene fog so the world melts into
 * the sky.
 */
export interface SkyLook {
  zenith?: string;
  mid?: string;
  horizon?: string;
  glow?: string;
  glowDir?: THREE.Vector3;
  moonDir?: THREE.Vector3;
  /** 0 hides the moon. */
  moon?: number;
  stars?: number;
  clouds?: number;
}

export function Sky({ aurora = 0, look = {}, auroraAt }: { aurora?: number; look?: SkyLook; auroraAt?: (seq: number) => number }) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          uTime: worldUniforms.uTime,
          uZenith: { value: new THREE.Color(look.zenith ?? PALETTE.skyZenith) },
          uMid: { value: new THREE.Color(look.mid ?? PALETTE.skyMid) },
          uHorizon: { value: new THREE.Color(look.horizon ?? PALETTE.fog) },
          uGlow: { value: new THREE.Color(look.glow ?? PALETTE.afterglow) },
          uMoonDir: { value: look.moonDir ?? MOON_DIR },
          uGlowDir: { value: look.glowDir ?? AFTERGLOW_DIR },
          uAurora: { value: aurora },
          uMoonOn: { value: look.moon ?? 1 },
          uStars: { value: look.stars ?? 1 },
          uClouds: { value: look.clouds ?? 1 },
        },
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            gl_Position = p.xyww;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform vec3 uZenith, uMid, uHorizon, uGlow, uMoonDir, uGlowDir;
          uniform float uAurora;
          uniform float uMoonOn, uStars, uClouds;
          varying vec3 vDir;

          float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
          float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float noise(vec2 p) {
            vec2 i = floor(p); vec2 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), f.x), f.y);
          }
          float fbm(vec2 p) {
            float s = 0.0, a = 0.5;
            for (int i = 0; i < 5; i++) { s += a * noise(p); p *= 2.03; a *= 0.5; }
            return s;
          }

          float stars(vec3 d, float scale, float threshold, float size) {
            vec3 sp = d * scale;
            vec3 cell = floor(sp);
            float h = hash(cell);
            vec3 jitter = vec3(hash(cell + 1.3), hash(cell + 2.7), hash(cell + 4.1)) - 0.5;
            vec3 f = fract(sp) - 0.5 - jitter * 0.5;
            float s = smoothstep(size, 0.0, length(f)) * step(threshold, h);
            float tw = 0.65 + 0.35 * sin(uTime * (1.0 + h * 3.0) + h * 80.0);
            return s * tw * (0.4 + 0.6 * fract(h * 13.1));
          }

          void main() {
            vec3 d = normalize(vDir);
            float h = d.y;

            vec3 col = mix(uHorizon, uMid, smoothstep(-0.02, 0.22, h));
            col = mix(col, uZenith, smoothstep(0.18, 0.8, h));

            // Warm afterglow low over the southern hills.
            vec3 horiz = normalize(vec3(d.x, 0.0001, d.z));
            float g = max(dot(horiz, uGlowDir), 0.0);
            col += uGlow * pow(g, 2.5) * exp(-max(h, 0.0) * 6.0) * 0.9;

            // Moon.
            float md = dot(d, uMoonDir);
            vec3 right = normalize(cross(uMoonDir, vec3(0.0, 1.0, 0.0)));
            vec3 up = cross(right, uMoonDir);
            vec2 mp = vec2(dot(d, right), dot(d, up)) / 0.024;
            float disc = smoothstep(1.0, 0.94, length(mp)) * step(0.0, md);
            float maria = fbm(mp * 1.7 + 3.0);
            vec3 moonCol = vec3(1.0, 0.97, 0.9) * (0.75 + 0.35 * smoothstep(0.35, 0.65, maria));
            moonCol *= 0.85 + 0.15 * sqrt(max(0.0, 1.0 - dot(mp, mp)));
            disc *= uMoonOn;
            float halo = (pow(max(md, 0.0), 900.0) * 0.55 + pow(max(md, 0.0), 60.0) * 0.12) * uMoonOn;
            col += vec3(0.75, 0.82, 1.0) * halo;

            // Thin clouds, moonlit near the moon and warm near the afterglow.
            vec2 cuv = d.xz / (h + 0.18) * 1.6;
            float c = fbm(cuv + vec2(uTime * 0.004, 0.0));
            c = smoothstep(0.52, 0.85, c) * smoothstep(0.02, 0.12, h) * (1.0 - smoothstep(0.35, 0.7, h)) * uClouds;
            vec3 cloudCol = mix(uMid * 1.25, vec3(0.62, 0.66, 0.85), pow(max(md, 0.0), 8.0));
            cloudCol = mix(cloudCol, uGlow * 0.9 + uMid, pow(g, 3.0) * 0.6);

            // Stars, fading toward the horizon and behind clouds.
            float starMask = smoothstep(0.04, 0.35, h) * (1.0 - c);
            float s = stars(d, 140.0, 0.9, 0.12) + stars(d, 60.0, 0.975, 0.09) * 1.8;
            col += vec3(0.85, 0.9, 1.0) * s * starMask * 1.4 * uStars;

            // Aurora: slow folded curtains in the northern sky, green at the
            // hem fading to violet at the top.
            if (uAurora > 0.0) {
              float az = atan(d.x, -d.z);
              float fold = az * 2.2 + 0.6 * sin(az * 3.0 + uTime * 0.05) + fbm(vec2(az * 2.0, uTime * 0.02)) * 1.6;
              float rays = pow(fbm(vec2(fold * 6.0, uTime * 0.08)), 2.0) * 2.2;
              float hem = 0.12 + 0.08 * sin(fold * 1.3 + uTime * 0.07);
              float band = smoothstep(hem - 0.03, hem + 0.02, h) * (1.0 - smoothstep(hem + 0.06, hem + 0.42, h));
              float north = smoothstep(-0.25, 0.55, -d.z) * (0.55 + 0.45 * sin(az * 1.7 + 1.0));
              float k = clamp((h - hem) / 0.4, 0.0, 1.0);
              vec3 aur = mix(vec3(0.12, 0.95, 0.55), vec3(0.45, 0.25, 0.85), k);
              col += aur * band * rays * north * uAurora * 0.55 * (1.0 - c * 0.7);
            }

            col = mix(col, cloudCol, c * 0.75);
            col = mix(col, moonCol * 3.2, disc * (1.0 - c * 0.6));

            // Below the horizon, the fog colour takes over.
            col = mix(uHorizon, col, smoothstep(-0.06, 0.01, h));

            gl_FragColor = vec4(col, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }
        `,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  material.uniforms.uAurora.value = aurora;
  // Northern lights that come and go with the sequence.
  useFrame(() => {
    if (auroraAt) material.uniforms.uAurora.value = auroraAt(worldUniforms.uSeq.value);
  });

  return (
    <mesh material={material} frustumCulled={false} renderOrder={-10}>
      <sphereGeometry args={[900, 48, 24]} />
    </mesh>
  );
}
