import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { worldUniforms } from "../materials/shared";
import { mulberry32, type Rng } from "./random";

/*
 * Realistic firs. Each tree is a trunk, a dark inner crown and a few hundred
 * drooping "branch cards": bent strips textured with a painted sprig of
 * needles (alpha-tested), arranged in whorls like a real spruce. Normals are
 * blended toward the crown's outward direction so the tree shades as one
 * soft volume, and snow settles on the upper side of each branch in the
 * shader.
 *
 * Texture atlas (one canvas, shared by every tree):
 *   u 0.00–0.78  the sprig, base on the left, tip on the right
 *   u 0.82–1.00, v 0.00–0.18  bark
 *   u 0.82–1.00, v 0.82–1.00  dense inner foliage
 */

const SPRIG_U = 0.78;
const BARK_UV: [number, number, number, number] = [0.84, 0.02, 0.98, 0.16];
const CORE_UV: [number, number, number, number] = [0.84, 0.84, 0.98, 0.98];

let atlas: THREE.CanvasTexture | null = null;

function drawAtlas() {
  const W = 1024;
  const H = 512;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const rng = mulberry32(42);
  const sprigW = W * SPRIG_U;
  const cy = H / 2;
  const greens = ["#1d3f27", "#24492e", "#2c5636", "#1a3823", "#335f3c", "#3d6b44"];

  // Half-width of the sprig along its length: full near the base, rounded tip.
  const half = (x: number) => {
    const t = x / sprigW;
    return H * 0.46 * Math.sin(Math.min(1, t * 3.2) * Math.PI * 0.5) * (1 - Math.pow(t, 2.4) * 0.85);
  };

  // A soft silhouette behind the needles keeps the sprig solid when mipmapped.
  g.fillStyle = "rgba(22, 48, 30, 0.82)";
  g.beginPath();
  g.moveTo(0, cy);
  for (let x = 0; x <= sprigW; x += 8) g.lineTo(x, cy - half(x) * 0.72);
  for (let x = sprigW; x >= 0; x -= 8) g.lineTo(x, cy + half(x) * 0.72);
  g.fill();

  const needle = (x: number, y: number, len: number, ang: number, col: string, w: number) => {
    g.strokeStyle = col;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    g.stroke();
  };
  g.lineCap = "round";

  // Side twigs, each fringed with needles angled toward its tip.
  const twig = (x0: number, y0: number, ang: number, len: number, w: number) => {
    g.strokeStyle = "#3a2a1c";
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(x0, y0);
    const x1 = x0 + Math.cos(ang) * len;
    const y1 = y0 + Math.sin(ang) * len;
    g.lineTo(x1, y1);
    g.stroke();
    const n = Math.floor(len / 3);
    for (let i = 0; i < n; i++) {
      const k = i / n;
      const px = x0 + (x1 - x0) * k;
      const py = y0 + (y1 - y0) * k;
      const nl = (10 + rng() * 8) * (1 - k * 0.45);
      for (const s of [-1, 1]) {
        const col = greens[Math.floor(rng() * greens.length)];
        needle(px, py, nl, ang + s * (0.75 + rng() * 0.35), col, 2.2);
      }
    }
  };

  // Main stem with twigs alternating along it.
  g.strokeStyle = "#4a3422";
  g.lineWidth = 7;
  g.beginPath();
  g.moveTo(0, cy);
  g.lineTo(sprigW * 0.97, cy);
  g.stroke();
  for (let x = 16; x < sprigW * 0.94; x += 13 + rng() * 9) {
    const h = half(x);
    for (const s of [-1, 1]) {
      const ang = s * (0.55 + rng() * 0.35);
      const len = h / Math.sin(Math.abs(ang)) * (0.75 + rng() * 0.25);
      twig(x, cy, ang, Math.min(len, sprigW - x + 30), 3);
    }
  }
  // Needles straight off the main stem, and fresh lighter tips.
  for (let x = 0; x < sprigW; x += 3) {
    for (const s of [-1, 1]) needle(x, cy, 14 + rng() * 10, s * (0.9 + rng() * 0.4), greens[Math.floor(rng() * greens.length)], 2.4);
  }
  for (let i = 0; i < 140; i++) {
    const x = sprigW * (0.2 + rng() * 0.78);
    const y = cy + (rng() - 0.5) * 2 * half(x) * 0.9;
    needle(x, y, 7 + rng() * 6, (rng() - 0.5) * 1.2, rng() < 0.5 ? "#5b8a5a" : "#4f7d4c", 2);
  }

  // Bark and inner-foliage swatches.
  const sw = (uv: [number, number, number, number], base: string, streak: string[]) => {
    const [u0, v0, u1, v1] = uv;
    const x = u0 * W;
    const y = (1 - v1) * H;
    const w = (u1 - u0) * W;
    const h = (v1 - v0) * H;
    g.fillStyle = base;
    g.fillRect(x - 6, y - 6, w + 12, h + 12);
    for (let i = 0; i < 160; i++) {
      g.fillStyle = streak[i % streak.length];
      g.fillRect(x + rng() * w, y + rng() * h, 2 + rng() * 3, 6 + rng() * 14);
    }
  };
  sw(BARK_UV, "#3b2b20", ["#2a1d15", "#4d3a2b", "#5a4535"]);
  sw(CORE_UV, "#142a1a", ["#1b3622", "#0e2114", "#22402a"]);
  return c;
}

