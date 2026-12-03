import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { heightAt, type CottageSpec } from "../layout";
import type { GlowSpec } from "../scene/Glow";
import { GeometryBucket, m4, paint, setFloatAttribute } from "../utils/geometry";
import { mulberry32, range, type Rng } from "../utils/random";

export interface CottageOutputs {
  glows: GlowSpec[];
  pools: { x: number; y: number; z: number; radius: number; color: string; strength?: number }[];
  chimneys: THREE.Vector3[];
}

const CURTAINS = ["#b8323a", "#e9dcc0", "#2f5d46", "#c58a3a", "#7b2f4a", "#d9b48a"];

/**
 * Builds one storybook cottage into the shared bucket: stone plinth, gabled
 * walls with timber framing, a snow-laden roof with icicles, a chimney,
 * framed windows with curtains, a wreathed door and a porch lantern.
 * Local frame: door faces +z, gable faces front.
 */
export function buildCottage(bucket: GeometryBucket, spec: CottageSpec, out: CottageOutputs) {
  const rng = mulberry32(spec.seed);
  const { width: w, depth: d, wallHeight: h, gableHeight: gh } = spec;

  // Sit on the lowest corner so nothing floats on sloping ground.
  const corners = [
    [-w / 2, -d / 2],
    [w / 2, -d / 2],
    [-w / 2, d / 2],
    [w / 2, d / 2],
  ].map(([lx, lz]) => {
    const x = spec.x + lx * Math.cos(spec.rotation) + lz * Math.sin(spec.rotation);
    const z = spec.z - lx * Math.sin(spec.rotation) + lz * Math.cos(spec.rotation);
    return heightAt(x, z);
  });
  const baseY = Math.min(...corners) - 0.05;
  const world = m4(spec.x, baseY, spec.z, 0, spec.rotation, 0);
  const add = (key: string, g: THREE.BufferGeometry, local?: THREE.Matrix4) =>
    bucket.add(key, g, local ? world.clone().multiply(local) : world);
  const toWorld = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(world);

  const lightTimber = ["#efe3cf", "#e7d3b8", "#d9c7a6", "#e9dccb", "#c9b79c"].includes(spec.wall);
  const beam = lightTimber ? "#4a3224" : spec.trim;

  // Stone plinth, reaching below ground to hide slopes.
  const plinth = new THREE.BoxGeometry(w + 0.16, 1.2, d + 0.16);
  plinth.translate(0, -0.1, 0);
  add("painted", paint(plinth, "#6d6a70", 0.1, rng));

  // Walls: a pentagon profile extruded front to back.
  const profile = new THREE.Shape();
  profile.moveTo(-w / 2, 0.5);
  profile.lineTo(w / 2, 0.5);
  profile.lineTo(w / 2, h);
  profile.lineTo(0, h + gh);
  profile.lineTo(-w / 2, h);
  profile.closePath();
  const walls = new THREE.ExtrudeGeometry(profile, { depth: d, bevelEnabled: false });
  walls.translate(0, 0, -d / 2);
  add("painted", paint(walls, spec.wall, 0.08, rng));

  // Timber framing: corner posts, storey beams, and braces on the gable.
  const timber = (g: THREE.BufferGeometry, local: THREE.Matrix4) => add("painted", paint(g, beam), local);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      timber(new THREE.BoxGeometry(0.2, h - 0.4, 0.2), m4(sx * (w / 2 + 0.01), 0.5 + (h - 0.5) / 2, sz * (d / 2 + 0.01)));
    }
  }
  const beamYs = spec.storeys === 2 ? [h * 0.56, h] : [h];
  for (const y of beamYs) {
    timber(new THREE.BoxGeometry(w + 0.1, 0.16, 0.1), m4(0, y, d / 2 + 0.05));
    timber(new THREE.BoxGeometry(w + 0.1, 0.16, 0.1), m4(0, y, -d / 2 - 0.05));
    timber(new THREE.BoxGeometry(0.1, 0.16, d + 0.1), m4(w / 2 + 0.05, y, 0));
    timber(new THREE.BoxGeometry(0.1, 0.16, d + 0.1), m4(-w / 2 - 0.05, y, 0));
  }
  if (lightTimber) {
    const pitch = Math.atan2(gh, w / 2);
    const len = Math.hypot(w / 2, gh);
    for (const side of [-1, 1]) {
      // Gable braces following the roofline, then a king post.
      timber(
        new THREE.BoxGeometry(len * 0.62, 0.12, 0.08),
        m4(side * w * 0.2, h + gh * 0.36, d / 2 + 0.05, 0, 0, -side * pitch),
      );
    }
    timber(new THREE.BoxGeometry(0.12, gh * 0.75, 0.08), m4(0, h + gh * 0.37, d / 2 + 0.05));
  }

  // Roof slabs, snow blankets with a soft overhang, ridge snow and icicles.
  const pitch = Math.atan2(gh, w / 2);
  const overhang = 0.55;
  const front = 0.5;
  const slabLen = Math.hypot(w / 2, gh) + overhang;
  const roofDepth = d + front * 2;
  const roofT = 0.2;
  const snowT = 0.34 + rng() * 0.12;
  for (const side of [-1, 1]) {
    const slab = new THREE.BoxGeometry(slabLen + 0.1, roofT, roofDepth);
    slab.translate(side * ((slabLen + 0.1) / 2 - 0.1), roofT / 2, 0);
    const local = m4(0, h + gh + 0.02, 0, 0, 0, -side * pitch);
    add("painted", paint(slab, spec.roof, 0.12, rng), local);

    const snow = new RoundedBoxGeometry(slabLen + 0.2, snowT, roofDepth + 0.14, 2, snowT * 0.45);
    snow.translate(side * ((slabLen + 0.2) / 2 - 0.12), roofT + snowT / 2 - 0.06, 0);
    add("snow", paint(snow, "#ffffff"), local);

    // Icicles hanging from the eave.
    const eaveX = side * (Math.cos(pitch) * slabLen);
    const eaveY = h + gh - Math.sin(pitch) * slabLen + 0.05;
    for (let z = -roofDepth / 2 + 0.2; z < roofDepth / 2 - 0.1; z += 0.22 + rng() * 0.15) {
      if (rng() < 0.3) continue;
      const len = 0.15 + Math.pow(rng(), 2) * 0.7;
      const ice = new THREE.ConeGeometry(0.035 + rng() * 0.03, len, 5);
      ice.rotateX(Math.PI);
      ice.translate(eaveX, eaveY - len / 2, z);
      add("ice", paint(ice, "#d8ecff"));
    }
  }
  const ridge = new THREE.CapsuleGeometry(0.22, roofDepth - 0.2, 4, 10);
  ridge.rotateX(Math.PI / 2);
  ridge.scale(1, 0.75, 1);
  ridge.translate(0, h + gh + roofT + 0.12, 0);
  add("snow", paint(ridge, "#ffffff"));

  // Chimney.
  const chX = (rng() > 0.5 ? 1 : -1) * w * 0.24;
  const chZ = -d * 0.18;
  const roofYAt = (x: number) => h + gh - Math.abs(x) * Math.tan(pitch);
  const chBase = roofYAt(chX) - 0.6;
  const chTop = h + gh + 0.9;
  const chimney = new THREE.BoxGeometry(0.62, chTop - chBase, 0.62);
  chimney.translate(chX, (chTop + chBase) / 2, chZ);
  add("painted", paint(chimney, "#6b4d42", 0.1, rng));
  const crown = new THREE.BoxGeometry(0.76, 0.14, 0.76);
  crown.translate(chX, chTop, chZ);
  add("painted", paint(crown, "#4b3a35"));
  const chSnow = new RoundedBoxGeometry(0.8, 0.2, 0.8, 2, 0.08);
  chSnow.translate(chX, chTop + 0.13, chZ);
  add("snow", paint(chSnow, "#ffffff"));
  out.chimneys.push(toWorld(chX, chTop + 0.3, chZ));

  // Door.
  const doorW = 1.0;
  const doorH = 1.85;
  const doorX = spec.storeys === 2 ? 0 : -w * 0.18;
  const faceFront = m4(0, 0, d / 2);
  const onFront = (x: number, y: number, z: number) => m4(x, y, z).premultiply(faceFront);
  add("painted", paint(new THREE.BoxGeometry(doorW, doorH, 0.08), spec.door), onFront(doorX, 0.5 + doorH / 2, 0.04));
  add("painted", paint(new THREE.BoxGeometry(doorW + 0.24, 0.14, 0.14), spec.trim), onFront(doorX, 0.5 + doorH + 0.07, 0.07));
  for (const s of [-1, 1]) {
    add("painted", paint(new THREE.BoxGeometry(0.12, doorH, 0.12), spec.trim), onFront(doorX + s * (doorW / 2 + 0.06), 0.5 + doorH / 2, 0.06));
  }
  const step = new THREE.BoxGeometry(doorW + 0.6, 0.22, 0.6);
  add("painted", paint(step, "#7a767c"), onFront(doorX, 0.4, 0.3));
  const stepSnow = new RoundedBoxGeometry(doorW + 0.5, 0.1, 0.4, 2, 0.04);
  add("snow", paint(stepSnow, "#ffffff"), onFront(doorX, 0.53, 0.38));
  // Wreath with a red bow.
  const wreath = new THREE.TorusGeometry(0.24, 0.08, 8, 18);
  add("painted", paint(wreath, "#1f4a2c"), onFront(doorX, 0.5 + doorH * 0.68, 0.14));
  const bow = new THREE.SphereGeometry(0.07, 8, 6);
  add("painted", paint(bow, "#b3121f"), onFront(doorX, 0.5 + doorH * 0.68 - 0.22, 0.2));
  // Porch lantern.
  const lampX = doorX + doorW / 2 + 0.45;
  const lampY = 0.5 + doorH * 0.85;
  const bracket = new THREE.BoxGeometry(0.06, 0.06, 0.28);
  add("painted", paint(bracket, "#1d1b1f"), onFront(lampX, lampY + 0.2, 0.14));
  const lampBox = new THREE.CylinderGeometry(0.11, 0.08, 0.32, 6);
  add("painted", paint(lampBox, "#1d1b1f"), onFront(lampX, lampY, 0.3));
  const lampGlass = setFloatAttribute(paint(new THREE.CylinderGeometry(0.09, 0.07, 0.24, 6), "#ffd9a0"), "aPhase", 0.5 + rng() * 0.5);
  add("glass", lampGlass, onFront(lampX, lampY, 0.3));
  const lampWorld = toWorld(lampX, lampY, d / 2 + 0.3);
  out.glows.push({ position: [lampWorld.x, lampWorld.y, lampWorld.z], color: "#ffb257", size: 1.6, flicker: 0.6 });
  const pool = toWorld(doorX, 0, d / 2 + 1.6);
  out.pools.push({ x: pool.x, y: heightAt(pool.x, pool.z), z: pool.z, radius: 3.2, color: "#ff9a48", strength: 0.32 });

  // Windows on every face.
  const curtain = CURTAINS[Math.floor(rng() * CURTAINS.length)];
  const shutters = rng() > 0.45;
  const faces: { m: THREE.Matrix4; span: number; isFront: boolean }[] = [
    { m: m4(0, 0, d / 2), span: w, isFront: true },
    { m: m4(w / 2, 0, 0, 0, Math.PI / 2), span: d, isFront: false },
    { m: m4(-w / 2, 0, 0, 0, -Math.PI / 2), span: d, isFront: false },
    { m: m4(0, 0, -d / 2, 0, Math.PI), span: w, isFront: false },
  ];
  const storeyYs = spec.storeys === 2 ? [1.75, h * 0.56 + 1.1] : [1.75];
  for (const face of faces) {
    const xs: number[] = face.isFront
      ? spec.storeys === 2
        ? [-w * 0.3, w * 0.3]
        : [w * 0.2]
      : face.span > 4.6
        ? [-face.span * 0.22, face.span * 0.22]
        : [0];
    storeyYs.forEach((y, si) => {
      const rowXs = face.isFront && si === 1 ? [-w * 0.3, 0, w * 0.3] : xs;
      for (const x of rowXs) {
        addWindow(add, face.m, x, y, 0.8, 1.0, spec, rng, curtain, shutters);
        if (face.isFront && si === 0) {
          const p = toWorld(x, 0, d / 2 + 1.4);
          out.pools.push({ x: p.x, y: heightAt(p.x, p.z), z: p.z, radius: 2.0, color: "#ffa552", strength: 0.18 });
        }
      }
    });
    // Little round attic window in the front gable.
    if (face.isFront) addWindow(add, face.m, 0, h + gh * 0.36, 0.55, 0.55, spec, rng, curtain, false);
  }

  // Snow drifts banked against the walls.
  for (let i = 0; i < 6; i++) {
    const a = rng() * Math.PI * 2;
    const drift = new THREE.SphereGeometry(1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    const sx = range(rng, 0.6, 1.4);
    drift.scale(sx, range(rng, 0.25, 0.45), range(rng, 0.4, 0.7));
    const px = Math.cos(a) * (w / 2 + 0.1);
    const pz = Math.sin(a) * (d / 2 + 0.1);
    if (pz > d / 2 - 0.2 && Math.abs(px - doorX) < 1.2) continue;
    drift.rotateY(-a);
    drift.translate(px, 0.35, pz);
    add("snow", paint(drift, "#ffffff"));
  }
}

