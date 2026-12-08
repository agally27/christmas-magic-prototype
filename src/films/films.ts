import type { Film, Glow, Shot } from "./types";

/**
 * The painted films: original storybook stories, hand-painted backgrounds
 * with cut-out characters, each with its own orchestral score. Positions
 * are % of each painting; times are seconds into each shot.
 */

const p = (name: string) => `/painted/${name}.webp`;
const PAN = 2688 / 1152;

const WARM = "rgba(255,196,110,0.55)";
const FIRE = "rgba(255,140,50,0.5)";
const FAIRY = "rgba(255,232,170,0.95)";

/** Little lights that twinkle out of step, e.g. on a tree or a string of bulbs. */
function twinkles(points: [number, number][], r = 1.1, color = FAIRY, at?: number): Glow[] {
  return points.map(([x, y]) => ({ x, y, r, color, mode: "twinkle", o: 0.9, at, fade: at ? 1.5 : undefined }));
}

const ROBIN = [p("robin/perch"), p("robin/fly-up"), p("robin/fly-down")];
const PUPPY = ["puppy-a", "puppy-b", "puppy-mitten", "puppy-mitten-b", "puppy-sniff", "puppy-sit", "puppy-sleep"].map((n) => p(`mitten/${n}`));
// Pose numbers in PUPPY.
const WALK = [0, 1];
const CARRY = [2, 3];
const SNIFF = 4;
const SIT = 5;
const SLEEP = 6;

/* ------------------------------------------------------------------ */
/* The Robin's Way Home                                                */
/* ------------------------------------------------------------------ */

const robinsWay: Film = {
  id: "robins-way",
  title: "The Robin's Way Home",
  tagline: "A little robin flies from the dawn woods, over the rooftops and in through a cottage window.",
  song: "/audio/painted/songs/robins-way.mp3",
  songTitle: "Fly Home, Little Robin",
  score: "/audio/painted/robin.mp3",
  scoreTitle: "The Robin's Way Home",
  backdrop: "#2a1d2a",
  greetingLead: 10,
  shots: [
    {
      bg: p("robin/wood"),
      dur: 14,
      fade: 1.6,
      snow: 0.2,
      rays: 0.55,
      cam: [
        { t: 0, x: 50, y: 50, s: 1 },
        { t: 5, x: 37, y: 47, s: 1.75 },
        { t: 8.5, x: 40, y: 44, s: 1.7 },
        { t: 14, x: 62, y: 34, s: 1.3 },
      ],
      glows: [{ x: 62, y: 30, r: 16, color: "rgba(255,214,150,0.6)", mode: "pulse" }],
      actors: [
        {
          src: ROBIN,
          w: 4.6,
          sway: [2, 1.4],
          keys: [
            { t: 0, x: 37.5, y: 50.8 },
            { t: 3.8, x: 37.5, y: 50.8 },
            { t: 4.05, x: 38.6, y: 49.4 },
            { t: 4.3, x: 39.6, y: 50.4 },
            { t: 6.6, x: 39.6, y: 50.4 },
            { t: 7.4, x: 43, y: 45, ease: "ease-in" },
            { t: 9.4, x: 58, y: 30 },
            { t: 11.5, x: 80, y: 12 },
            { t: 13, x: 100, y: -6, ease: "linear" },
          ],
          poses: [{ t: 6.6, cycle: [1, 2], fps: 9, until: 14 }],
        },
      ],
    },
    {
      bg: p("robin/rooftops"),
      aspect: PAN,
      dur: 14,
      fade: 1.6,
      snow: 0.25,
      cam: [
        { t: 0, x: 28, y: 50, s: 1.08 },
        { t: 14, x: 72, y: 50, s: 1.08 },
      ],
      glows: [
        { x: 12, y: 74, r: 4, color: WARM, mode: "pulse" },
        { x: 44, y: 81, r: 3, color: WARM, mode: "pulse" },
        { x: 81, y: 85, r: 4, color: WARM, mode: "pulse" },
        ...twinkles([[35, 58], [44, 61], [52, 66], [60, 70], [64, 74], [73, 59]], 0.8, "rgba(255,210,140,0.9)"),
      ],
      actors: [
        {
          src: ROBIN,
          w: 2.4,
          bob: [[10, 0.9, 0, 14]],
          keys: [
            { t: 0.6, x: 6, y: 30 },
            { t: 4, x: 28, y: 34 },
            { t: 7, x: 49, y: 24 },
            { t: 10, x: 69, y: 31 },
            { t: 13.6, x: 94, y: 24 },
          ],
          poses: [{ t: 0, cycle: [1, 2], fps: 8, until: 14 }],
        },
      ],
    },
    {
      bg: p("robin/window"),
      dur: 12,
      fade: 1.4,
      snow: 0.55,
      cam: [
        { t: 0, x: 50, y: 52, s: 1.05 },
        { t: 12, x: 46, y: 56, s: 1.3 },
      ],
      glows: [{ x: 46, y: 30, r: 24, color: "rgba(255,190,100,0.4)", mode: "pulse" }, ...twinkles([[52, 28], [57, 40], [60, 33], [55, 50], [62, 48]], 0.9)],
      actors: [
        {
          src: ROBIN,
          w: 7,
          sway: [2, 1.3],
          keys: [
            { t: 0, x: -6, y: 18 },
            { t: 3, x: 40, y: 66.5, ease: "ease-out" },
            { t: 5.4, x: 40, y: 66.5 },
            { t: 5.7, x: 44, y: 64.6 },
            { t: 6, x: 47, y: 66.5 },
            { t: 8.6, x: 47, y: 66.5 },
            { t: 9.2, x: 52, y: 60, ease: "ease-in" },
            { t: 11.6, x: 106, y: 26 },
          ],
          poses: [
            { t: 0, cycle: [1, 2], fps: 9, until: 3 },
            { t: 3, i: 0 },
            { t: 8.6, cycle: [1, 2], fps: 9, until: 12 },
          ],
        },
      ],
    },
    {
      bg: p("robin/parlour-star"),
      dur: 26,
      fade: 1.6,
      cam: [
        { t: 0, x: 15, y: 18, s: 2.1 },
        { t: 2.4, x: 17, y: 20, s: 2.1 },
        { t: 7, x: 80, y: 34, s: 1.8 },
        { t: 10.5, x: 82, y: 30, s: 1.8 },
        { t: 15.5, x: 52, y: 50, s: 1 },
      ],
      glows: [
        { x: 17, y: 72, r: 13, color: FIRE, mode: "flicker" },
        { x: 61, y: 44, r: 8, color: "rgba(255,214,150,0.5)", mode: "pulse" },
        { x: 11, y: 33, r: 2, color: WARM, mode: "flicker" },
        { x: 30, y: 33, r: 2, color: WARM, mode: "flicker" },
        ...twinkles([[83, 21], [89, 26], [78, 36], [93, 44], [85, 53], [76, 62], [95, 61], [88, 70], [81, 47], [91, 34]]),
        { x: 87.6, y: 5.5, r: 5, color: "rgba(255,226,140,0.95)", mode: "pulse", at: 11, fade: 1.6 },
      ],
      sparkles: [{ x: 87.6, y: 5.5, at: 11, spread: 5, count: 26 }],
      actors: [
        {
          src: ROBIN,
          w: 4.6,
          sway: [2, 1.5],
          keys: [
            { t: 1.6, x: 15, y: 20, s: 0.55, o: 0 },
            { t: 2, x: 16, y: 20, s: 0.6, o: 1 },
            { t: 4.6, x: 48, y: 18, s: 0.9 },
            { t: 6.8, x: 83, y: 34.4, s: 1, ease: "ease-out" },
            { t: 12, x: 83, y: 34.4 },
            { t: 12.25, x: 84, y: 33.2 },
            { t: 12.5, x: 84.6, y: 34.2 },
          ],
          poses: [
            { t: 0, cycle: [1, 2], fps: 9, until: 6.8 },
            { t: 6.8, i: 0 },
          ],
        },
      ],
    },
  ],
};

