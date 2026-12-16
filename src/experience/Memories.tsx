"use client";

import { useEffect, useRef, useState } from "react";
import type { Timeline } from "@/engine";

/** Where each bubble floats, in the order they appear. */
const FOUR = [
  "landscape:top-[13%] landscape:left-[9%] portrait:top-[10%] portrait:left-[5%]",
  "landscape:top-[11%] landscape:right-[10%] portrait:top-[24%] portrait:right-[5%]",
  "landscape:bottom-[12%] landscape:left-[21%] portrait:bottom-[25%] portrait:left-[6%]",
  "landscape:bottom-[14%] landscape:right-[19%] portrait:bottom-[10%] portrait:right-[7%]",
];
/** Six bubbles: corners first, then one either side of the title. */
const SIX = [
  "landscape:top-[8%] landscape:left-[11%] portrait:top-[9%] portrait:left-[5%]",
  "landscape:top-[15%] landscape:right-[15%] portrait:top-[19%] portrait:right-[5%]",
  "landscape:bottom-[8%] landscape:left-[19%] portrait:bottom-[17%] portrait:left-[6%]",
  "landscape:bottom-[9%] landscape:right-[18%] portrait:bottom-[4%] portrait:right-[7%]",
  "landscape:top-[37%] landscape:left-[2%] portrait:top-[30%] portrait:left-[9%]",
  "landscape:top-[38%] landscape:right-[2%] portrait:bottom-[30%] portrait:right-[9%]",
];
const TITLE_AT = 2.5;
/** Seconds before the span ends that everything has faded away. */
const OUT = 3.5;

/**
 * "Special memories": while the camera is up among the stars, the sender's
 * video plays in floating bubbles, a different moment in each (the clip is
 * split into equal parts). Without a video, a single quiet line instead.
 */
export function Memories({
  timeline,
  span,
  src,
  parts = 4,
}: {
  timeline: Timeline;
  span: { start: number; end: number };
  src?: string;
  parts?: number;
}) {
  const bubbles = parts === 6 ? SIX : FOUR;
  const [t, setT] = useState(-1);
  useEffect(() => {
    let raf = 0;
    let last = -2;
    const loop = () => {
      const local = timeline.time - span.start;
      // Only re-render on whole half-seconds; the CSS does the smooth parts.
      const q = timeline.playing && local >= 0 && local < span.end - span.start ? Math.floor(local * 2) / 2 : -1;
      if (q !== last) {
        last = q;
        setT(q);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [timeline, span]);

  const length = span.end - span.start;
  // One bubble every 4.5 s on a short interlude; spread out on a longer one.
  const step = Math.min(8, Math.max(bubbles.length > 4 ? 3.5 : 4.5, (length - 12) / bubbles.length));
  const active = t >= 0;
  const leaving = t >= length - OUT;

  if (!src) {
    return (
      <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center px-8">
        {active && t >= TITLE_AT && (
          <p
            className={`text-glow text-center font-serif text-[clamp(1.4rem,3.6vw,2.4rem)] font-light italic text-gold-100 transition-opacity duration-[2500ms] ${
              leaving ? "opacity-0" : "reveal"
            }`}
          >
            Every star up there is a wish for you.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      {active && t >= TITLE_AT && (
        <div className="absolute inset-0 flex items-center justify-center px-6">
          <h2
            className={`text-gilded py-2 text-center font-script text-[clamp(2.8rem,8vw,5.5rem)] leading-[1.15] transition-opacity duration-[2500ms] ${
              leaving ? "opacity-0" : "reveal"
            }`}
          >
            Special memories
          </h2>
        </div>
      )}
      {bubbles.map((cls, i) =>
        active && t >= 4.5 + i * step ? (
          <Bubble key={i} src={src} part={i} parts={bubbles.length} className={cls} leaving={leaving} delay={i * 0.2} />
        ) : null,
      )}
    </div>
  );
}

function Bubble({
  src,
  part,
  parts,
  className,
  leaving,
  delay,
}: {
  src: string;
  part: number;
  parts: number;
  className: string;
  leaving: boolean;
  delay: number;
}) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    let from = 0;
    let to = Infinity;
    const range = () => {
      if (!Number.isFinite(v.duration) || v.duration <= 0) return;
      // A touch past the boundary, so the end of the previous part never flashes.
      from = (v.duration / parts) * part + (part > 0 ? 0.1 : 0);
      to = (v.duration / parts) * (part + 1) - 0.15;
      v.currentTime = from;
    };
    // Loop within this bubble's moment. Checked every frame (timeupdate only
    // fires a few times a second, long enough to glimpse the next moment).
    let raf = 0;
    const tick = () => {
      if (v.currentTime >= to || v.currentTime < from - 0.25) v.currentTime = from;
      raf = requestAnimationFrame(tick);
    };
    if (v.readyState >= 1) range();
    v.addEventListener("loadedmetadata", range);
    raf = requestAnimationFrame(tick);
    void v.play().catch(() => {});
    return () => {
      v.removeEventListener("loadedmetadata", range);
      cancelAnimationFrame(raf);
    };
  }, [part, parts]);

  return (
    <div
      className={`memory-bubble absolute aspect-square ${parts > 4 ? "w-[clamp(104px,22vmin,260px)]" : "w-[clamp(118px,25vmin,300px)]"} ${className} transition-all duration-[2000ms] ${
        leaving ? "scale-75 opacity-0" : ""
      }`}
      style={{ ["--bob-delay" as string]: `${-part * 1.7}s`, transitionDelay: leaving ? `${delay}s` : undefined }}
    >
      <div className="memory-bubble-inner h-full w-full overflow-hidden rounded-full">
        <video ref={video} src={src} muted playsInline autoPlay preload="auto" className="h-full w-full object-cover" />
      </div>
    </div>
  );
}
