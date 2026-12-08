import type { Film } from "./types";
import type { PaintedCard } from "./films";
import { CARD, FAIRY, FIRE, p, PAN, twinkles, WARM } from "./paint";

/**
 * The second set of painted films and cards. Positions are % of each
 * painting; times are seconds into each shot.
 */

const BOY = ["run", "run-b", "sing"].map((n) => p(`carol/boy-${n}`));
const FOX = [p("letter/fox-run"), p("letter/fox-run-b")];
const MOUSE = [p("mice/mouse-run"), p("mice/mouse-run-b")];
const SNOW_LIGHT = "rgba(255,226,160,0.5)";

/* ------------------------------------------------------------------ */
/* The Carol Singers                                                   */
/* ------------------------------------------------------------------ */

const carolSingers: Film = {
  id: "carol-singers",
  title: "The Carol Singers",
  tagline: "Carol singers come through the village square, and a little boy runs out with his lantern to join them.",
  song: "/audio/painted/songs/carol-singers.mp3",
  songTitle: "Come and Sing",
  score: "/audio/painted/carol.mp3",
  scoreTitle: "The Carol Singers",
  backdrop: "#2b2438",
  greetingLead: 12,
  shots: [
    {
      bg: p("carol/square-pan"),
      aspect: PAN,
      dur: 15,
      fade: 1.6,
      snow: 0.35,
      cam: [
        { t: 0, x: 22, y: 45, s: 1 },
        { t: 7, x: 45, y: 60, s: 1.5 },
        { t: 15, x: 72, y: 55, s: 1.3 },
      ],
      glows: [
        { x: 7, y: 48, r: 4, color: WARM, mode: "flicker" },
        { x: 92, y: 50, r: 4, color: WARM, mode: "flicker" },
      ],
      actors: [
        {
          src: p("carol/carollers-walk"),
          w: 19,
          bob: [[0.8, 0.9, 0, 15]],
          keys: [
            { t: 0, x: 8, y: 90 },
            { t: 15, x: 70, y: 88, ease: "linear" },
          ],
        },
      ],
    },
    {
      bg: p("carol/bedroom"),
      dur: 13,
      fade: 1.6,
      cam: [
        { t: 0, x: 50, y: 50, s: 1 },
        { t: 6, x: 50, y: 42, s: 1.6 },
        { t: 13, x: 50, y: 45, s: 1.45 },
      ],
      glows: [
        { x: 16.5, y: 13, r: 6, color: FIRE, mode: "flicker" },
        { x: 50, y: 30, r: 16, color: "rgba(170,200,255,0.18)", mode: "pulse" },
      ],
      actors: [
        {
          src: [p("carol/boy-window"), p("carol/boy-turn")],
          w: 8,
          keys: [
            { t: 0, x: 50, y: 69 },
            { t: 5.6, x: 50, y: 69 },
            { t: 6.2, x: 50.5, y: 68 },
            { t: 6.5, x: 50.5, y: 69 },
          ],
          poses: [{ t: 6, i: 1 }],
          sway: [1.5, 2],
        },
      ],
    },
    {
      bg: p("carol/house"),
      swaps: [{ src: p("carol/house-open"), at: 3, fade: 1 }],
      dur: 12,
      fade: 1.4,
      snow: 0.35,
      cam: [
        { t: 0, x: 38, y: 55, s: 1.4 },
        { t: 5, x: 42, y: 60, s: 1.3 },
        { t: 12, x: 65, y: 60, s: 1.15 },
      ],
      glows: [
        { x: 52.5, y: 40, r: 6, color: WARM, mode: "flicker" },
        { x: 17, y: 42, r: 9, color: "rgba(255,196,110,0.3)", mode: "flicker" },
      ],
      actors: [
        {
          src: BOY,
          w: 11,
          shadow: true,
          keys: [
            { t: 0, x: 37, y: 82, o: 0, s: 0.9 },
            { t: 4.2, x: 37, y: 82, o: 0 },
            { t: 4.8, x: 38, y: 84, o: 1 },
            { t: 7, x: 50, y: 95, s: 1, ease: "linear" },
            { t: 12, x: 92, y: 97, ease: "linear" },
          ],
          poses: [{ t: 4.2, cycle: [0, 1], fps: 6, until: 12 }],
          bob: [[2, 0.33, 4.8, 12]],
        },
      ],
    },
    {
      bg: p("carol/square"),
      swaps: [{ src: p("carol/square-lit"), at: 8.6, fade: 2 }],
      dur: 30,
      fade: 1.6,
      snow: 0.4,
      cam: [
        { t: 0, x: 55, y: 70, s: 1.5 },
        { t: 6, x: 45, y: 65, s: 1.35 },
        { t: 11, x: 50, y: 50, s: 1 },
        { t: 30, x: 50, y: 52, s: 1.05 },
      ],
      lead: [
        { t: 0, i: 1 },
        { t: 7, i: 0 },
      ],
      glows: [
        { x: 50, y: 45, r: 22, color: "rgba(255,214,140,0.35)", mode: "pulse", at: 8.6, fade: 2 },
        ...twinkles([[45, 30], [52, 38], [42, 50], [56, 48], [48, 60], [58, 62], [40, 64], [50, 22]], 1.1, FAIRY, 9),
        { x: 92, y: 45, r: 5, color: SNOW_LIGHT, mode: "flicker" },
        { x: 4, y: 48, r: 5, color: SNOW_LIGHT, mode: "flicker" },
      ],
      sparkles: [
        { x: 50, y: 40, at: 8.6, spread: 10, count: 28 },
        { x: 50, y: 15, at: 9.4, spread: 4, count: 14 },
      ],
      actors: [
        {
          src: p("carol/carollers-sing"),
          w: 26,
          sway: [1, 2.6],
          keys: [{ t: 0, x: 27, y: 94 }],
        },
        {
          src: BOY,
          w: 10,
          shadow: true,
          keys: [
            { t: 0, x: 108, y: 97, f: -1 },
            { t: 1, x: 104, y: 97 },
            { t: 5, x: 66, y: 95, ease: "ease-out" },
          ],
          poses: [
            { t: 0, cycle: [0, 1], fps: 6, until: 5 },
            { t: 5.2, i: 2 },
          ],
          bob: [[2, 0.33, 1, 5]],
          sway: [1.2, 2.6],
        },
      ],
    },
  ],
};

