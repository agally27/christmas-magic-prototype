"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { createSnowMaterial, worldUniforms } from "../materials/shared";
import { InstancedTrees, type Placement } from "../props/PineForest";
import { applyWindSway } from "../materials/shared";
import { conifer } from "../utils/geometry";
import { mulberry32 } from "../utils/random";

/*
 * Building blocks shared by the newer worlds (Ice Palace, Firefly Forest,
 * Log Cabin, The Gift): fairy lights, drifting bokeh, snowy ground and
 * instanced firs.
 */

const tmpSize = new THREE.Vector2();
const pixelScale = (renderer: THREE.WebGLRenderer) => renderer.getDrawingBufferSize(tmpSize).y * 0.9;

/* ------------------------------------------------------------------------ */

export interface FairyLight {
  position: [number, number, number];
  color: THREE.ColorRepresentation;
  /** 0..1: when this bulb switches on within the lighting window. */
  order: number;
}

/**
 * Thousands of tiny bulbs in one draw call. They switch on in `order`
 * between `window[0]` and `window[1]` seconds of the sequence, so a whole
 * building can light up from the ground to the spires.
 */
export function FairyLights({
  lights,
  size = 0.12,
  intensity = 3,
  window: [from, to],
  base = 0.08,
  twinkle = 0.5,
  minPixels = 1.6,
}: {
  lights: FairyLight[];
  size?: number;
  intensity?: number;
  window: [number, number];
  /** Brightness before switching on (and before the sequence starts). */
  base?: number;
  twinkle?: number;
  /** Bulbs never shrink below this many pixels, so distant strings still sparkle. */
  minPixels?: number;
}) {
  const { geometry, material } = useMemo(() => {
    const rng = mulberry32(lights.length + 7);
    const n = lights.length;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const prm = new Float32Array(n * 2);
    const c = new THREE.Color();
    lights.forEach((l, i) => {
      pos.set(l.position, i * 3);
      c.set(l.color);
      col.set([c.r, c.g, c.b], i * 3);
      prm.set([l.order, rng()], i * 2);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
    g.setAttribute("aParams", new THREE.BufferAttribute(prm, 2));
    g.computeBoundingSphere();
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: true,
      uniforms: THREE.UniformsUtils.merge([
        THREE.UniformsLib.fog,
        {
          uScale: { value: 800 },
          uSize: { value: size },
          uIntensity: { value: intensity },
          uWindow: { value: new THREE.Vector2(from, to) },
          uBase: { value: base },
          uTwinkle: { value: twinkle },
          uMinPx: { value: minPixels },
        },
      ]),
      vertexShader: /* glsl */ `
        #include <common>
        #include <fog_pars_vertex>
        uniform float uTime, uSeq, uScale, uSize, uBase, uTwinkle, uMinPx;
        uniform vec2 uWindow;
        attribute vec3 aColor;
        attribute vec2 aParams;
        varying vec3 vColor;
        varying float vLit;
        void main() {
          vColor = aColor;
          float progress = uSeq <= 0.0 ? 0.0 : clamp((uSeq - uWindow.x) / max(uWindow.y - uWindow.x, 0.001), 0.0, 1.0);
          float on = smoothstep(aParams.x, aParams.x + 0.05, progress * 1.05);
          // A bright flash as each bulb comes on, settling to a twinkle.
          float flash = on * (1.0 - smoothstep(0.0, 0.08, progress * 1.05 - aParams.x)) * 1.5;
          float tw = 1.0 - uTwinkle * (0.5 + 0.5 * sin(uTime * (1.5 + aParams.y * 3.0) + aParams.y * 60.0));
          vLit = mix(uBase, 1.0, on) * tw + flash;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          gl_PointSize = clamp(uSize * uScale / max(-mvPosition.z, 0.05), uMinPx, 48.0);
          #include <fog_vertex>
        }
      `,
      fragmentShader: /* glsl */ `
        #include <common>
        #include <fog_pars_fragment>
        uniform float uIntensity;
        varying vec3 vColor;
        varying float vLit;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          float a = exp(-d * d * 7.0) * 0.55 + exp(-d * d * 60.0);
          if (a < 0.01) discard;
          vec3 col = mix(vColor, vec3(1.0, 0.97, 0.9), exp(-d * d * 60.0) * 0.6) * a * uIntensity * vLit;
          #ifdef USE_FOG
            float fogFactor = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
            col *= 1.0 - fogFactor * 0.9;
          #endif
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    m.uniforms.uTime = worldUniforms.uTime;
    m.uniforms.uSeq = worldUniforms.uSeq;
    return { geometry: g, material: m };
  }, [lights, size, intensity, from, to, base, twinkle, minPixels]);

  return (
    <points
      geometry={geometry}
      material={material}
      frustumCulled={false}
      onBeforeRender={(renderer) => (material.uniforms.uScale.value = pixelScale(renderer))}
    />
  );
}

/** Bulbs scattered over a cone (a tree or a spire), switching on bottom-up. */
export function coneLights(opts: {
  x: number;
  y: number;
  z: number;
  radius: number;
  height: number;
  count: number;
  colors: string[];
  seed: number;
  /** Order range this cone occupies within its lighting window. */
  order?: [number, number];
  inset?: number;
  /** Spiral strings instead of a random scatter. */
  spiral?: number;
}): FairyLight[] {
  const rng = mulberry32(opts.seed);
  const [o0, o1] = opts.order ?? [0, 1];
  const out: FairyLight[] = [];
  for (let i = 0; i < opts.count; i++) {
    let k: number;
    let a: number;
    if (opts.spiral) {
      k = i / opts.count;
      a = k * Math.PI * 2 * opts.spiral;
    } else {
      // Area-weighted: more bulbs low down where the cone is wide.
      k = 1 - Math.sqrt(rng());
      a = rng() * Math.PI * 2;
    }
    const r = opts.radius * (1 - k) * (opts.inset ?? 0.96);
    out.push({
      position: [opts.x + Math.cos(a) * r, opts.y + k * opts.height, opts.z + Math.sin(a) * r],
      color: opts.colors[Math.floor(rng() * opts.colors.length)],
      order: o0 + (o1 - o0) * Math.min(1, k + rng() * 0.08),
    });
  }
  return out;
}

/** Bulbs along a polyline, evenly spaced. */
export function stringLights(points: THREE.Vector3[], spacing: number, color: string | string[], order: [number, number], sag = 0): FairyLight[] {
  const out: FairyLight[] = [];
  const colors = Array.isArray(color) ? color : [color];
  let total = 0;
  for (let i = 1; i < points.length; i++) total += points[i].distanceTo(points[i - 1]);
  let run = 0;
  let idx = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const len = a.distanceTo(b);
    const n = Math.max(1, Math.round(len / spacing));
    for (let j = 0; j < n; j++) {
      const t = j / n;
      const p = a.clone().lerp(b, t);
      p.y -= Math.sin(t * Math.PI) * sag;
      out.push({ position: [p.x, p.y, p.z], color: colors[idx++ % colors.length], order: order[0] + (order[1] - order[0]) * ((run + t * len) / total) });
    }
    run += len;
  }
  return out;
}

/* ------------------------------------------------------------------------ */

/**
 * Soft drifting motes: fireflies, golden dust or out-of-focus bokeh. They
 * bob and rise slowly through a box, wrapping at the top.
 */
export function Motes({
  count,
  center,
  extent,
  colors,
  size: [s0, s1],
  rise = 0.15,
  wander = 0.6,
  intensity = 1.6,
  seed = 3,
  fadeIn,
}: {
  count: number;
  center: [number, number, number];
  extent: [number, number, number];
  colors: string[];
  size: [number, number];
  rise?: number;
  wander?: number;
  intensity?: number;
  seed?: number;
  /** Sequence seconds over which the motes appear; always visible when omitted. */
  fadeIn?: [number, number];
}) {
  const { geometry, material } = useMemo(() => {
    const rng = mulberry32(seed);
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const prm = new Float32Array(count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      pos.set([(rng() - 0.5) * extent[0], rng() * extent[1], (rng() - 0.5) * extent[2]], i * 3);
      c.set(colors[Math.floor(rng() * colors.length)]);
      col.set([c.r, c.g, c.b], i * 3);
      prm.set([s0 + Math.pow(rng(), 2.5) * (s1 - s0), rng() * 100, 0.5 + rng()], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
    g.setAttribute("aParams", new THREE.BufferAttribute(prm, 3));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Math.hypot(...extent));
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: true,
      uniforms: THREE.UniformsUtils.merge([
        THREE.UniformsLib.fog,
        {
          uScale: { value: 800 },
          uHeight: { value: extent[1] },
          uRise: { value: rise },
          uWander: { value: wander },
          uIntensity: { value: intensity },
          uFade: { value: new THREE.Vector2(fadeIn?.[0] ?? -1, fadeIn?.[1] ?? 0) },
        },
      ]),
      vertexShader: /* glsl */ `
        #include <common>
        #include <fog_pars_vertex>
        uniform float uTime, uSeq, uScale, uHeight, uRise, uWander;
        uniform vec2 uFade;
        attribute vec3 aColor;
        attribute vec3 aParams;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          float t = uTime * aParams.z;
          vec3 p = position;
          p.y = mod(p.y + uTime * uRise * aParams.z, uHeight);
          p.x += sin(t * 0.37 + aParams.y) * uWander;
          p.z += cos(t * 0.29 + aParams.y * 1.7) * uWander;
          p.y += sin(t * 0.53 + aParams.y * 2.3) * uWander * 0.5;
          float edge = smoothstep(0.0, uHeight * 0.12, p.y) * (1.0 - smoothstep(uHeight * 0.85, uHeight, p.y));
          float pulse = 0.55 + 0.45 * sin(uTime * (0.8 + aParams.z) + aParams.y * 9.0);
          float fade = uFade.x < 0.0 ? 1.0 : smoothstep(uFade.x, uFade.y, uSeq);
          vAlpha = edge * pulse * fade;
          vColor = aColor;
          vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          gl_PointSize = clamp(aParams.x * uScale / max(-mvPosition.z, 0.05), 1.0, 160.0);
          #include <fog_vertex>
        }
      `,
      fragmentShader: /* glsl */ `
        #include <common>
        #include <fog_pars_fragment>
        uniform float uIntensity;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          float a = exp(-d * d * 4.0) * 0.6 + exp(-d * d * 30.0) * 0.5;
          a *= 1.0 - smoothstep(0.9, 1.0, d);
          if (a * vAlpha < 0.004) discard;
          vec3 col = vColor * a * vAlpha * uIntensity;
          #ifdef USE_FOG
            float fogFactor = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
            col *= 1.0 - fogFactor * 0.8;
          #endif
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    m.uniforms.uTime = worldUniforms.uTime;
    m.uniforms.uSeq = worldUniforms.uSeq;
    return { geometry: g, material: m };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, seed]);

  return (
    <points
      geometry={geometry}
      material={material}
      position={center}
      frustumCulled={false}
      onBeforeRender={(renderer) => (material.uniforms.uScale.value = pixelScale(renderer))}
    />
  );
}

/* ------------------------------------------------------------------------ */

/** A sheet of snow, displaced by `height` and tinted by `tint` (paths, footprints). */
export function SnowGround({
  size,
  segments,
  height,
  tint,
  sparkle = 0.8,
  center = [0, 0],
}: {
  size: number;
  segments: number;
  height: (x: number, z: number) => number;
  tint?: (x: number, z: number) => [number, number, number] | null;
  sparkle?: number;
  center?: [number, number];
}) {
  const { geometry, material } = useMemo(() => {
    const g = new THREE.PlaneGeometry(size, size, segments, segments);
    g.rotateX(-Math.PI / 2);
    g.translate(center[0], 0, center[1]);
    const pos = g.attributes.position;
    const col = new Float32Array(pos.count * 3);
    const base = new THREE.Color("#e8edf8");
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, height(x, z));
      const t = tint?.(x, z);
      col.set(t ?? [base.r, base.g, base.b], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    return { geometry: g, material: createSnowMaterial({ sparkle }) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size, segments]);
  return <mesh geometry={geometry} material={material} receiveShadow />;
}

/* ------------------------------------------------------------------------ */

const FIR_VARIANTS = [
  { height: 9, radius: 2.6, tiers: 7, snow: 0.75, seed: 1 },
  { height: 11, radius: 2.4, tiers: 8, snow: 0.6, seed: 2 },
  { height: 7.5, radius: 2.9, tiers: 6, snow: 0.85, seed: 3 },
];

/** Snow-laden firs at the given spots; the first `nearShadows` cast shadows. */
export function Firs({
  spots,
  green = "#0c2818",
  snow = 1,
  nearShadows = 40,
}: {
  spots: Placement[];
  green?: string;
  snow?: number;
  nearShadows?: number;
}) {
  const geometries = useMemo(
    () => FIR_VARIANTS.map((v) => conifer({ ...v, snow: Math.min(1, v.snow * snow), green, rng: mulberry32(v.seed * 131) })),
    [green, snow],
  );
  const material = useMemo(
    () => applyWindSway(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, envMapIntensity: 0.5 }), 0.1, 10),
    [],
  );
  const groups = useMemo(() => {
    const near: Placement[][] = FIR_VARIANTS.map(() => []);
    const far: Placement[][] = FIR_VARIANTS.map(() => []);
    spots.forEach((s, i) => (i < nearShadows ? near : far)[i % FIR_VARIANTS.length].push(s));
    return { near, far };
  }, [spots, nearShadows]);
  return (
    <group>
      {FIR_VARIANTS.map((_, i) => (
        <InstancedTrees key={`n${i}`} geometry={geometries[i]} material={material} items={groups.near[i]} shadows />
      ))}
      {FIR_VARIANTS.map((_, i) => (
        <InstancedTrees key={`f${i}`} geometry={geometries[i]} material={material} items={groups.far[i]} />
      ))}
    </group>
  );
}

