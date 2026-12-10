import type { Film } from "./types";
import { p, PAN, WARM } from "./paint";

/**
 * The Pub Crawl: four gentlemen in their finest go from pub to pub along an
 * old cobbled street, a little merrier each time, until one of them goes
 * missing. Positions are % of each painting; times are seconds into each shot.
 */

const GENTS = ["walk", "walk-b", "merry", "tipsy", "three"].map((n) => p(`pub/gents-${n}`));
// Pose numbers in GENTS.
const MERRY = 2;
const TIPSY = 3;

const pubCrawl: Film = {
  id: "pub-crawl",
  title: "The Christmas Pub Crawl",
  tagline: "Four fine gentlemen go from pub to pub down an old cobbled street, a little merrier each time. But where's Dan?",
  song: "/audio/painted/songs/pub-crawl.mp3",
  songTitle: "Pub to Pub (Where's Dan?)",
  score: "/audio/painted/pubcrawl.mp3",
  scoreTitle: "The Christmas Pub Crawl",
  backdrop: "#1e2238",
  greetingLead: 10,
  shots: [
    {
      // Sober and splendid, they stroll down the street of pubs and step in at the first.
      bg: p("pub/street"),
      aspect: PAN,
      dur: 16,
      fade: 1.6,
      snow: 0.2,
      cam: [
        { t: 0, x: 60, y: 45, s: 1 },
        { t: 4, x: 22, y: 62, s: 1.35 },
        { t: 16, x: 32, y: 62, s: 1.4 },
      ],
      glows: [
        { x: 6, y: 27, r: 3, color: WARM, mode: "flicker" },
        { x: 38.5, y: 43, r: 2.5, color: WARM, mode: "flicker" },
        { x: 57, y: 48, r: 2, color: WARM, mode: "flicker" },
        { x: 74, y: 55, r: 1.8, color: WARM, mode: "flicker" },
      ],
      actors: [
        {
          src: GENTS,
          w: 26,
          shadow: true,
          keys: [
            { t: 0, x: -16, y: 97 },
            { t: 1.5, x: -14, y: 97 },
            { t: 12.5, x: 30, y: 95, ease: "linear" },
            { t: 13.6, x: 33, y: 92, s: 0.92, o: 1 },
            { t: 14.6, x: 34.5, y: 88, s: 0.82, o: 0 },
          ],
          poses: [{ t: 1.5, cycle: [0, 1], fps: 2.5, until: 14.6 }],
          bob: [[0.8, 0.4, 1.5, 14.6]],
        },
      ],
    },
    {
      // The door swings open and out they come, rosy and laughing.
      bg: p("pub/door"),
      swaps: [{ src: p("pub/door-open"), at: 2.2, fade: 0.6 }],
      dur: 14,
      fade: 1.4,
      snow: 0.25,
      cam: [
        { t: 0, x: 50, y: 52, s: 1.15 },
        { t: 5, x: 55, y: 60, s: 1.1 },
        { t: 14, x: 66, y: 60, s: 1.2 },
      ],
      glows: [
        { x: 36, y: 31, r: 4, color: WARM, mode: "flicker" },
        { x: 62, y: 33, r: 4, color: WARM, mode: "flicker" },
        { x: 49, y: 55, r: 9, color: "rgba(255,190,110,0.35)", mode: "flicker", at: 2.4, fade: 0.6 },
      ],
      actors: [
        {
          src: GENTS,
          w: 40,
          shadow: true,
          keys: [
            { t: 0, x: 49, y: 86, s: 0.85, o: 0 },
            { t: 3, x: 49, y: 86, o: 0 },
            { t: 4, x: 52, y: 92, s: 0.95, o: 1 },
            { t: 6, x: 60, y: 99, s: 1 },
            { t: 14, x: 118, y: 100, ease: "linear" },
          ],
          poses: [{ t: 0, i: MERRY }],
          bob: [[1.2, 0.45, 4, 14]],
          sway: [2, 1.6],
        },
      ],
    },
    {
      // Arm in arm, swaying and singing down the next stretch of pubs.
      bg: p("pub/night"),
      dur: 14,
      fade: 1.4,
      snow: 0.35,
      cam: [
        { t: 0, x: 40, y: 58, s: 1.2 },
        { t: 14, x: 62, y: 60, s: 1.2 },
      ],
      glows: [
        { x: 19, y: 46, r: 3, color: WARM, mode: "flicker" },
        { x: 29, y: 48, r: 3, color: WARM, mode: "flicker" },
        { x: 85, y: 52, r: 3, color: WARM, mode: "flicker" },
      ],
      actors: [
        {
          src: GENTS,
          w: 34,
          shadow: true,
          origin: "50% 100%",
          keys: [
            { t: 0, x: -20, y: 98, r: 0 },
            { t: 2.5, x: 6, y: 96, r: 4 },
            { t: 5, x: 30, y: 99, r: -4 },
            { t: 7.5, x: 54, y: 95, r: 5 },
            { t: 10, x: 78, y: 99, r: -4 },
            { t: 12.5, x: 102, y: 96, r: 4 },
            { t: 14, x: 120, y: 98, r: 0 },
          ],
          poses: [{ t: 0, i: TIPSY }],
          bob: [[1.5, 0.6, 0, 14]],
        },
      ],
    },
    {
      // Last orders: only three stagger out. One, two, three... where's Dan?
      bg: p("pub/corner"),
      dur: 36,
      fade: 1.6,
      snow: 0.4,
      cam: [
        { t: 0, x: 30, y: 60, s: 1.6 },
        { t: 18.8, x: 32, y: 62, s: 1.6 },
        { t: 20.4, x: 76, y: 66, s: 1.7 },
        { t: 24.5, x: 76, y: 64, s: 1.6 },
        { t: 27.5, x: 50, y: 50, s: 1 },
      ],
      lead: [
        { t: 0, i: 0 },
        { t: 19, i: 1 },
        { t: 27, i: 0 },
      ],
      glows: [
        { x: 77.5, y: 30, r: 5, color: WARM, mode: "flicker" },
        { x: 77.5, y: 40, r: 14, color: "rgba(255,214,150,0.3)", mode: "pulse" },
        { x: 34.5, y: 58, r: 3, color: WARM, mode: "flicker" },
        { x: 18, y: 58, r: 12, color: "rgba(255,190,110,0.25)", mode: "flicker" },
      ],
      sparkles: [
        { x: 74, y: 72, at: 20.6, spread: 6, count: 18 },
        { x: 74, y: 70, at: 23.6, spread: 5, count: 16 },
      ],
      actors: [
        {
          src: GENTS,
          w: 34,
          shadow: true,
          keys: [
            { t: 0, x: 33, y: 86, s: 0.8, o: 0 },
            { t: 1.2, x: 33, y: 86, o: 0 },
            { t: 2.2, x: 34, y: 90, s: 0.88, o: 1, r: 0 },
            { t: 4, x: 36, y: 95, s: 0.95, r: -4 },
            { t: 5.6, x: 38, y: 98, s: 1, r: 3 },
            { t: 7, r: 0 },
          ],
          poses: [{ t: 0, i: 4 }],
          sway: [3, 2.2],
        },
        {
          src: [p("pub/dan-sleep"), p("pub/dan-wave")],
          w: 14,
          shadow: true,
          keys: [{ t: 0, x: 73, y: 95 }],
          poses: [{ t: 23.5, i: 1 }],
          sway: [2, 3],
        },
      ],
    },
  ],
};

export const FILMS_THREE = {
  "pub-crawl": pubCrawl,
};