/* ------------------------------------------------------------------ */
/* The Lost Mitten                                                     */
/* ------------------------------------------------------------------ */

const lostMitten: Film = {
  id: "lost-mitten",
  title: "The Lost Mitten",
  tagline: "A puppy finds a red mitten in the snow and carries it all the way home through the village.",
  song: "/audio/painted/songs/lost-mitten.mp3",
  songTitle: "A Mitten for You",
  score: "/audio/painted/mitten.mp3",
  scoreTitle: "The Lost Mitten",
  backdrop: "#2c1f22",
  greetingLead: 14,
  shots: [
    {
      bg: p("mitten/green"),
      lead: [{ t: 0, i: 0 }, { t: 4, i: 1 }],
      dur: 15,
      fade: 1.6,
      snow: 0.4,
      rays: 0.25,
      cam: [
        { t: 0, x: 50, y: 52, s: 1 },
        { t: 6, x: 36, y: 72, s: 1.55 },
        { t: 9, x: 40, y: 72, s: 1.55 },
        { t: 15, x: 70, y: 62, s: 1.2 },
      ],
      actors: [
        { src: p("mitten/mitten"), w: 3.4, keys: [{ t: 0, x: 40.5, y: 87.5 }, { t: 7.9, o: 1 }, { t: 8, o: 0 }] },
        {
          src: PUPPY,
          w: 11,
          shadow: true,
          bob: [[2.5, 0.4, 0.5, 5.6], [2.5, 0.4, 8.6, 15]],
          keys: [
            { t: 0.5, x: -8, y: 87 },
            { t: 5.6, x: 33, y: 87, ease: "ease-out" },
            { t: 8.6, x: 33, y: 87 },
            { t: 14.5, x: 112, y: 86, ease: "ease-in" },
          ],
          poses: [
            { t: 0.5, cycle: WALK, fps: 5, until: 5.6 },
            { t: 5.6, i: SNIFF },
            { t: 8, i: CARRY[0] },
            { t: 8.6, cycle: CARRY, fps: 5, until: 15 },
          ],
        },
      ],
      sparkles: [{ x: 40, y: 82, at: 8, spread: 3, count: 10, color: "#ffd6d6" }],
    },
    {
      bg: p("mitten/pond"),
      lead: 2,
      aspect: PAN,
      dur: 15,
      fade: 1.5,
      snow: 0.2,
      cam: [
        { t: 0, x: 22, y: 58, s: 1.12 },
        { t: 15, x: 78, y: 58, s: 1.12 },
      ],
      glows: [{ x: 31, y: 34, r: 9, color: "rgba(255,200,120,0.55)", mode: "pulse" }, ...twinkles([[87, 38], [92, 38], [64, 37], [37, 40]], 0.8, WARM)],
      actors: [
        {
          src: p("cards/skater-lady"),
          w: 4.2,
          sway: [3, 1.6],
          keys: [
            { t: 0, x: 92, y: 61, f: -1 },
            { t: 15, x: 46, y: 63 },
          ],
        },
        {
          src: p("mitten/skaters"),
          w: 6.6,
          sway: [3, 1.2],
          keys: [
            { t: 0, x: 16, y: 70 },
            { t: 15, x: 66, y: 66 },
          ],
        },
        {
          src: PUPPY,
          w: 8.4,
          bob: [[2.5, 0.4, 0, 15]],
          keys: [
            { t: 0.4, x: -6, y: 96 },
            { t: 13.8, x: 106, y: 96, ease: "linear" },
          ],
          poses: [{ t: 0, cycle: CARRY, fps: 5, until: 15 }],
        },
      ],
    },
    {
      bg: p("mitten/shops"),
      dur: 13,
      fade: 1.5,
      snow: 0.35,
      cam: [
        { t: 0, x: 32, y: 60, s: 1.18 },
        { t: 6, x: 54, y: 62, s: 1.18 },
        { t: 13, x: 72, y: 60, s: 1.18 },
      ],
      glows: [
        ...twinkles([[6, 31], [9, 33], [12, 34], [15, 34], [18, 33], [21, 34], [25, 34], [29, 34], [33, 34], [37, 34], [40, 33]], 0.9, "rgba(255,240,200,0.95)"),
        ...twinkles([[52, 38], [55, 38], [58, 38], [61, 39], [64, 39], [67, 40], [70, 40], [73, 41], [76, 41], [79, 41], [82, 40]], 0.9, "rgba(255,240,200,0.95)"),
        { x: 91, y: 22, r: 5, color: WARM, mode: "flicker" },
        { x: 20, y: 55, r: 14, color: "rgba(255,200,120,0.3)", mode: "pulse" },
        { x: 62, y: 57, r: 14, color: "rgba(255,200,120,0.3)", mode: "pulse" },
      ],
      actors: [
        {
          src: PUPPY,
          w: 11,
          shadow: true,
          bob: [[2.5, 0.4, 0.4, 5.2], [2.5, 0.4, 7, 13]],
          keys: [
            { t: 0.4, x: -8, y: 95 },
            { t: 5.2, x: 50, y: 95, ease: "ease-out" },
            { t: 7, x: 50, y: 95 },
            { t: 12.6, x: 112, y: 95, ease: "ease-in" },
          ],
          poses: [
            { t: 0.4, cycle: CARRY, fps: 5, until: 5.2 },
            { t: 5.2, i: CARRY[0] },
            { t: 7, cycle: CARRY, fps: 5, until: 13 },
          ],
        },
      ],
    },
    {
      bg: p("mitten/door"),
      lead: [{ t: 0, i: 1 }, { t: 6.4, i: 0 }],
      swaps: [{ src: p("mitten/door-open"), at: 6, fade: 1 }],
      dur: 17,
      fade: 1.5,
      snow: 0.35,
      cam: [
        { t: 0, x: 44, y: 62, s: 1.25 },
        { t: 5, x: 44, y: 64, s: 1.25 },
        { t: 8, x: 48, y: 58, s: 1.1 },
      ],
      glows: [
        { x: 63, y: 30, r: 4, color: WARM, mode: "flicker" },
        { x: 21, y: 40, r: 10, color: "rgba(255,190,100,0.3)", mode: "pulse" },
        { x: 76, y: 41, r: 10, color: "rgba(255,190,100,0.3)", mode: "pulse" },
        { x: 50, y: 52, r: 16, color: "rgba(255,200,120,0.4)", at: 6, fade: 1.2, mode: "pulse" },
      ],
      sparkles: [{ x: 47, y: 62, at: 9.4, spread: 6, count: 20, color: "#ffc4cc" }],
      actors: [
        { src: p("mitten/girl"), w: 12, keys: [{ t: 6.4, x: 50, y: 80.5, o: 0, s: 0.97 }, { t: 7.3, o: 1, s: 1 }] },
        {
          src: PUPPY,
          w: 9,
          shadow: true,
          bob: [[2.5, 0.4, 0.5, 4.5], [6, 0.35, 8.2, 9.6]],
          keys: [
            { t: 0.5, x: -6, y: 96 },
            { t: 4.5, x: 36, y: 95, ease: "ease-out" },
            { t: 8.2, x: 36, y: 95 },
            { t: 9.6, x: 41, y: 91 },
          ],
          poses: [
            { t: 0.5, cycle: CARRY, fps: 5, until: 4.5 },
            { t: 4.5, i: SIT },
          ],
        },
      ],
    },
    {
      bg: p("mitten/fireside"),
      dur: 26,
      fade: 2,
      cam: [
        { t: 0, x: 55, y: 62, s: 1.4 },
        { t: 12, x: 55, y: 60, s: 1.15 },
        { t: 26, x: 52, y: 56, s: 1 },
      ],
      glows: [
        { x: 55, y: 58, r: 15, color: FIRE, mode: "flicker" },
        { x: 55, y: 84, r: 18, color: "rgba(255,150,60,0.22)", mode: "flicker" },
        { x: 44, y: 10, r: 2, color: WARM, mode: "flicker" },
        { x: 63, y: 10, r: 2, color: WARM, mode: "flicker" },
        { x: 10, y: 57, r: 2.2, color: WARM, mode: "flicker" },
        ...twinkles([[87, 24], [93, 31], [84, 40], [95, 45], [88, 55], [81, 58], [90, 18], [97, 38]]),
      ],
      actors: [
        {
          src: PUPPY,
          w: 15,
          keys: [
            { t: 0, x: 56, y: 92, s: 1 },
            { t: 2, s: 1.012 },
            { t: 4, s: 1 },
            { t: 6, s: 1.012 },
            { t: 8, s: 1 },
            { t: 10, s: 1.012 },
            { t: 12, s: 1 },
          ],
          poses: [{ t: 0, i: SLEEP }],
        },
      ],
    },
  ],
};

