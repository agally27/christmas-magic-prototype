import type { Glow } from "./types";

/** Shared helpers for writing painted films and cards. */

export const p = (name: string) => `/painted/${name}.webp`;
/** Wide panorama paintings, for shots where the camera travels. */
export const PAN = 2688 / 1152;
/** Portrait card paintings. */
export const CARD = 2 / 3;

export const WARM = "rgba(255,196,110,0.55)";
export const FIRE = "rgba(255,140,50,0.5)";
export const FAIRY = "rgba(255,232,170,0.95)";

/** Little lights that twinkle out of step, e.g. on a tree or a string of bulbs. */
export function twinkles(points: [number, number][], r = 1.1, color = FAIRY, at?: number): Glow[] {
  return points.map(([x, y]) => ({ x, y, r, color, mode: "twinkle", o: 0.9, at, fade: at ? 1.5 : undefined }));
}
