import type { CustomScene } from "@/config/greeting";
import type { PaintedCard } from "./films";
import type { Actor, Film, Shot, Sparkle } from "./types";

/**
 * Turns a scene painted from the sender's own description into the same
 * data the hand-made painted cards and films use, so it plays through the
 * same `Scene`: a slow camera move over the painting, snow, the character
 * arriving, and a burst of sparkles when they get there.
 */

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * The character's width as % of the painting, for a given height as % of
 * the painting's height.
 */
function widthFor(scene: CustomScene, heightPct: number, paintingAspect: number) {
  return (heightPct * (scene.spriteAspect ?? 0.7)) / paintingAspect;
}

/** The character's path: in from a side, across the sky, or appearing where they stand. */
function arrival(scene: CustomScene, w: number, ground: number, from: number, to: number, x = 50): Actor {
  const src = scene.sprite!;
  switch (scene.motion) {
    case "walk-left":
    case "walk-right": {
      // Walking right means coming in from the left edge.
      const side = scene.motion === "walk-right" ? -w : 100 + w;
      return {
        src,
        w,
        shadow: true,
        keys: [
          { t: 0, x: side, y: ground },
          { t: from, x: side, y: ground },
          { t: to, x, y: ground, ease: "cubic-bezier(0.3, 0.2, 0.4, 1)" },
        ],
        bob: [[1.6, 0.55, from, to]],
      };
    }
    case "fly":
      return {
        src,
        w,
        sway: [2.5, 5],
        origin: "50% 50%",
        keys: [
          { t: 0, x: -w, y: 42, r: -6 },
          { t: from, x: -w, y: 42, r: -6 },
          { t: to, x, y: 52, r: 0, ease: "cubic-bezier(0.25, 0.3, 0.35, 1)" },
        ],
        bob: [[3, 2.4, from, from + 60]],
      };
    default:
      return {
        src,
        w,
        shadow: true,
        sway: [1.2, 4.5],
        keys: [
          { t: 0, x, y: ground, s: 0.96, o: 0 },
          { t: from, x, y: ground, s: 0.96, o: 0 },
          { t: to, x, y: ground, s: 1, o: 1 },
        ],
      };
  }
}

/** Where the sparkles burst: around the middle of the character once they arrive. */
function sparkleAt(scene: CustomScene, w: number, ground: number, paintingAspect: number, at: number, x = 50): Sparkle {
  const height = (w * paintingAspect) / (scene.spriteAspect ?? 0.7);
  const y = scene.motion === "fly" ? 52 - height / 2 : ground - height / 2;
  return { x, y: clamp(y, 15, 85), at, spread: Math.max(6, w * 0.6), count: 26 };
}

/** Birthdays have no snow; instead coloured sparkles burst across the scene. */
const PARTY = ["#ff8fab", "#ffd166", "#7bdff2", "#b8f2a6", "#cdb4ff"];
function partySparkles(scene: CustomScene, times: number[]): Sparkle[] {
  if (scene.occasion !== "birthday") return [];
  return times.flatMap((at, i) =>
    PARTY.slice(0, 3).map((color, k) => ({ x: 25 + ((i * 3 + k) * 23) % 55, y: 22 + ((i + k) * 17) % 30, at: at + k * 0.3, spread: 12, count: 18, color })),
  );
}
const snowFor = (scene: CustomScene, amount: number) => (scene.occasion === "birthday" ? 0 : amount);

export function buildCustomCard(scene: CustomScene): PaintedCard {
  const aspect = 2 / 3;
  const ground = 91;
  const w = scene.sprite ? clamp(widthFor(scene, scene.motion === "fly" ? 26 : 38, aspect), 16, 72) : 0;
  const arrive = scene.motion === "stand" ? [1, 3] : [0.8, 6];
  return {
    score: scene.score ?? "",
    scoreTitle: scene.title,
    titleAt: 7.5,
    occasion: scene.occasion,
    shot: {
      bg: scene.bg[0],
      aspect,
      dur: 40,
      fade: 0.01,
      snow: snowFor(scene, 0.7),
      rays: 0.25,
      cam: [
        { t: 0, x: 50, y: 62, s: 1.28 },
        { t: 7, x: 50, y: 50, s: 1, ease: "cubic-bezier(0.4, 0, 0.3, 1)" },
      ],
      actors: scene.sprite ? [arrival(scene, w, ground, arrive[0], arrive[1])] : [],
      sparkles: [
        ...(scene.sprite ? [sparkleAt(scene, w, ground, aspect, arrive[1])] : [{ x: 50, y: 45, at: 4, spread: 14, count: 30 }]),
        ...partySparkles(scene, [7.2]),
      ],
    },
  };
}

export function buildCustomFilm(scene: CustomScene): Film {
  const aspect = 16 / 9;
  const ground = 90;
  const w = scene.sprite ? clamp(widthFor(scene, scene.motion === "fly" ? 30 : 44, aspect), 8, 42) : 0;
  const first: Shot = {
    bg: scene.bg[0],
    aspect,
    dur: 22,
    snow: snowFor(scene, 1),
    cam: [
      { t: 0, x: 40, y: 56, s: 1.3 },
      { t: 21, x: 56, y: 54, s: 1.08, ease: "ease-in-out" },
    ],
    actors: scene.sprite ? [arrival(scene, w, ground, scene.motion === "stand" ? 4 : 3, scene.motion === "stand" ? 7 : 13, 56)] : [],
    sparkles: scene.sprite ? [sparkleAt(scene, w, ground, aspect, scene.motion === "stand" ? 7 : 13, 56)] : [{ x: 55, y: 45, at: 10, spread: 14, count: 30 }],
  };
  const last: Shot = {
    bg: scene.bg[1] ?? scene.bg[0],
    aspect,
    dur: 21,
    fade: 2.5,
    snow: snowFor(scene, 0.6),
    rays: 0.4,
    cam: [
      { t: 0, x: 50, y: 52, s: 1.22 },
      { t: 20, x: 50, y: 50, s: 1, ease: "ease-in-out" },
    ],
    actors: scene.sprite
      ? [
          scene.motion === "fly"
            ? { src: scene.sprite, w, sway: [2.5, 5], origin: "50% 50%", keys: [{ t: 0, x: 44, y: 50 }, { t: 20, x: 56, y: 46 }], bob: [[3, 2.4, 0, 21]] }
            : { src: scene.sprite, w, shadow: true, sway: [1.2, 4.5], keys: [{ t: 0, x: 54, y: ground, s: 0.98 }, { t: 20, x: 54, y: ground, s: 1.02 }] },
        ]
      : [],
    sparkles: [
      { x: 50, y: 35, at: 3, spread: 18, count: 30 },
      { x: 54, y: 50, at: 9, spread: 12, count: 24 },
      ...partySparkles(scene, [4, 12]),
    ],
  };
  return {
    id: "custom",
    title: scene.title,
    tagline: "",
    song: "",
    songTitle: "",
    score: scene.score ?? "",
    scoreTitle: scene.title,
    backdrop: "#1a120e",
    occasion: scene.occasion,
    shots: [first, last],
    greetingLead: 9,
  };
}