export function firAtlas() {
  if (!atlas) {
    atlas = new THREE.CanvasTexture(drawAtlas());
    atlas.colorSpace = THREE.SRGBColorSpace;
    atlas.anisotropy = 8;
    atlas.generateMipmaps = true;
    atlas.minFilter = THREE.LinearMipmapLinearFilter;
  }
  return atlas;
}

/* ------------------------------------------------------------------------ */

export interface FirOptions {
  height: number;
  radius: number;
  seed: number;
  /** 0..1: how many branches; lower for distant trees. */
  density?: number;
  /** 0..1: snow on top of the branches. */
  snow?: number;
  /** Multiplies the needle colour (white = as painted). */
  tint?: THREE.ColorRepresentation;
  /** Fraction of the height that is bare trunk. */
  bare?: number;
}

interface Parts {
  position: number[];
  normal: number[];
  uv: number[];
  color: number[];
  snow: number[];
  index: number[];
}

const up = new THREE.Vector3(0, 1, 0);

function pushGeometry(parts: Parts, g: THREE.BufferGeometry, color: THREE.Color, snow: number, bend?: { center: THREE.Vector3; amount: number }) {
  const base = parts.position.length / 3;
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const uv = g.attributes.uv;
  const out = new THREE.Vector3();
  const nn = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    parts.position.push(p.getX(i), p.getY(i), p.getZ(i));
    nn.set(n.getX(i), n.getY(i), n.getZ(i));
    // Up-facing share of the card, before the normal is softened.
    parts.snow.push(snow * THREE.MathUtils.smoothstep(nn.y, 0.25, 0.85));
    if (bend) {
      out.set(p.getX(i) - bend.center.x, (p.getY(i) - bend.center.y) * 0.35 + 0.4, p.getZ(i) - bend.center.z).normalize();
      if (nn.dot(out) < 0) nn.negate();
      nn.lerp(out, bend.amount).normalize();
    }
    parts.normal.push(nn.x, nn.y, nn.z);
    parts.uv.push(uv.getX(i), uv.getY(i));
    parts.color.push(color.r, color.g, color.b);
  }
  const idx = g.index!;
  for (let i = 0; i < idx.count; i++) parts.index.push(base + idx.getX(i));
}

function remapUV(g: THREE.BufferGeometry, [u0, v0, u1, v1]: [number, number, number, number]) {
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
}