/* ------------------------------------------------------------------ */
/* The Runaway Letter                                                  */
/* ------------------------------------------------------------------ */

const runawayLetter: Film = {
  id: "runaway-letter",
  title: "The Runaway Letter",
  tagline: "A letter to Father Christmas blows away, and a fox cub chases it all the way to the postbox.",
  song: "/audio/painted/songs/runaway-letter.mp3",
  songTitle: "Off You Go, Little Letter",
  score: "/audio/painted/letter.mp3",
  scoreTitle: "The Runaway Letter",
  backdrop: "#26304a",
  greetingLead: 11,
  shots: [
    {
      bg: p("letter/lane"),
      dur: 15,
      fade: 1.6,
      snow: 0.15,
      cam: [
        { t: 0, x: 50, y: 50, s: 1 },
        { t: 6, x: 62, y: 62, s: 1.5 },
        { t: 9, x: 62, y: 55, s: 1.4 },
        { t: 15, x: 40, y: 35, s: 1.2 },
      ],
      lead: [
        { t: 0, i: 0 },
        { t: 8.5, i: 1 },
      ],
      actors: [
        {
          src: [p("letter/girl"), p("letter/girl-oh")],
          w: 15,
          shadow: true,
          keys: [
            { t: 0, x: 30, y: 97 },
            { t: 7, x: 66, y: 93, ease: "ease-out" },
          ],
          poses: [{ t: 8, i: 1 }],
          bob: [[1.2, 0.5, 0, 7]],
        },
        {
          src: p("letter/envelope"),
          w: 4,
          keys: [
            { t: 0, x: 72, y: 70, o: 0 },
            { t: 7.95, x: 72, y: 70, o: 0 },
            { t: 8, x: 72.5, y: 69.5, o: 1, r: 0 },
            { t: 9, x: 66, y: 52, r: -40, ease: "ease-out" },
            { t: 10.5, x: 55, y: 44, r: 20 },
            { t: 12.5, x: 35, y: 28, r: -30 },
            { t: 15, x: -8, y: 18, r: 40, ease: "ease-in" },
          ],
        },
      ],
    },
    {
      bg: p("letter/fields"),
      aspect: PAN,
      dur: 14,
      fade: 1.4,
      snow: 0.15,
      rays: 0.4,
      cam: [
        { t: 0, x: 15, y: 50, s: 1.2 },
        { t: 14, x: 85, y: 55, s: 1.25, ease: "linear" },
      ],
      lead: [
        { t: 0, i: 0 },
        { t: 3, i: 1 },
      ],
      actors: [
        {
          src: p("letter/envelope"),
          w: 2.6,
          keys: [
            { t: 0, x: 5, y: 30, r: 0 },
            { t: 2, x: 15, y: 38, r: 30 },
            { t: 4, x: 28, y: 32, r: -20 },
            { t: 6, x: 40, y: 45, r: 25 },
            { t: 8, x: 52, y: 55, r: -15 },
            { t: 9.8, x: 62, y: 74, r: 10 },
            { t: 10, o: 1 },
            { t: 10.1, o: 0 },
          ],
        },
        {
          src: [...FOX, p("letter/fox-letter")],
          w: 9,
          shadow: true,
          keys: [
            { t: 0, x: -6, y: 86 },
            { t: 2, x: -4, y: 86 },
            { t: 10, x: 61, y: 82, ease: "linear" },
            { t: 14, x: 95, y: 84, ease: "linear" },
          ],
          poses: [
            { t: 2, cycle: [0, 1], fps: 6, until: 10 },
            { t: 10, i: 2 },
          ],
          bob: [[3, 0.33, 2, 14]],
        },
      ],
    },
    {
      bg: p("letter/hedge"),
      dur: 12,
      fade: 1.4,
      snow: 0.2,
      cam: [
        { t: 0, x: 35, y: 62, s: 1.4 },
        { t: 12, x: 65, y: 58, s: 1.3 },
      ],
      actors: [
        {
          src: p("letter/fox-letter"),
          w: 15,
          shadow: true,
          keys: [
            { t: 0, x: -10, y: 92 },
            { t: 4.5, x: 44, y: 88, ease: "linear" },
            { t: 5.6, x: 56, y: 70, r: -12, ease: "ease-out" },
            { t: 6.6, x: 68, y: 84, r: 8, ease: "ease-in" },
            { t: 7, r: 0 },
            { t: 12, x: 112, y: 90, ease: "linear" },
          ],
          bob: [
            [3, 0.4, 0, 4.5],
            [3, 0.4, 7, 12],
          ],
        },
      ],
    },
    {
      bg: p("letter/lane-night"),
      dur: 26,
      fade: 1.6,
      snow: 0.25,
      cam: [
        { t: 0, x: 55, y: 60, s: 1.25 },
        { t: 6, x: 78, y: 62, s: 1.6 },
        { t: 11, x: 75, y: 35, s: 1.3 },
        { t: 15, x: 50, y: 50, s: 1 },
      ],
      lead: [
        { t: 0, i: 0 },
        { t: 6, i: 1 },
        { t: 9, i: 2 },
        { t: 13, i: 1 },
      ],
      glows: [
        { x: 76.5, y: 26, r: 6, color: WARM, mode: "flicker" },
        { x: 13, y: 26, r: 4, color: WARM, mode: "flicker" },
        { x: 13, y: 49, r: 5, color: WARM, mode: "flicker" },
        { x: 28, y: 50, r: 4, color: WARM, mode: "flicker" },
        { x: 86, y: 30, r: 10, color: "rgba(255,226,160,0.5)", mode: "pulse", at: 9, fade: 1.5 },
      ],
      sparkles: [
        { x: 86, y: 55, at: 8.8, spread: 2, count: 14 },
        { x: 84, y: 36, at: 9.6, spread: 3, count: 14 },
        { x: 78, y: 16, at: 10.4, spread: 4, count: 16 },
        { x: 70, y: 6, at: 11.2, spread: 5, count: 16, color: "#ffffff" },
      ],
      actors: [
        {
          src: p("letter/fox-letter"),
          w: 14,
          shadow: true,
          keys: [
            { t: 0, x: 30, y: 98 },
            { t: 5.8, x: 76, y: 92, ease: "ease-out" },
            { t: 5.9, o: 1 },
            { t: 6.1, o: 0 },
          ],
          bob: [[3, 0.4, 0, 5.8]],
        },
        {
          src: [p("letter/fox-post"), p("letter/fox-sit")],
          w: 9,
          keys: [
            { t: 0, x: 80, y: 92, o: 0 },
            { t: 5.9, o: 0 },
            { t: 6.1, o: 1 },
          ],
          poses: [{ t: 7.2, i: 1 }],
          sway: [1.5, 2.4],
        },
        {
          src: p("letter/envelope"),
          w: 2.6,
          keys: [
            { t: 0, x: 84, y: 64, o: 0, r: -20 },
            { t: 7, o: 0 },
            { t: 7.2, o: 1 },
            { t: 8.4, x: 86, y: 56.5, r: 0, s: 0.9 },
            { t: 8.8, x: 86, y: 56, s: 0.4, o: 0 },
          ],
        },
      ],
    },
  ],
};