/** Scatter fir spots in a ring, skipping anywhere `keepClear` returns true. Near ones first. */
export function scatterFirs(opts: {
  count: number;
  seed: number;
  center: [number, number];
  radius: [number, number];
  ground: (x: number, z: number) => number;
  keepClear: (x: number, z: number) => boolean;
  scale?: [number, number];
}): Placement[] {
  const rng = mulberry32(opts.seed);
  const out: (Placement & { d: number })[] = [];
  let tries = 0;
  const [s0, s1] = opts.scale ?? [0.8, 1.5];
  while (out.length < opts.count && tries++ < opts.count * 40) {
    const a = rng() * Math.PI * 2;
    const r = opts.radius[0] + Math.pow(rng(), 0.7) * (opts.radius[1] - opts.radius[0]);
    const x = opts.center[0] + Math.sin(a) * r;
    const z = opts.center[1] + Math.cos(a) * r;
    if (opts.keepClear(x, z)) continue;
    const scale = (s0 + rng() * (s1 - s0)) * (1 + (r / opts.radius[1]) * 0.4);
    out.push({ x, y: opts.ground(x, z) - 0.15, z, scale, rot: rng() * Math.PI * 2, d: r });
  }
  return out.sort((a, b) => a.d - b.d);
}

/** Bright, unlit material for windows, lamps and doorways (bloom picks it up). */
export function glowMaterial(strength = 2.5) {
  return new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(strength, strength, strength), fog: true });
}

/** Simple rolling snow height for open worlds. */
export function rolling(seed = 1) {
  return (x: number, z: number) =>
    Math.sin(x * 0.05 + seed) * Math.cos(z * 0.043 + seed * 2) * 0.9 + Math.sin(x * 0.13 + z * 0.11 + seed) * 0.25;
}
