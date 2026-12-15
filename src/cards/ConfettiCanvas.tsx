"use client";

import { useEffect, useRef } from "react";

const COLOURS = ["#ff8fab", "#ffd166", "#7bdff2", "#b8f2a6", "#cdb4ff", "#ffffff", "#ffb38a"];

/**
 * Slow-falling paper confetti for birthday pages: little strips and dots
 * that tumble as they drift down. The birthday counterpart of SnowCanvas:
 * sized to its parent, paused with the page, still for reduced motion.
 */
export function ConfettiCanvas({ className = "", density = 0.3 }: { className?: string; density?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0;
    let h = 0;
    type Bit = { x: number; y: number; s: number; vy: number; sway: number; ph: number; spin: number; rot: number; c: string; round: boolean; a: number };
    let bits: Bit[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const target = Math.round(((w * h) / 10000) * density);
      bits = Array.from({ length: target }, () => {
        const depth = Math.random();
        return {
          x: Math.random() * w,
          y: Math.random() * h,
          s: 3 + depth * 5,
          vy: 14 + depth * 30,
          sway: 8 + depth * 18,
          ph: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 6,
          rot: Math.random() * Math.PI,
          c: COLOURS[Math.floor(Math.random() * COLOURS.length)],
          round: Math.random() < 0.3,
          a: 0.35 + depth * 0.5,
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
      for (const b of bits) {
        if (!reduce) {
          b.y += b.vy * dt;
          b.x += Math.sin(t * 0.8 + b.ph) * b.sway * dt;
          b.rot += b.spin * dt;
          if (b.y > h + 8) {
            b.y = -8;
            b.x = Math.random() * w;
          }
        }
        ctx.globalAlpha = b.a;
        ctx.fillStyle = b.c;
        if (b.round) {
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.s * 0.45, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // A paper strip, foreshortened as it tumbles.
          ctx.save();
          ctx.translate(b.x, b.y);
          ctx.rotate(b.rot);
          ctx.scale(1, Math.abs(Math.cos(t * 2 + b.ph)) * 0.8 + 0.2);
          ctx.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2);
          ctx.restore();
        }
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [density]);

  return <canvas ref={ref} className={`pointer-events-none ${className}`} style={{ width: "100%", height: "100%" }} aria-hidden />;
}