/* ------------------------------------------------------------------ */
/* The Lighthouse Keeper                                               */
/* ------------------------------------------------------------------ */

const lighthouse: Film = {
  id: "lighthouse",
  title: "The Lighthouse Keeper's Christmas",
  tagline: "An old keeper lights the great lamp so a little fishing boat finds its way home for Christmas.",
  song: "/audio/painted/songs/lighthouse.mp3",
  songTitle: "Light the Way Home",
  score: "/audio/painted/light.mp3",
  scoreTitle: "The Lighthouse Keeper's Christmas",
  backdrop: "#1c2440",
  greetingLead: 11,
  shots: [
    {
      bg: p("light/coast"),
      aspect: PAN,
      dur: 14,
      fade: 1.6,
      snow: 0.25,
      cam: [
        { t: 0, x: 82, y: 62, s: 1.6 },
        { t: 4, x: 80, y: 58, s: 1.5 },
        { t: 12, x: 22, y: 38, s: 1.3 },
        { t: 14, x: 21, y: 32, s: 1.5 },
      ],
      lead: [
        { t: 0, i: 0 },
        { t: 5, i: 1 },
      ],
      glows: [{ x: 12.5, y: 50, r: 2, color: WARM, mode: "flicker" }, { x: 23, y: 9, r: 3, color: WARM, mode: "pulse" }],
      actors: [
        {
          src: p("light/boat"),
          w: 5,
          origin: "50% 80%",
          sway: [4, 2.2],
          keys: [
            { t: 0, x: 84, y: 70 },
            { t: 14, x: 78, y: 69, ease: "linear" },
          ],
        },
        // A marker for the camera to follow towards the lighthouse.
        {
          src: p("light/boat"),
          w: 0.1,
          keys: [
            { t: 0, x: 80, y: 40, o: 0 },
            { t: 12, x: 22, y: 30, o: 0 },
          ],
        },
      ],
    },
    {
      bg: p("light/lamproom"),
      swaps: [{ src: p("light/lamproom-lit"), at: 8, fade: 1.5 }],
      dur: 14,
      fade: 1.4,
      cam: [
        { t: 0, x: 60, y: 60, s: 1.4 },
        { t: 6, x: 50, y: 50, s: 1.2 },
        { t: 9, x: 40, y: 40, s: 1.3 },
        { t: 14, x: 50, y: 50, s: 1 },
      ],
      lead: [
        { t: 0, i: 0 },
        { t: 8, i: 2 },
      ],
      glows: [
        { x: 38, y: 30, r: 24, color: "rgba(255,220,140,0.55)", mode: "pulse", at: 8, fade: 1.5 },
        { x: 15, y: 30, r: 6, color: "rgba(255,180,90,0.3)", mode: "flicker" },
      ],
      sparkles: [{ x: 38, y: 28, at: 8.2, spread: 8, count: 24 }],
      actors: [
        {
          src: [p("light/keeper-wreath"), p("light/keeper-light")],
          w: 16,
          shadow: true,
          keys: [
            { t: 0, x: 74, y: 100, f: -1 },
            { t: 4, x: 66, y: 99 },
          ],
          poses: [{ t: 5.5, i: 1 }],
          bob: [[1, 0.6, 0, 4]],
        },
        {
          src: p("light/cat"),
          w: 7,
          sway: [2, 2.8],
          keys: [{ t: 0, x: 14, y: 92 }],
        },
        // The lamp itself, for the camera on a phone.
        {
          src: p("light/cat"),
          w: 0.1,
          keys: [{ t: 0, x: 38, y: 40, o: 0 }],
        },
      ],
    },
    {
      bg: p("light/sea"),
      aspect: PAN,
      dur: 13,
      fade: 1.4,
      snow: 0.3,
      cam: [
        { t: 0, x: 20, y: 40, s: 1.2 },
        { t: 4, x: 60, y: 60, s: 1.3 },
        { t: 13, x: 40, y: 60, s: 1.2 },
      ],
      glows: [{ x: 12.5, y: 25, r: 6, color: "rgba(255,226,150,0.55)", mode: "pulse" }],
      actors: [
        {
          src: p("light/boat"),
          w: 6.5,
          origin: "50% 80%",
          sway: [5, 2],
          keys: [
            { t: 0, x: 92, y: 82, f: -1 },
            { t: 13, x: 42, y: 78, ease: "linear" },
          ],
        },
      ],
    },
    {
      bg: p("light/harbour"),
      dur: 26,
      fade: 1.6,
      snow: 0.3,
      cam: [
        { t: 0, x: 40, y: 60, s: 1.3 },
        { t: 9, x: 50, y: 60, s: 1.3 },
        { t: 15, x: 50, y: 50, s: 1 },
      ],
      lead: [
        { t: 0, i: 0 },
        { t: 9, i: 1 },
      ],
      glows: [
        { x: 91, y: 32, r: 5, color: WARM, mode: "flicker" },
        { x: 58.5, y: 46, r: 3, color: WARM, mode: "flicker" },
        { x: 41, y: 48, r: 3, color: WARM, mode: "flicker" },
        { x: 10.5, y: 38, r: 4, color: "rgba(255,226,150,0.5)", mode: "pulse" },
        ...twinkles([[64, 42], [66, 45], [71, 42], [75, 44], [79, 41], [70, 36], [69, 52], [74, 50]], 1, FAIRY),
      ],
      sparkles: [{ x: 69, y: 30, at: 10, spread: 6, count: 18 }],
      actors: [
        {
          src: p("light/boat"),
          w: 14,
          origin: "50% 80%",
          sway: [3, 2.4],
          keys: [
            { t: 0, x: -10, y: 92 },
            { t: 9, x: 36, y: 86, ease: "ease-out" },
          ],
        },
        {
          src: p("light/family"),
          w: 11,
          sway: [1, 1.4],
          keys: [{ t: 0, x: 62, y: 67 }],
        },
      ],
    },
  ],
};