/* ------------------------------------------------------------------ */
/* Midnight at the Toyshop                                             */
/* ------------------------------------------------------------------ */

const TEDDY = [p("toyshop/teddy"), p("toyshop/teddy-bauble"), p("toyshop/teddy-star")];
const TREE_LIGHTS: [number, number][] = [[45, 30], [55, 25], [50, 45], [42, 55], [60, 50], [52, 62], [47, 18], [57, 40], [44, 42], [58, 58], [51, 33]];

const toyshop: Film = {
  id: "toyshop",
  title: "Midnight at the Toyshop",
  tagline: "As the clock strikes twelve, the toys in the window wake up and trim their own little tree.",
  song: "/audio/painted/songs/toyshop.mp3",
  songTitle: "Shine, Little Star",
  score: "/audio/painted/toyshop.mp3",
  scoreTitle: "Midnight at the Toyshop",
  backdrop: "#1b1a2c",
  greetingLead: 10,
  shots: [
    {
      bg: p("toyshop/street"),
      dur: 14,
      fade: 1.6,
      snow: 0.6,
      cam: [
        { t: 0, x: 55, y: 42, s: 1 },
        { t: 3.5, x: 63, y: 22, s: 1.7 },
        { t: 7.5, x: 63, y: 22, s: 1.7 },
        { t: 13, x: 28, y: 50, s: 1.75 },
      ],
      glows: [
        { x: 65, y: 22, r: 6, color: "rgba(255,240,190,0.7)", at: 4, fade: 0.4, mode: "pulse" },
        { x: 75, y: 34, r: 6, color: WARM, mode: "flicker" },
        { x: 28, y: 45, r: 24, color: "rgba(255,200,110,0.35)", mode: "pulse" },
        ...twinkles([[29, 38], [33, 44], [26, 49], [31, 55], [34, 51]], 0.9),
      ],
      sparkles: [
        { x: 28, y: 48, at: 9.4, spread: 12, count: 30 },
        { x: 65, y: 22, at: 4.1, spread: 4, count: 12 },
      ],
    },
    {
      bg: p("toyshop/display-clear"),
      lead: [{ t: 0, i: 2 }, { t: 3.4, i: 1 }, { t: 6, i: 0 }, { t: 13, i: 3 }, { t: 30, i: 4 }],
      swaps: [
        { src: p("toyshop/display-decorated"), at: 14.5, fade: 1.6 },
        { src: p("toyshop/display-nostar"), at: 21.5, fade: 0.25 },
      ],
      dur: 42,
      fade: 1.6,
      cam: [
        { t: 0, x: 50, y: 50, s: 1 },
        { t: 4, x: 62, y: 64, s: 1.25 },
        { t: 9, x: 32, y: 66, s: 1.3 },
        { t: 13, x: 48, y: 55, s: 1.15 },
        { t: 17, x: 50, y: 50, s: 1 },
        { t: 21, x: 24, y: 70, s: 1.3 },
        { t: 24, x: 40, y: 42, s: 1.15 },
        { t: 27.5, x: 51, y: 30, s: 1.35 },
        { t: 31, x: 50, y: 50, s: 1 },
      ],
      glows: [
        { x: 22, y: 13, r: 9, color: "rgba(255,214,150,0.55)", mode: "flicker" },
        ...twinkles(TREE_LIGHTS, 1.1, FAIRY, 15.5),
        { x: 51, y: 6, r: 6, color: "rgba(255,226,140,0.95)", at: 27.2, fade: 1, mode: "pulse" },
        { x: 51, y: 40, r: 22, color: "rgba(255,210,140,0.25)", at: 15.5, fade: 2, mode: "pulse" },
      ],
      sparkles: [
        { x: 50, y: 62, at: 2.4, spread: 30, count: 36 },
        { x: 51, y: 38, at: 14.5, spread: 14, count: 34 },
        { x: 22, y: 70, at: 22.8, spread: 5, count: 14 },
        { x: 38, y: 45, at: 24.8, spread: 5, count: 14 },
        { x: 51, y: 6, at: 27.2, spread: 5, count: 30 },
      ],
      actors: [
        {
          src: p("toyshop/train"),
          w: 14,
          keys: [
            { t: 5, x: 112, y: 94, f: -1 },
            { t: 9, x: 24, y: 94, ease: "ease-out" },
            { t: 10, x: 24, y: 94, f: -1 },
            { t: 10.4, f: 1 },
            { t: 13, x: 66, y: 94, ease: "ease-in-out" },
          ],
          bob: [[1.2, 0.22, 5, 9], [1.2, 0.22, 10.4, 13]],
        },
        {
          src: [p("toyshop/soldier"), p("toyshop/soldier-march")],
          w: 5,
          keys: [
            { t: 3.4, x: 80, y: 87, f: -1 },
            { t: 9.2, x: 67, y: 87, ease: "linear" },
            { t: 30, f: -1 },
            { t: 30.4, f: 1 },
          ],
          poses: [{ t: 3.4, cycle: [1, 0], fps: 2.6, until: 9.2 }],
        },
        {
          src: [p("toyshop/doll"), p("toyshop/doll-dance")],
          w: 7,
          sway: [3, 0.6],
          keys: [
            { t: 0, x: 88, y: 87 },
            { t: 8, x: 88, y: 87 },
            { t: 10, x: 84, y: 86 },
            { t: 12, x: 88, y: 87 },
            { t: 14, x: 84, y: 86 },
            { t: 16, x: 86, y: 87 },
          ],
          poses: [
            { t: 8, cycle: [1, 0], fps: 2, until: 16 },
            { t: 16, i: 0 },
          ],
        },
        {
          src: TEDDY,
          w: 8,
          bob: [[3, 0.36, 9.6, 12], [3, 0.36, 18, 21], [3, 0.36, 28.4, 31]],
          keys: [
            { t: 3, x: 30, y: 86 },
            { t: 3.25, x: 30, y: 83 },
            { t: 3.5, x: 30, y: 86 },
            { t: 9.6, x: 30, y: 86 },
            { t: 12, x: 40, y: 85 },
            { t: 12.6, x: 41, y: 83.5 },
            { t: 13.6, x: 41, y: 85 },
            { t: 18, x: 41, y: 85 },
            { t: 21, x: 17, y: 87 },
            { t: 22.6, x: 17, y: 87 },
            { t: 25, x: 38, y: 50 },
            { t: 27.2, x: 51, y: 27.6, ease: "ease-out" },
            { t: 28, x: 51, y: 27.6 },
            { t: 31, x: 34, y: 86, ease: "ease-in-out" },
          ],
          poses: [
            { t: 9.6, i: 1 },
            { t: 15, i: 0 },
            { t: 21.6, i: 2 },
            { t: 27.3, i: 0 },
          ],
        },
        { src: p("cards/star"), w: 5, keys: [{ t: 27.15, x: 51, y: 10.5, o: 0 }, { t: 27.35, o: 1 }] },
      ],
    },
  ],
};

