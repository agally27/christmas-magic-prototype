import type { PaintedCard } from "./films";
import { CARD, p, twinkles, WARM } from "./paint";

/*
 * Set three of the painted cards. "Lights in the Snow": a classic Christmas
 * card of a village gathered round its tree on the green. A young family and
 * an old couple arrive along the snowy lane, the lights come on through the
 * falling snow, and the card wishes love and hope for the new year.
 * "Home for Christmas": a snowy country station, a steam train in, and a
 * traveller home to the wife and little girl waiting on the platform.
 */

const UPPER: [number, number][] = [
  [22, 40.5], [27, 42.5], [32, 43.5], [37, 44.5], [42, 44.8], [47, 44.5], [52, 44], [61, 43.5], [65, 42.5], [70, 41], [75, 40], [81, 38.5], [85, 37.3],
];
const LOWER: [number, number][] = [
  [28, 49], [33, 51], [38, 52], [43, 52.7], [48, 53], [57, 52.8], [63, 52], [68, 50.5], [73, 49], [78, 48], [83, 46.5],
];
const TREE: [number, number][] = [
  [54, 46], [52, 50], [57, 51], [50, 55], [55, 56], [59, 55], [48, 60], [53, 61], [58, 60], [62, 61], [46, 63], [51, 64], [56, 63],
];
const LIGHTS_ON = 8.6;

