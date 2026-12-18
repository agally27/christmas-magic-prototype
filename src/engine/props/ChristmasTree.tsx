"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { TREE } from "../layout";
import { applyWindSway, bindWorldUniforms, createBulbMaterial, createSnowMaterial, worldUniforms } from "../materials/shared";
import { GlowField, type GlowSpec } from "../scene/Glow";
import { branchTier, GeometryBucket, m4, paint } from "../utils/geometry";
import { mulberry32, pick } from "../utils/random";

interface Tier {
  y: number;
  radius: number;
  height: number;
  droop: number;
}

/** Builds the fir and remembers each tier so decorations can sit on it. */
function buildFoliage() {
  const rng = mulberry32(2024);
  const { height, radius } = TREE;
  const tierCount = 11;
  const trunkH = height * 0.12;
  const foliageH = height - trunkH;
  const green = new THREE.Color("#145a2c");
  const greenDark = new THREE.Color("#030d06");
  const tiers: Tier[] = [];
  const parts: THREE.BufferGeometry[] = [];

  const trunk = new THREE.CylinderGeometry(0.32, 0.55, trunkH * 2.2, 10);
  trunk.translate(0, trunkH * 1.1, 0);
  parts.push(paint(trunk, "#3b2a1f"));

  const tierH = (foliageH / tierCount) * 2.1;
  for (let t = 0; t < tierCount; t++) {
    const k = t / (tierCount - 1);
    const r = radius * (1 - k * 0.86) * (0.96 + rng() * 0.08);
    const y = trunkH + (foliageH - tierH * 0.7) * k;
    const droop = r * 0.3;
    const g = branchTier({
      radius: r,
      height: tierH,
      branches: 15 - Math.round(k * 6),
      droop,
      rng,
      snow: 0.12,
      green,
      greenDark,
      rings: 5,
    });
    g.rotateY(rng() * Math.PI * 2);
    g.translate(0, y, 0);
    parts.push(g);
    tiers.push({ y, radius: r, height: tierH, droop });
  }
  const prepared = parts.map((p) => {
    const g = p.index ? p.toNonIndexed() : p;
    for (const n of Object.keys(g.attributes)) if (!["position", "normal", "color"].includes(n)) g.deleteAttribute(n);
    return g;
  });
  const foliage = mergeGeometries(prepared, false);
  const top = tiers[tiers.length - 1];
  return { foliage, tiers, topY: top.y + top.height };
}

/** Height of the star's centre above the ground (the same sums as buildFoliage). */
export function treeStarHeight() {
  const trunkH = TREE.height * 0.12;
  const foliageH = TREE.height - trunkH;
  const tierH = (foliageH / 11) * 2.1;
  return trunkH + (foliageH - tierH * 0.7) + tierH + 0.55;
}

/** Radius of the outer foliage surface at a given height. */
function surfaceRadius(tiers: Tier[], y: number) {
  let r = 0;
  for (const t of tiers) {
    if (y < t.y - t.droop || y > t.y + t.height) continue;
    const local = Math.max(0, y - t.y);
    r = Math.max(r, t.radius * (1 - local / t.height));
  }
  return r;
}

function starGeometry() {
  const shape = new THREE.Shape();
  const points = 5;
  for (let i = 0; i <= points * 2; i++) {
    const a = (i / (points * 2)) * Math.PI * 2 + Math.PI / 2;
    const r = i % 2 === 0 ? 0.95 : 0.42;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.08,
    bevelSegments: 3,
  });
  g.center();
  return g;
}

const ORNAMENT_COLORS = ["#9e1622", "#b8862f", "#d9c28a", "#7d0f1a", "#c9a24a", "#e8e2d6", "#1d3a6b"];
const PRESENTS = [
  ["#8e1a24", "#e4c27a"],
  ["#1f4b35", "#d8d0c0"],
  ["#d9cdb8", "#8e1a24"],
  ["#1d3557", "#c9a24a"],
  ["#c9a24a", "#7a1620"],
  ["#5b1630", "#e8e2d6"],
] as const;