/* ------------------------------------------------------------------ */
/* The Sleigh Ride                                                     */
/* ------------------------------------------------------------------ */

const SLEIGH = p("sleigh/sleigh");

const sleighRide: Film = {
  id: "sleigh-ride",
  title: "The Sleigh Ride",
  tagline: "A family's sleigh crosses the old bridge and the moonlit woods to Grandma and Grandpa's door.",
  song: "/audio/painted/songs/sleigh-ride.mp3",
  songTitle: "Ride On Through the Snow",
  score: "/audio/painted/sleigh.mp3",
  scoreTitle: "The Sleigh Ride",
  backdrop: "#1d2034",
  greetingLead: 12.5,
  shots: [
    {
      bg: p("sleigh/farm"),
      dur: 13,
      fade: 1.6,
      snow: 0.3,
      cam: [
        { t: 0, x: 40, y: 55, s: 1.15 },
        { t: 13, x: 66, y: 62, s: 1.15 },
      ],
      glows: [
        { x: 74, y: 46, r: 3, color: WARM, mode: "flicker" },
        { x: 66, y: 41, r: 6, color: "rgba(255,190,100,0.35)", mode: "pulse" },
        { x: 83, y: 37, r: 6, color: "rgba(255,190,100,0.35)", mode: "pulse" },
        { x: 65, y: 58, r: 6, color: "rgba(255,190,100,0.35)", mode: "pulse" },
        { x: 88, y: 57, r: 6, color: "rgba(255,190,100,0.35)", mode: "pulse" },
        { x: 26, y: 45, r: 3.5, color: "rgba(255,190,100,0.35)", mode: "pulse" },
      ],
      actors: [
        {
          src: SLEIGH,
          w: 24,
          shadow: true,
          bob: [[1.3, 0.42, 1, 13]],
          keys: [
            { t: 1, x: -15, y: 92 },
            { t: 12.4, x: 118, y: 88, ease: "linear" },
          ],
        },
      ],
    },
    {
      bg: p("sleigh/bridge"),
      aspect: PAN,
      dur: 13,
      fade: 1.5,
      snow: 0.25,
      cam: [
        { t: 0, x: 24, y: 54, s: 1.15 },
        { t: 13, x: 72, y: 50, s: 1.15 },
      ],
      glows: [{ x: 84, y: 13, r: 7, color: "rgba(255,240,200,0.5)", mode: "pulse" }, ...twinkles([[71, 39], [79, 38], [86, 41], [92, 40], [61, 39]], 0.7, WARM)],
      actors: [
        {
          src: SLEIGH,
          w: 9,
          bob: [[1.3, 0.42, 0, 13]],
          keys: [
            { t: 0, x: 6, y: 82, r: -4 },
            { t: 3, x: 22, y: 63, r: -9 },
            { t: 6, x: 39, y: 47, r: -6 },
            { t: 7.5, x: 50, y: 43.5, r: 0 },
            { t: 9.5, x: 62, y: 49, r: 6 },
            { t: 12.6, x: 84, y: 49, r: 0, s: 0.85 },
          ],
        },
      ],
    },
    {
      bg: p("sleigh/woods"),
      aspect: PAN,
      dur: 14,
      fade: 1.5,
      snow: 0.35,
      cam: [
        { t: 0, x: 20, y: 56, s: 1.12 },
        { t: 14, x: 78, y: 60, s: 1.12 },
      ],
      glows: [
        { x: 28, y: 16, r: 9, color: "rgba(255,244,210,0.45)", mode: "pulse" },
        ...twinkles([[38, 4], [43, 13], [47, 3], [33, 30], [22, 28], [50, 8], [56, 2], [40, 24]], 0.5, "rgba(255,255,240,0.95)"),
      ],
      actors: [
        {
          src: SLEIGH,
          w: 10.5,
          bob: [[1.3, 0.42, 0, 14]],
          keys: [
            { t: 0, x: -8, y: 66, s: 0.8 },
            { t: 5, x: 30, y: 73, s: 0.9 },
            { t: 10, x: 66, y: 83, s: 1 },
            { t: 13.8, x: 108, y: 89, s: 1.05 },
          ],
        },
      ],
    },
    {
      bg: p("sleigh/cottage"),
      lead: [{ t: 0, i: 1 }, { t: 7.5, i: 0 }],
      swaps: [{ src: p("sleigh/cottage-open"), at: 7.5, fade: 0.9 }],
      dur: 26,
      fade: 1.6,
      snow: 0.35,
      cam: [
        { t: 0, x: 34, y: 62, s: 1.22 },
        { t: 6, x: 36, y: 64, s: 1.22 },
        { t: 9, x: 55, y: 50, s: 1.4 },
        { t: 14, x: 50, y: 50, s: 1 },
      ],
      glows: [
        { x: 56, y: 39, r: 3, color: WARM, mode: "flicker" },
        { x: 44, y: 28, r: 6, color: "rgba(255,190,100,0.35)", mode: "pulse" },
        { x: 70, y: 27, r: 6, color: "rgba(255,190,100,0.35)", mode: "pulse" },
        { x: 41, y: 52, r: 7, color: "rgba(255,190,100,0.35)", mode: "pulse" },
        { x: 72, y: 53, r: 7, color: "rgba(255,190,100,0.35)", mode: "pulse" },
        { x: 56.5, y: 52, r: 9, color: "rgba(255,200,120,0.45)", at: 7.5, fade: 1, mode: "pulse" },
      ],
      sparkles: [{ x: 56.5, y: 50, at: 9.2, spread: 6, count: 20 }],
      actors: [
        { src: p("sleigh/grandparents"), w: 8.4, keys: [{ t: 8, x: 56.6, y: 67, o: 0, s: 0.97 }, { t: 8.8, o: 1, s: 1 }] },
        {
          src: SLEIGH,
          w: 30,
          shadow: true,
          bob: [[1.3, 0.42, 0.5, 6]],
          keys: [
            { t: 0.5, x: -25, y: 97 },
            { t: 6, x: 26, y: 98, ease: "ease-out" },
          ],
        },
      ],
    },
  ],
};