/** One drooping branch card, base at the origin, reaching along +x. */
function branchCard(rng: Rng, length: number, width: number, droop: number) {
  const g = new THREE.PlaneGeometry(1, 1, 5, 2);
  g.rotateX(-Math.PI / 2); // lie flat, facing up
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  const fold = 0.12 + rng() * 0.1;
  const twist = (rng() - 0.5) * 0.5;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.5; // 0 base → 1 tip
    const v = p.getZ(i); // -0.5..0.5 across
    const x = u * length;
    let z = v * width * (0.35 + 0.65 * Math.min(1, u * 3));
    // Droop toward the tip, a gentle upward fold along the stem, a twist.
    let y = -droop * u * u + fold * width * (0.5 - Math.abs(v)) * Math.min(1, u * 4);
    const tw = twist * u;
    const zz = z * Math.cos(tw) - y * Math.sin(tw);
    y = z * Math.sin(tw) + y * Math.cos(tw);
    z = zz;
    p.setXYZ(i, x, y, z);
    uv.setXY(i, uv.getX(i) * SPRIG_U, uv.getY(i));
  }
  g.computeVertexNormals();
  return g;
}

/**
 * A fir sitting on y = 0. Attributes: position, normal, uv, color (tint),
 * aSnow. Use with createFirMaterial().
 */