/** A little velvet bow facing +z: two loops, a knot and two tails. */
function bowGeometry() {
  const parts: THREE.BufferGeometry[] = [];
  for (const side of [-1, 1]) {
    const loop = new THREE.TorusGeometry(0.1, 0.032, 6, 14);
    loop.scale(1, 0.62, 0.55);
    loop.rotateZ(side * 0.3);
    loop.translate(side * 0.11, 0.02, 0);
    parts.push(loop);
    const tail = new THREE.BoxGeometry(0.055, 0.26, 0.02);
    tail.translate(0, -0.13, 0);
    tail.rotateZ(side * 0.32);
    tail.translate(side * 0.02, -0.02, 0.01);
    parts.push(tail);
  }
  parts.push(new THREE.SphereGeometry(0.048, 8, 6));
  return mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)).map((g) => {
    for (const n of Object.keys(g.attributes)) if (!["position", "normal"].includes(n)) g.deleteAttribute(n);
    return g;
  }), false);
}

/** A glass teardrop, about 1.4 tall, hanging from its top at the origin. */
function dropGeometry() {
  const profile = [
    [0, -1.4], [0.1, -1.15], [0.24, -0.82], [0.38, -0.5], [0.42, -0.3], [0.36, -0.12], [0.18, 0.0], [0.07, 0.05], [0, 0.06],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.LatheGeometry(profile, 14);
}

/** An icicle about 1 long, hanging from its top at the origin. */
function icicleGeometry() {
  const g = new THREE.ConeGeometry(0.11, 1, 7, 1);
  g.rotateX(Math.PI);
  g.translate(0, -0.5, 0);
  return g;
}

const DETAIL_ORNAMENTS = ["#c0c7d1", "#e6d2a8", "#b03a48", "#d8a7a0", "#8a1622", "#f1ece2", "#2a4f8a", "#c9a24a"];
const DROP_COLORS = ["#d9b25a", "#c0c7d1", "#9e1622", "#e8e2d6"];

export interface ChristmasTreeProps {
  /** Slow, soft twinkle with no quick sparkle and a steady star halo. */
  calm?: boolean;
  /** Extra decorations: silver garlands, velvet bows, small baubles, glass drops and icicles. */
  detailed?: boolean;
}

export function ChristmasTree({ calm = false, detailed = false }: ChristmasTreeProps = {}) {
  const ornaments = useRef<THREE.InstancedMesh>(null);
  const drops = useRef<THREE.InstancedMesh>(null);
  const icicles = useRef<THREE.InstancedMesh>(null);
  const bulbs = useRef<THREE.InstancedMesh>(null);
  const star = useRef<THREE.Group>(null);

  const built = useMemo(() => {
    const rng = mulberry32(77);
    const { foliage, tiers, topY } = buildFoliage();

    // Ornaments hang just beneath the tips of each tier.
    const ornamentData: { pos: THREE.Vector3; scale: number; color: THREE.Color }[] = [];
    tiers.forEach((tier, ti) => {
      if (ti === tiers.length - 1) return;
      const n = Math.round(6 + tier.radius * 3.2);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + rng() * 0.4;
        const r = tier.radius * (0.82 + rng() * 0.1);
        const y = tier.y - tier.droop * 0.75 - 0.12 + rng() * 0.25;
        ornamentData.push({
          pos: new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r),
          scale: 0.13 + rng() * 0.1 + tier.radius * 0.012,
          color: new THREE.Color(pick(rng, ORNAMENT_COLORS)),
        });
      }
    });

    // Fairy lights: several strands spiralling up the tree.
    const bulbData: { pos: THREE.Vector3; color: THREE.Color; phase: number }[] = [];
    const strands = 5;
    const yStart = tiers[0].y - tiers[0].droop * 0.5;
    const yEnd = topY - 0.8;
    const warm = new THREE.Color("#ffcf8a");
    const amber = new THREE.Color("#ff9a3c");
    const champagne = new THREE.Color("#fff0cf");
    for (let s = 0; s < strands; s++) {
      const turns = 4.2;
      const steps = 120;
      for (let i = 0; i < steps; i++) {
        const k = i / steps;
        const y = yStart + (yEnd - yStart) * k;
        const a = k * turns * Math.PI * 2 + (s / strands) * Math.PI * 2;
        const r = surfaceRadius(tiers, y) * 0.9 + 0.04;
        if (r < 0.2) continue;
        const roll = rng();
        bulbData.push({
          pos: new THREE.Vector3(Math.cos(a) * r, y + Math.sin(k * 90) * 0.05, Math.sin(a) * r),
          color: roll < 0.65 ? warm : roll < 0.85 ? champagne : amber,
          phase: rng(),
        });
      }
    }
    // A scattering of lights deeper in the branches for depth.
    for (let i = 0; i < 140; i++) {
      const y = yStart + rng() * (yEnd - yStart);
      const r = surfaceRadius(tiers, y) * (0.55 + rng() * 0.3);
      const a = rng() * Math.PI * 2;
      bulbData.push({ pos: new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), color: warm, phase: rng() });
    }

    // Golden bead garlands, swagged between the tiers.
    const garlands: THREE.BufferGeometry[] = [];
    for (let s = 0; s < 3; s++) {
      const pts: THREE.Vector3[] = [];
      const turns = 2.6;
      const n = 90;
      for (let i = 0; i <= n; i++) {
        const k = i / n;
        const y0 = yStart + 0.6 + (yEnd - yStart - 1.6) * k;
        const swag = Math.abs(Math.sin(k * turns * Math.PI * 4)) * 0.35;
        const y = y0 - swag;
        const a = k * turns * Math.PI * 2 + s * 2.1 + 0.8;
        const r = surfaceRadius(tiers, y) * 0.93 + 0.06;
        pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
      }
      garlands.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 360, 0.045, 5));
    }
    const garland = mergeGeometries(garlands, false);

    // Base: velvet skirt, wrapped presents and a little fence with garland.
    const base = new GeometryBucket();
    const skirt = new THREE.CylinderGeometry(3.4, 3.9, 0.18, 40);
    skirt.translate(0, 0.09, 0);
    base.add("painted", paint(skirt, "#5e1018"));
    const presentRng = mulberry32(9);
    const presentSpots = 11;
    for (let i = 0; i < presentSpots; i++) {
      const a = (i / presentSpots) * Math.PI * 2 + presentRng() * 0.3;
      const r = 2.1 + presentRng() * 1.3;
      const w = 0.5 + presentRng() * 0.55;
      const h = 0.35 + presentRng() * 0.55;
      const d = 0.5 + presentRng() * 0.45;
      const [boxC, ribbonC] = PRESENTS[i % PRESENTS.length];
      const mat = m4(Math.cos(a) * r, 0.18, Math.sin(a) * r, 0, presentRng() * Math.PI, 0);
      const box = new THREE.BoxGeometry(w, h, d);
      box.translate(0, h / 2, 0);
      base.add("painted", paint(box, boxC), mat);
      const rib1 = new THREE.BoxGeometry(w + 0.02, h + 0.02, 0.08);
      rib1.translate(0, h / 2, 0);
      base.add("painted", paint(rib1, ribbonC), mat);
      const rib2 = new THREE.BoxGeometry(0.08, h + 0.02, d + 0.02);
      rib2.translate(0, h / 2, 0);
      base.add("painted", paint(rib2, ribbonC), mat);
      for (const side of [-1, 1]) {
        const bow = new THREE.TorusGeometry(0.09, 0.03, 6, 12);
        bow.rotateY(Math.PI / 2);
        bow.rotateZ(side * 0.6);
        bow.translate(side * 0.08, h + 0.08, 0);
        base.add("painted", paint(bow, ribbonC), mat);
      }
      // A dusting of snow on top of the outer presents.
      if (r > 2.8) {
        const cap = new THREE.BoxGeometry(w * 0.96, 0.05, d * 0.96);
        cap.translate(0, h + 0.03, 0);
        base.add("snow", paint(cap, "#ffffff"), mat);
      }
    }
    const fenceR = 6.4;
    const posts = 18;
    for (let i = 0; i < posts; i++) {
      const a = (i / posts) * Math.PI * 2;
      const x = Math.cos(a) * fenceR;
      const z = Math.sin(a) * fenceR;
      const post = new THREE.CylinderGeometry(0.07, 0.09, 1.0, 6);
      post.translate(x, 0.5, z);
      base.add("painted", paint(post, "#5a3b28"));
      const cap = new THREE.SphereGeometry(0.13, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2);
      cap.scale(1, 0.7, 1);
      cap.translate(x, 1.0, z);
      base.add("snow", paint(cap, "#ffffff"));
      // Evergreen garland swag between posts.
      const a2 = ((i + 1) / posts) * Math.PI * 2;
      const p0 = new THREE.Vector3(x, 0.9, z);
      const p2 = new THREE.Vector3(Math.cos(a2) * fenceR, 0.9, Math.sin(a2) * fenceR);
      const mid = p0.clone().add(p2).multiplyScalar(0.5);
      mid.y -= 0.22;
      const swag = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(p0, mid, p2), 10, 0.07, 5);
      base.add("painted", paint(swag, "#1e4a2e"));
      const bow = new THREE.SphereGeometry(0.08, 6, 5);
      bow.translate(x, 0.92, z);
      base.add("painted", paint(bow, "#a3141f"));
    }

    // Extra decorations, from their own random stream so the rest stays put.
    const dropData: { pos: THREE.Vector3; scale: number; color: THREE.Color }[] = [];
    const icicleData: { pos: THREE.Vector3; scale: THREE.Vector3 }[] = [];
    let silver: THREE.BufferGeometry | null = null;
    if (detailed) {
      const drng = mulberry32(303);
      const bow = bowGeometry();
      tiers.forEach((tier, ti) => {
        if (ti >= tiers.length - 1) return;
        const k = ti / (tiers.length - 1);
        // Velvet bows perched on the branch tips.
        const nb = Math.round(3 + tier.radius * 1.1);
        for (let i = 0; i < nb; i++) {
          const a = ((i + 0.5) / nb) * Math.PI * 2 + ti * 0.7 + drng() * 0.3;
          const r = tier.radius * (0.84 + drng() * 0.06);
          const y = tier.y - tier.droop * 0.45 + 0.08;
          const s = 1.15 + tier.radius * 0.14;
          const m = new THREE.Matrix4()
            .makeRotationY(Math.PI / 2 - a)
            .premultiply(new THREE.Matrix4().makeTranslation(Math.cos(a) * r, y, Math.sin(a) * r))
            .multiply(new THREE.Matrix4().makeScale(s, s, s));
          base.add("painted", paint(bow.clone(), drng() < 0.8 ? "#a3141f" : "#c9a24a"), m);
        }
        // Small baubles tucked into the branches.
        const ns = Math.round(5 + tier.radius * 3);
        for (let i = 0; i < ns; i++) {
          const y = tier.y - tier.droop * 0.3 + drng() * tier.height * 0.35;
          const r = surfaceRadius(tiers, y) * (0.78 + drng() * 0.1);
          if (r < 0.3) continue;
          const a = drng() * Math.PI * 2;
          ornamentData.push({
            pos: new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r),
            scale: 0.07 + drng() * 0.06 + tier.radius * 0.006,
            color: new THREE.Color(pick(drng, DETAIL_ORNAMENTS)),
          });
        }
        // Glass teardrops hanging from the tips.
        const nd = Math.round(2 + tier.radius * 1.3);
        for (let i = 0; i < nd; i++) {
          const a = (i / nd) * Math.PI * 2 + ti * 1.3 + drng() * 0.4;
          const r = tier.radius * (0.8 + drng() * 0.08);
          dropData.push({
            pos: new THREE.Vector3(Math.cos(a) * r, tier.y - tier.droop * 0.7 - 0.05, Math.sin(a) * r),
            scale: 0.16 + drng() * 0.06 + (1 - k) * 0.05,
            color: new THREE.Color(pick(drng, DROP_COLORS)),
          });
        }
        // Frosty icicles along the lower edge of each tier.
        const ni = Math.round(5 + tier.radius * 2.2);
        for (let i = 0; i < ni; i++) {
          const a = drng() * Math.PI * 2;
          const r = tier.radius * (0.86 + drng() * 0.08);
          const len = 0.22 + drng() * 0.3;
          icicleData.push({
            pos: new THREE.Vector3(Math.cos(a) * r, tier.y - tier.droop * 0.62, Math.sin(a) * r),
            scale: new THREE.Vector3(0.5 + drng() * 0.3, len, 0.5 + drng() * 0.3),
          });
        }
      });
      // Two strands of silver beads, swagged the other way to the gold.
      const strands: THREE.BufferGeometry[] = [];
      for (let s = 0; s < 2; s++) {
        const pts: THREE.Vector3[] = [];
        const turns = 2.2;
        const n = 80;
        for (let i = 0; i <= n; i++) {
          const k = i / n;
          const y0 = yStart + 1.0 + (yEnd - yStart - 2.2) * k;
          const y = y0 - Math.abs(Math.sin(k * turns * Math.PI * 4 + 1.2)) * 0.3;
          const a = -k * turns * Math.PI * 2 + s * Math.PI + 0.3;
          const r = surfaceRadius(tiers, y) * 0.94 + 0.07;
          pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
        }
        strands.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 320, 0.032, 5));
      }
      silver = mergeGeometries(strands, false);
    }

    return {
      foliage,
      tiers,
      topY,
      ornamentData,
      dropData,
      icicleData,
      bulbData,
      garland,
      silver,
      basePainted: base.build("painted")!,
      baseSnow: base.build("snow")!,
    };
  }, [detailed]);

  const materials = useMemo(() => {
    const foliage = applyWindSway(
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, envMapIntensity: 0.3 }),
      0.04,
      TREE.height,
    );
    const ornament = new THREE.MeshStandardMaterial({ roughness: 0.18, metalness: 0.75, envMapIntensity: 1.6 });
    const bulb = bindWorldUniforms(
      calm
        ? createBulbMaterial({ intensity: 5.5, twinkle: 0.16, flicker: 0, treeGlow: true })
        : createBulbMaterial({ intensity: 5.5, twinkle: 0.35, treeGlow: true }),
    );
    const garland = new THREE.MeshStandardMaterial({ color: "#d4a548", metalness: 0.9, roughness: 0.3, envMapIntensity: 1.5 });
    const painted = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 });
    const snow = createSnowMaterial();
    const star = new THREE.MeshStandardMaterial({
      color: "#ffd27a",
      emissive: "#ffb43c",
      emissiveIntensity: 2.5,
      metalness: 0.5,
      roughness: 0.3,
      toneMapped: false,
    });
    const silver = new THREE.MeshStandardMaterial({ color: "#dfe5ee", metalness: 0.95, roughness: 0.22, envMapIntensity: 1.7 });
    const drop = new THREE.MeshStandardMaterial({ roughness: 0.08, metalness: 0.6, envMapIntensity: 2 });
    const icicle = new THREE.MeshStandardMaterial({
      color: "#e6f2ff",
      emissive: "#6d88c8",
      emissiveIntensity: 0.25,
      metalness: 0.3,
      roughness: 0.08,
      envMapIntensity: 1.8,
      transparent: true,
      opacity: 0.85,
    });
    return { foliage, ornament, bulb, garland, painted, snow, star, silver, drop, icicle };
  }, [calm]);

  const bulbGeometry = useMemo(() => {
    const g = new THREE.SphereGeometry(0.075, 10, 8);
    const n = built.bulbData.length;
    const colors = new Float32Array(n * 3);
    const phases = new Float32Array(n);
    built.bulbData.forEach((b, i) => {
      colors.set([b.color.r, b.color.g, b.color.b], i * 3);
      phases[i] = b.phase;
    });
    g.setAttribute("aColor", new THREE.InstancedBufferAttribute(colors, 3));
    g.setAttribute("aPhase", new THREE.InstancedBufferAttribute(phases, 1));
    return g;
  }, [built]);

  const ornamentGeometry = useMemo(() => new THREE.SphereGeometry(1, 16, 12), []);
  const dropGeo = useMemo(() => dropGeometry(), []);
  const icicleGeo = useMemo(() => icicleGeometry(), []);
  const starGeo = useMemo(() => starGeometry(), []);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    if (ornaments.current) {
      built.ornamentData.forEach((o, i) => {
        m.makeScale(o.scale, o.scale, o.scale).setPosition(o.pos);
        ornaments.current!.setMatrixAt(i, m);
        ornaments.current!.setColorAt(i, o.color);
      });
      ornaments.current.instanceMatrix.needsUpdate = true;
      if (ornaments.current.instanceColor) ornaments.current.instanceColor.needsUpdate = true;
    }
    if (drops.current) {
      built.dropData.forEach((o, i) => {
        m.makeScale(o.scale, o.scale, o.scale).setPosition(o.pos);
        drops.current!.setMatrixAt(i, m);
        drops.current!.setColorAt(i, o.color);
      });
      drops.current.instanceMatrix.needsUpdate = true;
      if (drops.current.instanceColor) drops.current.instanceColor.needsUpdate = true;
    }
    if (icicles.current) {
      built.icicleData.forEach((o, i) => {
        m.makeScale(o.scale.x, o.scale.y, o.scale.z).setPosition(o.pos);
        icicles.current!.setMatrixAt(i, m);
      });
      icicles.current.instanceMatrix.needsUpdate = true;
    }
    if (bulbs.current) {
      built.bulbData.forEach((b, i) => {
        m.makeTranslation(b.pos.x, b.pos.y, b.pos.z);
        bulbs.current!.setMatrixAt(i, m);
      });
      bulbs.current.instanceMatrix.needsUpdate = true;
    }
  }, [built]);

  const halo: GlowSpec[] = useMemo(
    () => [
      { position: [0, built.topY + 0.55, 0], color: "#ffc66b", size: 7, flicker: calm ? 0 : 0.15, base: 0.6 },
      { position: [0, built.topY + 0.55, 0], color: "#fff1cf", size: 2.2, flicker: 0, base: 0.6 },
    ],
    [built, calm],
  );

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (star.current) {
      star.current.rotation.y = t * 0.35;
      const s = 1 + Math.sin(t * 2.2) * 0.03 + worldUniforms.uTreeGlow.value * 0.12;
      star.current.scale.setScalar(s);
    }
    materials.star.emissiveIntensity = (2.2 + worldUniforms.uTreeGlow.value * 2.5) * (0.5 + 0.5 * worldUniforms.uLights.value);
  });

  return (
    <group position={[TREE.x, 0, TREE.z]}>
      <mesh geometry={built.foliage} material={materials.foliage} castShadow receiveShadow />
      <mesh geometry={built.garland} material={materials.garland} castShadow />
      {built.silver && <mesh geometry={built.silver} material={materials.silver} castShadow />}
      {built.dropData.length > 0 && (
        <instancedMesh key={`d${built.dropData.length}`} ref={drops} args={[dropGeo, materials.drop, built.dropData.length]} castShadow />
      )}
      {built.icicleData.length > 0 && (
        <instancedMesh key={`i${built.icicleData.length}`} ref={icicles} args={[icicleGeo, materials.icicle, built.icicleData.length]} />
      )}
      <instancedMesh
        key={`o${built.ornamentData.length}`}
        ref={ornaments}
        args={[ornamentGeometry, materials.ornament, built.ornamentData.length]}
        castShadow
      />
      <instancedMesh key={`b${calm}`} ref={bulbs} args={[bulbGeometry, materials.bulb, built.bulbData.length]} frustumCulled={false} />
      <mesh geometry={built.basePainted} material={materials.painted} castShadow receiveShadow />
      <mesh geometry={built.baseSnow} material={materials.snow} receiveShadow />
      <group ref={star} position={[0, built.topY + 0.55, 0]}>
        <mesh geometry={starGeo} material={materials.star} />
      </group>
      <GlowField glows={halo} intensity={1.4} />
    </group>
  );
}