export const FILMS = {
  "robins-way": robinsWay,
  "lost-mitten": lostMitten,
  toyshop,
  "sleigh-ride": sleighRide,
} satisfies Record<string, Film>;

export type FilmId = keyof typeof FILMS;

/* ------------------------------------------------------------------ */
/* Painted cards: one portrait painting each, with a little story.     */
/* ------------------------------------------------------------------ */

export interface PaintedCard {
  shot: Shot;
  score: string;
  scoreTitle: string;
  /** When "Merry Christmas" and the name appear, in seconds after the card appears. */
  titleAt: number;
  titleColor?: string;
}

const CARD = 2 / 3;

export const PAINTED_CARDS = {
  "badger-star": {
    score: "/audio/painted/badgers.mp3",
    scoreTitle: "The Badgers' Star",
    titleAt: 9,
    shot: {
      bg: p("cards/badgers"),
      aspect: CARD,
      dur: 40,
      fade: 0.01,
      snow: 0.5,
      cam: [
        { t: 0, x: 58, y: 62, s: 1.15 },
        { t: 6.5, x: 72, y: 42, s: 1.25 },
        { t: 11, x: 50, y: 50, s: 1 },
      ],
      glows: [
        { x: 27, y: 20, r: 4, color: WARM, mode: "flicker" },
        { x: 58, y: 17, r: 4, color: WARM, mode: "flicker" },
        { x: 94, y: 22, r: 4, color: WARM, mode: "flicker" },
        { x: 40, y: 26, r: 3, color: WARM, mode: "flicker" },
        { x: 28, y: 49, r: 8, color: "rgba(255,180,90,0.4)", mode: "pulse" },
        ...twinkles([[70, 36], [86, 38], [66, 48], [90, 50], [78, 44], [74, 55]], 1.2, WARM),
        { x: 79, y: 25, r: 7, color: "rgba(255,226,140,0.95)", at: 6.4, fade: 1.2, mode: "pulse" },
      ],
      sparkles: [
        { x: 71, y: 45, at: 3.6, spread: 4, count: 12 },
        { x: 79, y: 25, at: 6.4, spread: 6, count: 28 },
      ],
      actors: [
        {
          src: [p("cards/badger-family"), p("cards/badger-nostar")],
          w: 30,
          shadow: true,
          keys: [
            { t: 0, x: 60, y: 82, s: 0.97 },
            { t: 2.2, x: 60, y: 80, s: 1 },
          ],
          poses: [{ t: 3.5, i: 1 }],
        },
        {
          src: p("cards/badger-star"),
          w: 7.2,
          keys: [
            { t: 0, x: 71.4, y: 48.4, o: 0 },
            { t: 3.45, o: 0 },
            { t: 3.5, x: 71.4, y: 48.4, o: 1 },
            { t: 5, x: 76.5, y: 34, r: 20 },
            { t: 6.4, x: 79, y: 27.5, r: 0, s: 0.85, ease: "ease-out" },
          ],
        },
      ],
    },
  },
  "skating-pond": {
    score: "/audio/painted/skaters.mp3",
    scoreTitle: "The Skating Pond",
    titleAt: 9,
    shot: {
      bg: p("cards/skaters"),
      aspect: CARD,
      dur: 40,
      fade: 0.01,
      snow: 0.3,
      cam: [
        { t: 0, x: 50, y: 50, s: 1.08 },
        { t: 40, x: 50, y: 52, s: 1.15 },
      ],
      glows: [{ x: 25, y: 36, r: 12, color: "rgba(255,200,120,0.5)", mode: "pulse" }, ...twinkles([[60, 33], [66, 33], [63, 38]], 1, WARM)],
      actors: [
        {
          src: p("mitten/skaters"),
          w: 15,
          sway: [3, 1.3],
          keys: [
            { t: 0, x: 88, y: 48, f: -1, s: 0.85 },
            { t: 9, x: 30, y: 46 },
            { t: 9.6, f: 1 },
            { t: 19, x: 82, y: 45 },
            { t: 19.6, f: -1 },
            { t: 29, x: 32, y: 47 },
            { t: 29.6, f: 1 },
            { t: 40, x: 75, y: 46 },
          ],
        },
        {
          src: p("cards/skater-lady"),
          w: 13,
          sway: [4, 1.6],
          keys: [
            { t: 0, x: 14, y: 60 },
            { t: 6.5, x: 78, y: 55 },
            { t: 7.1, f: -1 },
            { t: 13.5, x: 28, y: 58 },
            { t: 14.1, f: 1 },
            { t: 20.5, x: 80, y: 60 },
            { t: 21.1, f: -1 },
            { t: 27.5, x: 26, y: 56 },
            { t: 28.1, f: 1 },
            { t: 34.5, x: 70, y: 59 },
          ],
        },
      ],
    },
  },
  starwatch: {
    score: "/audio/painted/hilltop.mp3",
    scoreTitle: "Starwatch",
    titleAt: 9,
    shot: {
      bg: p("cards/hilltop"),
      aspect: CARD,
      dur: 40,
      fade: 0.01,
      snow: 0.15,
      cam: [
        { t: 0, x: 45, y: 62, s: 1.15 },
        { t: 4.5, x: 55, y: 35, s: 1.15 },
        { t: 9, x: 50, y: 50, s: 1 },
      ],
      glows: [
        { x: 84, y: 12, r: 9, color: "rgba(255,244,210,0.45)", mode: "pulse" },
        ...twinkles([[10, 5], [22, 12], [35, 6], [48, 14], [60, 4], [70, 18], [16, 24], [40, 22], [56, 28], [92, 26], [76, 6], [30, 32]], 0.6, "rgba(255,255,240,0.95)"),
        ...twinkles([[60, 59], [66, 61], [72, 58], [78, 62], [84, 60]], 0.7, WARM),
      ],
      sparkles: [
        { x: 75, y: 15, at: 5, spread: 2, count: 8, color: "#ffffff" },
        { x: 58, y: 20, at: 5.5, spread: 2, count: 8, color: "#ffffff" },
        { x: 90, y: 30, at: 19, spread: 2, count: 8, color: "#ffffff" },
      ],
      actors: [
        {
          src: p("cards/star"),
          w: 3,
          keys: [
            { t: 4.6, x: 92, y: 9, o: 0, r: -25, s: 0.7 },
            { t: 4.8, o: 1 },
            { t: 6.4, x: 36, y: 27, o: 0, s: 0.5, ease: "ease-in" },
            { t: 18.6, x: 15, y: 18, o: 0, s: 0.6 },
            { t: 18.8, o: 1 },
            { t: 20.2, x: 70, y: 36, o: 0, s: 0.4, ease: "ease-in" },
          ],
        },
        {
          src: [p("cards/fox-hare-look"), p("cards/fox-hare")],
          w: 44,
          keys: [{ t: 0, x: 36, y: 84 }],
          poses: [
            { t: 5.3, i: 1 },
            { t: 13, i: 0 },
            { t: 19, i: 1 },
          ],
        },
      ],
    },
  },
  "tinsel-kittens": {
    score: "/audio/painted/kittens.mp3",
    scoreTitle: "Tinsel Kittens",
    titleAt: 9,
    shot: {
      bg: p("cards/kittens"),
      aspect: CARD,
      dur: 40,
      fade: 0.01,
      cam: [
        { t: 0, x: 52, y: 66, s: 1.12 },
        { t: 6, x: 72, y: 66, s: 1.25 },
        { t: 12, x: 50, y: 50, s: 1 },
      ],
      glows: [
        { x: 68, y: 50, r: 24, color: FIRE, mode: "flicker" },
        { x: 50, y: 85, r: 30, color: "rgba(255,150,60,0.18)", mode: "flicker" },
        { x: 30, y: 8, r: 3, color: WARM, mode: "flicker" },
        { x: 92, y: 8, r: 3, color: WARM, mode: "flicker" },
        { x: 70, y: 15, r: 3, color: WARM, mode: "flicker" },
        { x: 75, y: 18, r: 3, color: WARM, mode: "flicker" },
        ...twinkles([[95, 40], [97, 55], [92, 60], [96, 30]], 1.4),
      ],
      actors: [
        {
          src: p("cards/bauble"),
          w: 7,
          origin: "50% 0%",
          keys: [
            { t: 0, x: 86, y: 64, r: 0 },
            { t: 2, r: 5 },
            { t: 3.4, r: -4 },
            { t: 5, r: 2 },
            { t: 5.15, r: -26 },
            { t: 6, r: 22 },
            { t: 6.8, r: -16 },
            { t: 7.6, r: 10 },
            { t: 8.4, r: -6 },
            { t: 9.2, r: 3 },
            { t: 10.2, r: 0 },
            { t: 16, r: 0 },
            { t: 16.15, r: -24 },
            { t: 17, r: 18 },
            { t: 17.8, r: -12 },
            { t: 18.6, r: 7 },
            { t: 19.4, r: -3 },
            { t: 20.4, r: 0 },
          ],
        },
        {
          src: p("cards/kitten-ginger"),
          w: 24,
          keys: [
            { t: 0, x: 72, y: 94, f: -1, r: 0 },
            { t: 4.6, x: 72, y: 94 },
            { t: 4.9, x: 73, y: 91, r: 8 },
            { t: 5.3, x: 73.5, y: 94, r: 0 },
            { t: 15.6, x: 73.5, y: 94 },
            { t: 15.9, x: 74.5, y: 91, r: 8 },
            { t: 16.3, x: 74, y: 94, r: 0 },
          ],
        },
        {
          src: p("cards/kitten-tinsel"),
          w: 30,
          keys: [
            { t: 0, x: 33, y: 94, r: 0 },
            { t: 5.6, r: 0 },
            { t: 6.2, r: 6 },
            { t: 8, r: 6 },
            { t: 8.6, r: -3 },
            { t: 9.4, r: 0 },
          ],
        },
      ],
    },
  },
} satisfies Record<string, PaintedCard>;

export type PaintedCardId = keyof typeof PAINTED_CARDS;
