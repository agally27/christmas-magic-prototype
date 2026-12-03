"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { COTTAGES, heightAt, LAKE, STALLS, TREE } from "../layout";
import { worldUniforms } from "../materials/shared";
import { mulberry32 } from "../utils/random";

interface Launch {
  x: number;
  y: number;
  z: number;
  at: number;
  speed: number;
  phase: number;
  drift: number;
}

/** Seconds a lantern is in the air before it is relaunched. */
const LIFETIME = 80;

/**
 * Paper sky lanterns, released one by one from the plaza, the market and
 * the frozen lake, rising and drifting on the breeze. One instanced draw
 * for the paper, one for the halos; motion is cheap enough to run in JS.
 */
export function SkyLanterns({ count, start = 3, spread = 40 }: { count: number; start?: number; spread?: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null);

  const launches = useMemo(() => {
    const rng = mulberry32(1225);
    const out: Launch[] = [];
    for (let i = 0; i < count; i++) {
      const site = rng();
      let x: number, z: number;
      if (site < 0.5) {
        // Around the plaza, clear of the tree.
        const a = rng() * Math.PI * 2;
        const r = TREE.radius + 1.5 + rng() * 6;
        x = TREE.x + Math.sin(a) * r;
        z = TREE.z + Math.cos(a) * r;
      } else if (site < 0.78) {
        // From the ice, where the skaters are, clear of the opening shot.
        do {
          const a = rng() * Math.PI * 2;
          const r = Math.sqrt(rng()) * 0.85;
          x = LAKE.x + Math.sin(a) * LAKE.rx * r;
          z = LAKE.z + Math.cos(a) * LAKE.rz * r;
        } while (Math.hypot(x + 6, z + 43) < 11);
      } else if (site < 0.9) {
        const s = STALLS[Math.floor(rng() * STALLS.length)];
        x = s.x * 1.15 + (rng() - 0.5) * 3;
        z = s.z * 1.15 + (rng() - 0.5) * 3;
      } else {
        const c = COTTAGES[Math.floor(rng() * COTTAGES.length)];
        x = c.x * 0.85 + (rng() - 0.5) * 2;
        z = c.z * 0.85 + (rng() - 0.5) * 2;
      }
      // The first few go up over the lake in the opening, then a stream.
      const at = i < 8 ? start + i * 0.9 + rng() * 0.6 : start + 4 + Math.pow(rng(), 0.85) * spread;
      out.push({
        x,
        z,
        y: Math.max(heightAt(x, z), LAKE.iceY) + 1.2,
        at,
        speed: 1.1 + rng() * 0.9,
        phase: rng() * Math.PI * 2,
        drift: 0.6 + rng() * 0.8,
      });
    }
    return out;
  }, [count, start, spread]);

  const { geometry, material } = useMemo(() => {
    // A softly tapered paper lantern, open at the base where the flame burns.
    const profile = [
      new THREE.Vector2(0.2, 0),
      new THREE.Vector2(0.27, 0.18),
      new THREE.Vector2(0.31, 0.45),
      new THREE.Vector2(0.3, 0.68),
      new THREE.Vector2(0.24, 0.8),
      new THREE.Vector2(0.0, 0.82),
    ];
    const g = new THREE.LatheGeometry(profile, 10);
    const pos = g.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const bottom = new THREE.Color(3.4, 1.9, 0.75);
    const top = new THREE.Color(1.3, 0.48, 0.16);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const k = pos.getY(i) / 0.82;
      c.copy(bottom).lerp(top, Math.pow(k, 0.8));
      colors.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: true });
    return { geometry: g, material: m };
  }, []);

  const halo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    g.setAttribute("aStrength", new THREE.BufferAttribute(new Float32Array(count), 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: true,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uScale: { value: 1 } }]),
      vertexShader: /* glsl */ `
        #include <common>
        #include <fog_pars_vertex>
        uniform float uScale;
        attribute float aStrength;
        varying float vStrength;
        void main() {
          vStrength = aStrength;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          gl_PointSize = 3.2 * uScale / max(-mvPosition.z, 0.1);
          #include <fog_vertex>
        }
      `,
      fragmentShader: /* glsl */ `
        #include <common>
        #include <fog_pars_fragment>
        varying float vStrength;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          float a = exp(-d * d * 4.0) * 0.55 + exp(-d * d * 30.0) * 0.5;
          a *= 1.0 - smoothstep(0.85, 1.0, d);
          vec3 col = vec3(1.0, 0.62, 0.28) * a * vStrength;
          #ifdef USE_FOG
            float fogFactor = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
            col *= 1.0 - fogFactor * 0.8;
          #endif
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    return { geometry: g, material: m };
  }, [count]);

  const tmp = useMemo(
    () => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), p: new THREE.Vector3(), s: new THREE.Vector3(), e: new THREE.Euler() }),
    [],
  );

  useFrame(() => {
    const inst = mesh.current;
    if (!inst) return;
    const seq = worldUniforms.uSeq.value;
    const time = worldUniforms.uTime.value;
    const haloPos = halo.geometry.attributes.position as THREE.BufferAttribute;
    const haloStr = halo.geometry.attributes.aStrength as THREE.BufferAttribute;
    launches.forEach((l, i) => {
      let age = seq - l.at;
      if (age > LIFETIME) age %= LIFETIME;
      if (age < 0 || seq <= 0) {
        tmp.s.setScalar(0);
        tmp.m.compose(tmp.p.set(l.x, -50, l.z), tmp.q.identity(), tmp.s);
        inst.setMatrixAt(i, tmp.m);
        haloStr.setX(i, 0);
        return;
      }
      // Ease into the climb as the air inside warms.
      const rise = (l.speed * age * age) / (age + 2.5);
      const sway = Math.sin(age * 0.45 + l.phase) * l.drift;
      tmp.p.set(
        l.x + age * 0.32 * l.drift + sway,
        l.y + rise,
        l.z - age * 0.2 * l.drift + Math.cos(age * 0.38 + l.phase) * l.drift * 0.7,
      );
      const appear = Math.min(1, age / 1.2);
      const flicker = 0.88 + 0.08 * Math.sin(time * 9 + l.phase * 7) + 0.04 * Math.sin(time * 23 + l.phase * 3);
      tmp.e.set(Math.sin(age * 0.8 + l.phase) * 0.06, l.phase + age * 0.15, Math.cos(age * 0.7 + l.phase) * 0.06);
      tmp.q.setFromEuler(tmp.e);
      tmp.s.setScalar(appear * 1.15);
      tmp.m.compose(tmp.p, tmp.q, tmp.s);
      inst.setMatrixAt(i, tmp.m);
      haloPos.setXYZ(i, tmp.p.x, tmp.p.y + 0.35, tmp.p.z);
      haloStr.setX(i, appear * flicker);
    });
    inst.instanceMatrix.needsUpdate = true;
    haloPos.needsUpdate = true;
    haloStr.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh ref={mesh} args={[geometry, material, count]} frustumCulled={false} />
      <points
        geometry={halo.geometry}
        material={halo.material}
        frustumCulled={false}
        onBeforeRender={(renderer) => {
          halo.material.uniforms.uScale.value = renderer.getDrawingBufferSize(tmpSize).y * 0.9;
        }}
      />
    </group>
  );
}

const tmpSize = new THREE.Vector2();