/* ------------------------------------------------------------------ */
/* The Gingerbread Mice                                                */
/* ------------------------------------------------------------------ */

const gingerbreadMice: Film = {
  id: "gingerbread-mice",
  title: "The Gingerbread Mice",
  tagline: "When the baker has gone home, the mice creep out to finish the gingerbread house.",
  song: "/audio/painted/songs/gingerbread-mice.mp3",
  songTitle: "Sweet Dreams on Christmas Eve",
  score: "/audio/painted/mice.mp3",
  scoreTitle: "The Gingerbread Mice",
  backdrop: "#2d2026",
  greetingLead: 12,
  shots: [
    {
      bg: p("mice/street"),
      dur: 13,
      fade: 1.6,
      snow: 0.35,
      cam: [
        { t: 0, x: 50, y: 50, s: 1 },
        { t: 5, x: 45, y: 70, s: 1.6 },
        { t: 13, x: 62, y: 72, s: 2 },
      ],
      glows: [
        { x: 85, y: 13, r: 6, color: WARM, mode: "flicker" },
        { x: 30, y: 48, r: 18, color: "rgba(255,190,110,0.25)", mode: "flicker" },
      ],
      actors: [
        {
          src: MOUSE,
          w: 8,
          shadow: true,
          keys: [
            { t: 0, x: -6, y: 95 },
            { t: 3, x: -4, y: 95 },
            { t: 8, x: 40, y: 90, ease: "linear" },
            { t: 9.5, x: 40, y: 90 },
            { t: 12, x: 63, y: 88, ease: "linear" },
            { t: 12.4, x: 64, y: 88, s: 0.6, o: 0 },
          ],
          poses: [
            { t: 3, cycle: [0, 1], fps: 8, until: 8 },
            { t: 9.5, cycle: [0, 1], fps: 8, until: 12.4 },
          ],
          bob: [
            [4, 0.25, 3, 8],
            [4, 0.25, 9.5, 12.4],
          ],
        },
      ],
    },
    {
      bg: p("mice/counter"),
      swaps: [{ src: p("mice/counter-decorated"), at: 14, fade: 2.5 }],
      dur: 30,
      fade: 1.6,
      cam: [
        { t: 0, x: 50, y: 55, s: 1.2 },
        { t: 8, x: 52, y: 55, s: 1.6 },
        { t: 13, x: 52, y: 50, s: 1.8 },
        { t: 20, x: 52, y: 52, s: 1.3 },
        { t: 30, x: 50, y: 50, s: 1.1 },
      ],
      lead: [
        { t: 0, i: 0 },
        { t: 6, i: 1 },
        { t: 10, i: 2 },
      ],
      glows: [
        { x: 86, y: 45, r: 10, color: FIRE, mode: "flicker" },
        { x: 52, y: 52, r: 8, color: "rgba(255,190,90,0.55)", mode: "flicker", at: 16, fade: 2 },
        ...twinkles([[45, 36], [59, 36], [52, 26], [41, 62], [63, 62]], 0.8, FAIRY, 16.5),
      ],
      sparkles: [
        { x: 52, y: 40, at: 13, spread: 8, count: 24 },
        { x: 52, y: 52, at: 16, spread: 3, count: 12 },
      ],
      actors: [
        {
          src: p("mice/mouse-sweet"),
          w: 9,
          shadow: true,
          keys: [
            { t: 0, x: 10, y: 74, o: 0 },
            { t: 1, x: 13, y: 74, o: 1 },
            { t: 6, x: 34, y: 77, ease: "ease-out" },
            { t: 11, x: 34, y: 77 },
            { t: 11.4, x: 35, y: 75 },
            { t: 11.8, x: 35, y: 77 },
          ],
          bob: [[3, 0.3, 1, 6]],
          sway: [2, 1.6],
        },
        {
          src: p("mice/mouse-icing"),
          w: 9.5,
          shadow: true,
          keys: [
            { t: 0, x: 104, y: 76, f: -1 },
            { t: 4, x: 104, y: 76 },
            { t: 9, x: 69, y: 77, ease: "ease-out" },
            { t: 12, x: 69, y: 77, r: 0 },
            { t: 12.4, r: -6 },
            { t: 12.8, r: 4 },
            { t: 13.2, r: -4 },
            { t: 13.6, r: 0 },
          ],
          bob: [[3, 0.3, 4, 9]],
        },
        // The gingerbread house, for the camera on a phone.
        {
          src: p("mice/mouse-sweet"),
          w: 0.1,
          keys: [{ t: 0, x: 52, y: 60, o: 0 }],
        },
      ],
    },
    {
      bg: p("mice/counter-decorated"),
      dur: 22,
      fade: 2,
      snow: 0,
      cam: [
        { t: 0, x: 60, y: 62, s: 1.7 },
        { t: 8, x: 58, y: 58, s: 1.5 },
        { t: 22, x: 50, y: 50, s: 1.05 },
      ],
      glows: [
        { x: 86, y: 45, r: 10, color: FIRE, mode: "flicker" },
        { x: 52, y: 52, r: 8, color: "rgba(255,190,90,0.55)", mode: "flicker" },
        ...twinkles([[45, 36], [59, 36], [52, 26], [41, 62], [63, 62]], 0.8, FAIRY),
      ],
      actors: [
        {
          src: p("mice/mice-sleep"),
          w: 13,
          sway: [1, 3.5],
          keys: [{ t: 0, x: 75, y: 80 }],
        },
      ],
    },
  ],
};

