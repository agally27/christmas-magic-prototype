"use client";

import { useEffect, useRef } from "react";

/**
 * Lightweight 2D snowfall for the cards and the studio: soft round flakes
 * of a few sizes, drifting on a slow breeze. Sized to its parent, paused
 * when the tab is hidden, and still for people who prefer reduced motion.
 */
export function SnowCanvas({
  className = "",
  density = 1,
  color = "255,255,255",
}: {
  className?: string;
  /** Flakes per 10,000 px². */
  density?: number;
  /** "r,g,b" */
  color?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0;
    let h = 0;
    let flakes: { x: number; y: number; r: number; vy: number; sway: number; ph: number; a: number }[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const target = Math.round(((w * h) / 10000) * density);
      flakes = Array.from({ length: target }, () => {
        const depth = Math.random();
        return {
          x: Math.random() * w,
          y: Math.random() * h,
          r: 0.6 + depth * depth * 2.6,
          vy: 10 + depth * 34,
          sway: 6 + depth * 16,
          ph: Math.random() * Math.PI * 2,
          a: 0.35 + depth * 0.55,
        };
      });
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      ctx.clearRect(0, 0, w, h);
      const t = now / 1000;
      for (const f of flakes) {
        if (!reduce) {
          f.y += f.vy * dt;
          f.x += (Math.sin(t * 0.6 + f.ph) * f.sway + 8) * dt;
          if (f.y > h + 4) {
            f.y = -4;
            f.x = Math.random() * w;
          }
          if (f.x > w + 4) f.x = -4;
        }
        ctx.beginPath();
        ctx.fillStyle = `rgba(${color},${f.a})`;
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [density, color]);

  return <canvas ref={ref} className={`pointer-events-none ${className}`} style={{ width: "100%", height: "100%" }} aria-hidden />;
}
