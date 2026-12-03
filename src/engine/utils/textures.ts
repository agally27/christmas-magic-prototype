import * as THREE from "three";
import { mulberry32 } from "./random";

/**
 * Runtime-generated textures. Generating these on a canvas keeps the
 * download tiny and avoids any third-party image licensing.
 */

const cache = new Map<string, THREE.Texture>();

function canvasTexture(key: string, size: number, draw: (ctx: CanvasRenderingContext2D, size: number) => void, srgb = true) {
  const existing = cache.get(key);
  if (existing) return existing;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cache.set(key, tex);
  return tex;
}

/** Soft radial glow used for halos and light pools. */
export function glowTexture() {
  return canvasTexture("glow", 128, (ctx, s) => {
    const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.18, "rgba(255,255,255,0.55)");
    g.addColorStop(0.45, "rgba(255,255,255,0.15)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  });
}

/** Wispy mist puff for ground fog billboards. */
export function mistTexture() {
  return canvasTexture("mist", 256, (ctx, s) => {
    const rng = mulberry32(99);
    ctx.clearRect(0, 0, s, s);
    for (let i = 0; i < 60; i++) {
      const x = s / 2 + (rng() - 0.5) * s * 0.55;
      const y = s / 2 + (rng() - 0.5) * s * 0.3;
      const r = s * (0.08 + rng() * 0.18);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, "rgba(255,255,255,0.10)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s, s);
    }
  });
}

/** Striped awning fabric for market stalls. */
export function stripeTexture(a: string, b: string) {
  return canvasTexture(`stripe-${a}-${b}`, 256, (ctx, s) => {
    const n = 8;
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = i % 2 ? b : a;
      ctx.fillRect((i * s) / n, 0, s / n + 1, s);
    }
    // Scalloped hem shading.
    const g = ctx.createLinearGradient(0, 0, 0, s);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(0,0,0,0.25)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  });
}

/**
 * Ice detail: skate scratches and hairline cracks. Used as a roughness map
 * so the reflections break up naturally across the lake.
 */
export function iceTexture() {
  const tex = canvasTexture(
    "ice",
    1024,
    (ctx, s) => {
      const rng = mulberry32(5);
      ctx.fillStyle = "rgb(70,70,70)";
      ctx.fillRect(0, 0, s, s);
      // Soft cloudy variation.
      for (let i = 0; i < 120; i++) {
        const x = rng() * s;
        const y = rng() * s;
        const r = 30 + rng() * 120;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        const v = rng() > 0.5 ? 255 : 0;
        g.addColorStop(0, `rgba(${v},${v},${v},0.10)`);
        g.addColorStop(1, `rgba(${v},${v},${v},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, s, s);
      }
      // Skate trails: long sweeping arcs.
      ctx.lineCap = "round";
      for (let i = 0; i < 160; i++) {
        ctx.strokeStyle = `rgba(255,255,255,${0.12 + rng() * 0.25})`;
        ctx.lineWidth = 0.6 + rng() * 1.4;
        const cx = s / 2 + (rng() - 0.5) * s * 0.6;
        const cy = s / 2 + (rng() - 0.5) * s * 0.6;
        const r = 60 + rng() * 320;
        const a0 = rng() * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(cx, cy, r, a0, a0 + 0.3 + rng() * 1.6);
        ctx.stroke();
      }
      // Hairline cracks.
      for (let i = 0; i < 26; i++) {
        ctx.strokeStyle = `rgba(255,255,255,${0.2 + rng() * 0.3})`;
        ctx.lineWidth = 0.7;
        let x = rng() * s;
        let y = rng() * s;
        ctx.beginPath();
        ctx.moveTo(x, y);
        let a = rng() * Math.PI * 2;
        for (let k = 0; k < 14; k++) {
          a += (rng() - 0.5) * 1.1;
          x += Math.cos(a) * 14;
          y += Math.sin(a) * 14;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    },
    false,
  );
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}