export const FILMS_TWO = {
  "carol-singers": carolSingers,
  "runaway-letter": runawayLetter,
  lighthouse,
  "gingerbread-mice": gingerbreadMice,
};

/* ------------------------------------------------------------------ */
/* Painted cards, set two                                              */
/* ------------------------------------------------------------------ */

const HEART = "#ff9db5";

export const CARDS_TWO = {
  "mistletoe-mice": {
    score: "/audio/painted/mistletoe.mp3",
    scoreTitle: "Under the Mistletoe",
    titleAt: 11,
    shot: {
      bg: p("cards2/mistletoe"),
      aspect: CARD,
      dur: 40,
      fade: 0.01,
      cam: [
        { t: 0, x: 50, y: 38, s: 1.35 },
        { t: 9, x: 50, y: 36, s: 1.45 },
        { t: 14, x: 50, y: 50, s: 1 },
      ],
      glows: [
        { x: 8.5, y: 19, r: 5, color: FIRE, mode: "flicker" },
        { x: 91, y: 19, r: 5, color: FIRE, mode: "flicker" },
        { x: 50, y: 84, r: 30, color: FIRE, mode: "flicker" },
        { x: 50, y: 30, r: 14, color: "rgba(255,190,200,0.35)", mode: "pulse", at: 8.5, fade: 1.5 },
      ],
      sparkles: [
        { x: 50, y: 34, at: 8.5, spread: 4, count: 14, color: HEART },
        { x: 50, y: 22, at: 9.4, spread: 6, count: 12, color: HEART },
      ],
      actors: [
        {
          src: p("cards2/mouse-boy"),
          w: 18,
          keys: [
            { t: 0, x: -10, y: 46 },
            { t: 1, x: -8, y: 46 },
            { t: 7.5, x: 40, y: 46, ease: "ease-out" },
            { t: 8, o: 1 },
            { t: 8.6, o: 0 },
          ],
          bob: [[1.5, 0.5, 1, 7.5]],
        },
        {
          src: p("cards2/mouse-girl"),
          w: 20,
          keys: [
            { t: 0, x: 110, y: 46 },
            { t: 1.5, x: 108, y: 46 },
            { t: 7.5, x: 60, y: 46, ease: "ease-out" },
            { t: 8, o: 1 },
            { t: 8.6, o: 0 },
          ],
          bob: [[1.5, 0.5, 1.5, 7.5]],
        },
        {
          src: p("cards2/mice-kiss"),
          w: 27,
          sway: [1, 3],
          keys: [
            { t: 0, x: 50, y: 46, o: 0 },
            { t: 8, o: 0 },
            { t: 8.6, o: 1 },
          ],
        },
      ],
    },
  },
  "stable-star": {
    score: "/audio/painted/stable.mp3",
    scoreTitle: "The Stable Star",
    titleAt: 10,
    titleColor: "#fff6e0",
    shot: {
      bg: p("cards2/stable"),
      aspect: CARD,
      dur: 40,
      fade: 0.01,
      snow: 0.2,
      cam: [
        { t: 0, x: 50, y: 78, s: 1.4 },
        { t: 6, x: 70, y: 20, s: 1.3 },
        { t: 11, x: 50, y: 50, s: 1 },
      ],
      glows: [
        { x: 81, y: 8, r: 10, color: "rgba(255,244,210,0.55)", mode: "pulse" },
        { x: 80, y: 61, r: 6, color: WARM, mode: "flicker" },
        { x: 80, y: 72, r: 16, color: "rgba(255,190,90,0.3)", mode: "flicker" },
        ...twinkles([[10, 6], [24, 14], [38, 4], [52, 12], [64, 22], [18, 30], [44, 26], [92, 30], [6, 40]], 0.6, "rgba(255,255,240,0.95)"),
      ],
      sparkles: [
        { x: 81, y: 8, at: 6.5, spread: 3, count: 16, color: "#ffffff" },
        { x: 81, y: 8, at: 20, spread: 3, count: 14, color: "#ffffff" },
      ],
      actors: [
        {
          src: p("cards2/lamb"),
          w: 17,
          shadow: true,
          keys: [
            { t: 0, x: -12, y: 90 },
            { t: 1, x: -10, y: 90 },
            { t: 5, x: 30, y: 89, ease: "ease-out" },
            { t: 5.4, x: 30, y: 87 },
            { t: 5.8, x: 30, y: 89 },
          ],
          bob: [[2, 0.4, 1, 5]],
        },
        {
          src: p("cards2/donkey"),
          w: 26,
          shadow: true,
          sway: [0.8, 3],
          keys: [{ t: 0, x: 64, y: 93 }],
        },
      ],
    },
  },
  "snow-squirrel": {
    score: "/audio/painted/squirrel.mp3",
    scoreTitle: "A Hat for the Snowman",
    titleAt: 10,
    shot: {
      bg: p("cards2/squirrel"),
      aspect: CARD,
      dur: 40,
      fade: 0.01,
      snow: 0.2,
      rays: 0.4,
      cam: [
        { t: 0, x: 40, y: 80, s: 1.4 },
        { t: 7, x: 55, y: 76, s: 1.5 },
        { t: 13, x: 50, y: 50, s: 1 },
      ],
      glows: [{ x: 15, y: 34, r: 8, color: "rgba(255,200,120,0.35)", mode: "flicker" }],
      sparkles: [{ x: 62, y: 66, at: 9.3, spread: 4, count: 18 }],
      actors: [
        {
          src: p("cards2/snowman"),
          w: 28,
          keys: [{ t: 0, x: 62, y: 89 }],
        },
        {
          src: [p("cards2/squirrel-hat"), p("cards2/squirrel-sit")],
          w: 17,
          shadow: true,
          keys: [
            { t: 0, x: -12, y: 92 },
            { t: 1, x: -10, y: 92 },
            { t: 7, x: 40, y: 91, ease: "ease-out" },
            { t: 7.8, f: 1 },
            { t: 8.2, f: -1 },
          ],
          poses: [{ t: 8, i: 1 }],
          bob: [[5, 0.5, 1, 7]],
          sway: [1.5, 2],
        },
        {
          src: p("cards2/acorn"),
          w: 8,
          keys: [
            { t: 0, x: 45, y: 84, o: 0, r: -20 },
            { t: 7.9, o: 0 },
            { t: 8, o: 1 },
            { t: 8.6, x: 56, y: 60, r: -10, ease: "ease-out" },
            { t: 9.2, x: 62, y: 67.5, r: 0, ease: "ease-in" },
            { t: 9.5, y: 67 },
            { t: 9.8, y: 67.5 },
          ],
        },
      ],
    },
  },
  "wren-wreath": {
    score: "/audio/painted/wren.mp3",
    scoreTitle: "The Wren and the Wreath",
    titleAt: 11,
    shot: {
      bg: p("cards2/wren"),
      aspect: CARD,
      dur: 40,
      fade: 0.01,
      snow: 0.25,
      cam: [
        { t: 0, x: 60, y: 30, s: 1.4 },
        { t: 9, x: 55, y: 28, s: 1.6 },
        { t: 14, x: 50, y: 50, s: 1 },
      ],
      glows: [
        { x: 8, y: 38, r: 10, color: "rgba(255,200,120,0.35)", mode: "flicker" },
        { x: 87, y: 23, r: 7, color: WARM, mode: "flicker", at: 9.5, fade: 1.5 },
        { x: 87, y: 23, r: 16, color: "rgba(255,200,120,0.25)", mode: "flicker", at: 9.5, fade: 2 },
      ],
      sparkles: [
        { x: 58, y: 37, at: 8.2, spread: 3, count: 14 },
        { x: 87, y: 23, at: 9.6, spread: 3, count: 14 },
      ],
      actors: [
        {
          src: p("cards2/berry"),
          w: 8,
          keys: [
            { t: 0, x: 58, y: 39, o: 0, s: 0.6 },
            { t: 8, o: 0 },
            { t: 8.3, o: 1, s: 1 },
          ],
        },
        {
          src: [p("cards2/wren-fly"), p("cards2/wren-fly-b"), p("cards2/wren-berry"), p("cards2/wren-sing")],
          w: 12,
          keys: [
            { t: 0, x: 112, y: 6 },
            { t: 1, x: 108, y: 8 },
            { t: 4, x: 80, y: 14 },
            { t: 6, x: 63, y: 26, ease: "ease-out" },
            { t: 7.4, x: 63, y: 26 },
            { t: 7.8, x: 61, y: 33 },
            { t: 8.1, x: 61, y: 33 },
            { t: 8.6, x: 63, y: 26 },
          ],
          poses: [
            { t: 0, cycle: [0, 1], fps: 8, until: 6 },
            { t: 6, i: 2 },
            { t: 8.2, i: 3 },
          ],
          bob: [[6, 0.5, 1, 6]],
          sway: [3, 1.2],
        },
      ],
    },
  },
} satisfies Record<string, PaintedCard>;