function addWindow(
  add: (key: string, g: THREE.BufferGeometry, local?: THREE.Matrix4) => void,
  face: THREE.Matrix4,
  x: number,
  y: number,
  ww: number,
  wh: number,
  spec: CottageSpec,
  rng: Rng,
  curtain: string,
  shutters: boolean,
) {
  const at = (px: number, py: number, pz: number) => m4(px, py, pz).premultiply(face);
  const lit = rng() > 0.14;
  const glass = setFloatAttribute(paint(new THREE.PlaneGeometry(ww, wh), curtain), "aPhase", (lit ? 1 : -1) * (0.05 + rng() * 0.95));
  add("glass", glass, at(x, y, 0.025));
  const t = 0.09;
  const trim = spec.trim;
  add("painted", paint(new THREE.BoxGeometry(ww + t * 2, t, 0.1), trim), at(x, y + wh / 2 + t / 2, 0.05));
  add("painted", paint(new THREE.BoxGeometry(ww + t * 2, t, 0.1), trim), at(x, y - wh / 2 - t / 2, 0.05));
  add("painted", paint(new THREE.BoxGeometry(t, wh, 0.1), trim), at(x - ww / 2 - t / 2, y, 0.05));
  add("painted", paint(new THREE.BoxGeometry(t, wh, 0.1), trim), at(x + ww / 2 + t / 2, y, 0.05));
  // Mullions.
  add("painted", paint(new THREE.BoxGeometry(0.05, wh, 0.06), trim), at(x, y, 0.04));
  add("painted", paint(new THREE.BoxGeometry(ww, 0.05, 0.06), trim), at(x, y + wh * 0.08, 0.04));
  // Sill with snow.
  add("painted", paint(new THREE.BoxGeometry(ww + 0.3, 0.08, 0.22), trim), at(x, y - wh / 2 - 0.12, 0.11));
  add("snow", paint(new RoundedBoxGeometry(ww + 0.26, 0.09, 0.2, 2, 0.04), "#ffffff"), at(x, y - wh / 2 - 0.04, 0.12));
  if (shutters) {
    for (const s of [-1, 1]) {
      add("painted", paint(new THREE.BoxGeometry(ww * 0.42, wh + 0.1, 0.05), spec.door), at(x + s * (ww / 2 + t + ww * 0.23), y, 0.05));
    }
  }
}