export function firTree(o: FirOptions) {
  const rng = mulberry32(o.seed * 7919 + 13);
  const density = o.density ?? 1;
  const snow = o.snow ?? 0.6;
  const tint = new THREE.Color(o.tint ?? "#ffffff");
  const bare = o.bare ?? 0.1;
  const H = o.height;
  const R = o.radius;
  const parts: Parts = { position: [], normal: [], uv: [], color: [], snow: [], index: [] };
  const center = new THREE.Vector3(0, 0, 0);
  const c = new THREE.Color();

  // Trunk.
  const trunk = new THREE.CylinderGeometry(R * 0.035 + 0.04, R * 0.07 + 0.08, H * 0.98, 8, 1, true);
  trunk.translate(0, H * 0.49, 0);
  remapUV(trunk, BARK_UV);
  pushGeometry(parts, trunk, c.set("#ffffff"), 0);

  // Dense, dark inner crown so the tree never looks hollow.
  const coreH = H * (0.8 - bare);
  const core = new THREE.ConeGeometry(R * 0.34, coreH, 10, 1, true);
  core.translate(0, H * bare + coreH / 2, 0);
  remapUV(core, CORE_UV);
  pushGeometry(parts, core, c.copy(tint), snow * 0.3);

  // Whorls of branches, longest at the bottom.
  const levels = Math.max(6, Math.round(H * 1.7 * Math.sqrt(density)));
  for (let l = 0; l < levels; l++) {
    const k = l / (levels - 1);
    const y = H * (bare + (0.97 - bare) * k) + (rng() - 0.5) * (H / levels) * 0.6;
    const reach = R * Math.pow(1 - k, 0.9) * (0.9 + rng() * 0.2) + 0.25;
    const n = Math.max(3, Math.round((5 + (1 - k) * 4) * density));
    const yaw0 = rng() * Math.PI * 2;
    for (let b = 0; b < n; b++) {
      const yaw = yaw0 + (b / n) * Math.PI * 2 + (rng() - 0.5) * 0.5;
      const len = reach * (0.85 + rng() * 0.3);
      const card = branchCard(rng, len, len * (0.55 + rng() * 0.15) + 0.15, len * (0.18 + (1 - k) * 0.12));
      // Low branches sweep down, high ones reach up.
      const pitch = -0.12 + k * 0.55 + (rng() - 0.5) * 0.15;
      card.applyMatrix4(new THREE.Matrix4().makeRotationZ(pitch));
      card.applyMatrix4(new THREE.Matrix4().makeRotationY(yaw));
      card.translate(0, y, 0);
      c.copy(tint).multiplyScalar(0.82 + rng() * 0.3 + k * 0.12);
      pushGeometry(parts, card, c, snow * (0.65 + rng() * 0.35), { center, amount: 0.55 });
      // A shorter, more upright spray layered over each branch fills the gaps.
      if (rng() < 0.75 * density) {
        const l2 = len * (0.5 + rng() * 0.2);
        const card2 = branchCard(rng, l2, l2 * 0.7 + 0.1, l2 * 0.15);
        card2.applyMatrix4(new THREE.Matrix4().makeRotationZ(pitch + 0.35));
        card2.applyMatrix4(new THREE.Matrix4().makeRotationY(yaw + (rng() - 0.5) * 0.7));
        card2.translate(0, y + H * 0.012, 0);
        pushGeometry(parts, card2, c, snow * 0.8, { center, amount: 0.55 });
      }
    }
  }
  // Leader at the very top: crossed upright sprays.
  for (let i = 0; i < 3; i++) {
    const len = H * 0.08 + 0.3;
    const card = branchCard(rng, len, len * 0.6, -len * 0.05);
    card.applyMatrix4(new THREE.Matrix4().makeRotationZ(Math.PI / 2 - 0.08));
    card.applyMatrix4(new THREE.Matrix4().makeRotationY((i / 3) * Math.PI));
    card.translate(0, H * 0.93, 0);
    pushGeometry(parts, card, c.copy(tint).multiplyScalar(1.1), snow * 0.3, { center, amount: 0.3 });
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(parts.position, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(parts.normal, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(parts.uv, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(parts.color, 3));
  g.setAttribute("aSnow", new THREE.Float32BufferAttribute(parts.snow, 1));
  g.setIndex(parts.index);
  g.computeBoundingSphere();
  return g;
}

/** Bake a fir into world space for merging with others (keeps all attributes). */
export function placedFir(o: FirOptions, x: number, y: number, z: number, rotY = 0, scale = 1) {
  const g = firTree(o);
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(up, rotY), new THREE.Vector3(scale, scale, scale)));
  return g;
}

export function mergeFirs(list: THREE.BufferGeometry[]) {
  return mergeGeometries(list, false);
}

/**
 * Needle material: alpha-tested sprig texture, snow on the upper side of
 * each branch, and wind sway that grows with height.
 */
export function createFirMaterial(opts: { sway?: number; swayHeight?: number; snowColor?: string; roughness?: number } = {}) {
  const mat = new THREE.MeshStandardMaterial({
    map: firAtlas(),
    vertexColors: true,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    shadowSide: THREE.DoubleSide,
    roughness: opts.roughness ?? 0.82,
    envMapIntensity: 0.5,
  });
  const sway = opts.sway ?? 0.1;
  const swayH = opts.swayHeight ?? 10;
  const snow = new THREE.Color(opts.snowColor ?? "#eef3ff");
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = worldUniforms.uTime;
    shader.uniforms.uSwayAmount = { value: sway };
    shader.uniforms.uSwayHeight = { value: swayH };
    shader.uniforms.uSnowColor = { value: snow };
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform float uTime;\nuniform float uSwayAmount;\nuniform float uSwayHeight;\nattribute float aSnow;\nvarying float vSnow;\nvarying vec3 vFirPos;",
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vSnow = aSnow;
        vFirPos = position;
        {
          #ifdef USE_INSTANCING
            vec3 anchor = instanceMatrix[3].xyz;
          #else
            vec3 anchor = modelMatrix[3].xyz;
          #endif
          float k = pow(clamp(position.y / uSwayHeight, 0.0, 1.5), 2.0);
          float t = uTime * 0.7 + anchor.x * 0.071 + anchor.z * 0.053;
          float gust = 0.6 + 0.4 * sin(uTime * 0.23 + anchor.x * 0.01);
          transformed.x += (sin(t) * 0.7 + sin(t * 2.7) * 0.2) * k * uSwayAmount * gust;
          transformed.z += cos(t * 0.83) * 0.45 * k * uSwayAmount * gust;
          // Branch tips flutter a little on their own.
          float r = length(position.xz);
          transformed.y += sin(uTime * 1.7 + position.x * 3.0 + position.z * 2.0 + anchor.x) * 0.015 * r * uSwayAmount * 4.0;
        }`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform vec3 uSnowColor;
        varying float vSnow;
        varying vec3 vFirPos;
        float firHash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
        // Smooth value noise, so snow forms soft clumps rather than square cells.
        float firNoise(vec3 p) {
          vec3 i = floor(p);
          vec3 f = p - i;
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(firHash(i), firHash(i + vec3(1, 0, 0)), f.x), mix(firHash(i + vec3(0, 1, 0)), firHash(i + vec3(1, 1, 0)), f.x), f.y),
            mix(mix(firHash(i + vec3(0, 0, 1)), firHash(i + vec3(1, 0, 1)), f.x), mix(firHash(i + vec3(0, 1, 1)), firHash(i + vec3(1, 1, 1)), f.x), f.y),
            f.z);
        }`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        {
          // Snow clumps on the upper side of branches, broken up by noise.
          float n = firNoise(vFirPos * 3.2) * 0.65 + firNoise(vFirPos * 9.0) * 0.35;
          float s = vSnow * (gl_FrontFacing ? 1.0 : 0.15) * smoothstep(0.25, 0.75, n * 0.6 + vSnow * 0.7);
          diffuseColor.rgb = mix(diffuseColor.rgb, uSnowColor, clamp(s, 0.0, 0.92));
        }`,
      );
  };
  mat.customProgramCacheKey = () => `fir-${sway}-${swayH}`;
  mat.userData.depthMaterial = createFirDepthMaterial(mat.map!, sway, swayH);
  return mat;
}

/** Shared sway, so shadows move with the branches. */
const SWAY_GLSL = `{
  #ifdef USE_INSTANCING
    vec3 anchor = instanceMatrix[3].xyz;
  #else
    vec3 anchor = modelMatrix[3].xyz;
  #endif
  float k = pow(clamp(position.y / uSwayHeight, 0.0, 1.5), 2.0);
  float t = uTime * 0.7 + anchor.x * 0.071 + anchor.z * 0.053;
  float gust = 0.6 + 0.4 * sin(uTime * 0.23 + anchor.x * 0.01);
  transformed.x += (sin(t) * 0.7 + sin(t * 2.7) * 0.2) * k * uSwayAmount * gust;
  transformed.z += cos(t * 0.83) * 0.45 * k * uSwayAmount * gust;
}`;

/**
 * Shadow caster for fir trees. Samples the branch alpha from a blurred mip so
 * the shadow reads as soft clumps of foliage rather than the fine needle
 * cut-outs, which alias into a speckled pattern in the shadow map.
 */
function createFirDepthMaterial(map: THREE.Texture, sway: number, swayH: number) {
  const depth = new THREE.MeshDepthMaterial({ map, alphaTest: 0.3, side: THREE.DoubleSide });
  depth.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = worldUniforms.uTime;
    shader.uniforms.uSwayAmount = { value: sway };
    shader.uniforms.uSwayHeight = { value: swayH };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uTime;\nuniform float uSwayAmount;\nuniform float uSwayHeight;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>\n${SWAY_GLSL}`);
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      "diffuseColor.a *= texture2D( map, vMapUv, 2.5 ).a * 1.35;",
    );
  };
  depth.customProgramCacheKey = () => `fir-depth-${sway}-${swayH}`;
  return depth;
}

/** The soft shadow caster that goes with a fir material. */
export function firDepth(material: THREE.Material): THREE.Material | undefined {
  return material.userData.depthMaterial;
}