export const CARDS_THREE = {
  "village-lights": {
    score: "/audio/painted/village-lights.mp3",
    scoreTitle: "Lights in the Snow",
    titleAt: 11,
    line: "With love and hope for the New Year",
    shot: {
      bg: p("cards3/green"),
      swaps: [{ src: p("cards3/green-lit"), at: LIGHTS_ON, fade: 2.2 }],
      aspect: CARD,
      dur: 40,
      fade: 0.01,
      snow: 0.55,
      cam: [
        { t: 0, x: 54, y: 46, s: 1.45 },
        { t: 7, x: 52, y: 58, s: 1.18 },
        { t: 13, x: 50, y: 50, s: 1 },
      ],
      glows: [
        { x: 11, y: 49, r: 7, color: "rgba(255,190,110,0.35)", mode: "flicker" },
        { x: 17, y: 66, r: 6, color: "rgba(255,190,110,0.3)", mode: "flicker" },
        { x: 95, y: 45, r: 7, color: "rgba(255,190,110,0.35)", mode: "flicker" },
        { x: 95, y: 64, r: 8, color: "rgba(255,190,110,0.35)", mode: "flicker" },
        { x: 55, y: 56, r: 22, color: "rgba(255,206,130,0.32)", mode: "pulse", at: LIGHTS_ON, fade: 2.5 },
        { x: 54.5, y: 40.5, r: 6, color: WARM, mode: "pulse", at: LIGHTS_ON + 0.4, fade: 1.5 },
        ...twinkles(UPPER, 1.3, undefined, LIGHTS_ON),
        ...twinkles(LOWER, 1.3, undefined, LIGHTS_ON + 0.3),
        ...twinkles(TREE, 1, WARM, LIGHTS_ON + 0.2),
      ],
      sparkles: [
        { x: 54.5, y: 40.5, at: LIGHTS_ON + 0.4, spread: 4, count: 18 },
        { x: 40, y: 44, at: LIGHTS_ON, spread: 6, count: 12 },
        { x: 70, y: 42, at: LIGHTS_ON + 0.2, spread: 6, count: 12 },
      ],
      actors: [
        {
          // The old couple come up the lane from the right.
          src: [p("cards3/elders-m"), p("cards3/elders-b-m"), p("cards3/elders-stop-m")],
          w: 31,
          keys: [
            { t: 0, x: 128, y: 99 },
            { t: 1.8, x: 128, y: 99 },
            { t: 8.4, x: 74, y: 98, ease: "ease-out" },
          ],
          poses: [
            { t: 0, cycle: [0, 1], fps: 2.6, until: 8.2 },
            { t: 8.4, i: 2 },
          ],
          bob: [[1.2, 0.38, 1.8, 8.2]],
        },
        {
          // The young family from the left.
          src: [p("cards3/family"), p("cards3/family-b"), p("cards3/family-stop")],
          w: 37,
          keys: [
            { t: 0, x: -30, y: 101 },
            { t: 1.2, x: -30, y: 101 },
            { t: 8, x: 27, y: 100, ease: "ease-out" },
          ],
          poses: [
            { t: 0, cycle: [0, 1], fps: 2.8, until: 7.8 },
            { t: 8.1, i: 2 },
          ],
          bob: [[1.2, 0.36, 1.2, 7.8]],
        },
      ],
    },
  },
  "home-station": {
    score: "/audio/painted/home-station.mp3",
    scoreTitle: "Home for Christmas",
    titleAt: 10.6,
    line: "There's no place like home for Christmas",
    shot: {
      bg: p("cards3/station"),
      aspect: CARD,
      dur: 40,
      fade: 0.01,
      snow: 0.5,
      cam: [
        { t: 0, x: 66, y: 40, s: 1.5 },
        { t: 6.5, x: 52, y: 61, s: 1.15 },
        { t: 12.5, x: 50, y: 50, s: 1 },
      ],
      glows: [
        { x: 44.8, y: 39.5, r: 9, color: "rgba(255,196,110,0.5)", mode: "flicker" },
        { x: 44.8, y: 39.5, r: 2.5, color: WARM, mode: "flicker" },
        { x: 79, y: 64, r: 4, color: WARM, mode: "pulse" },
        { x: 92.5, y: 64, r: 4, color: WARM, mode: "pulse" },
        { x: 26.5, y: 57.5, r: 8, color: "rgba(255,190,110,0.35)", mode: "flicker" },
        { x: 9, y: 54, r: 6, color: "rgba(255,190,110,0.3)", mode: "flicker" },
        { x: 84, y: 45, r: 12, color: "rgba(235,240,255,0.22)", mode: "pulse" },
        ...twinkles([[17, 64], [20, 67.5], [22, 63], [18.5, 71], [23, 70.5], [15.5, 69]], 0.9, WARM),
        // The reunion glows warm.
        { x: 44, y: 84, r: 24, color: "rgba(255,200,130,0.22)", mode: "pulse", at: 8.4, fade: 2 },
      ],
      sparkles: [{ x: 44, y: 78, at: 8.5, spread: 8, count: 20 }],
      actors: [
        {
          // Wife and daughter, waiting by the bench, then waving.
          src: [p("cards3/waiting"), p("cards3/waiting-b")],
          w: 33,
          keys: [
            { t: 0, x: 24, y: 96 },
            { t: 7.9, o: 1 },
            { t: 8.5, o: 0 },
          ],
          poses: [
            { t: 0, i: 0 },
            { t: 3.4, cycle: [0, 1], fps: 2.2, until: 8.4 },
          ],
          sway: [1.2, 3],
        },
        {
          // Him, off the train and along the platform.
          src: [p("cards3/traveller"), p("cards3/traveller-b")],
          w: 32,
          keys: [
            { t: 0, x: 120, y: 98 },
            { t: 2.4, x: 120, y: 98 },
            { t: 7.9, x: 58, y: 97.5, o: 1, ease: "ease-out" },
            { t: 8.5, o: 0 },
          ],
          poses: [{ t: 0, cycle: [0, 1], fps: 2.6, until: 7.7 }],
          bob: [[1.2, 0.38, 2.4, 7.7]],
        },
        {
          src: p("cards3/hug"),
          w: 35,
          keys: [
            { t: 0, x: 43, y: 97, o: 0 },
            { t: 7.9, o: 0 },
            { t: 8.5, o: 1 },
          ],
          sway: [0.8, 2.6],
        },
      ],
    },
  },
} satisfies Record<string, PaintedCard>;
