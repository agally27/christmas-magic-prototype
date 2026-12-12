import type { Film } from "./types";
import { p, PAN, twinkles, WARM } from "./paint";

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


/* ------------------------------------------------------------------ */
/* The Star Over the Lake                                              */
/* ------------------------------------------------------------------ */

const WALK = ["walk", "walk-b", "star", "candle"].map((n) => p(`lake/${n}`));
const STAR_LIGHT = "rgba(255,246,214,0.6)";

const frozenLake: Film = {
  id: "frozen-lake",
  title: "The Star Over the Lake",
  tagline: "On Christmas Eve a grandmother and her granddaughter walk the frozen lake at dusk, follow the first star and join the village at church.",
  song: "/audio/painted/songs/frozen-lake.mp3",
  songTitle: "Keep the Faith",
  score: "/audio/painted/lake.mp3",
  scoreTitle: "The Star Over the Lake",
  backdrop: "#2a2340",
  greetingLead: 12,
  shots: [
    {
      // Dusk across the frozen lake; they set off along the shore path.
      bg: p("lake/pan"),
      aspect: PAN,
      dur: 16,
      fade: 1.6,
      snow: 0.15,
      rays: 0.3,
      cam: [
        { t: 0, x: 70, y: 40, s: 1.1 },
        { t: 7, x: 45, y: 50, s: 1.05 },
        { t: 16, x: 25, y: 62, s: 1.3 },
      ],
      lead: [
        { t: 0, i: 0 },
        { t: 6, i: 1 },
      ],
      glows: [
        { x: 67, y: 32, r: 6, color: WARM, mode: "pulse" },
        { x: 75, y: 4, r: 2, color: STAR_LIGHT, mode: "twinkle" },
      ],
      actors: [
        {
          src: p("mitten/skaters"),
          w: 5,
          sway: [3, 1.3],
          keys: [
            { t: 0, x: 82, y: 66, f: -1, s: 0.9 },
            { t: 8, x: 58, y: 68 },
            { t: 8.6, f: 1 },
            { t: 16, x: 76, y: 67 },
          ],
        },
        {
          src: WALK,
          w: 13,
          shadow: true,
          keys: [
            { t: 0, x: -8, y: 96 },
            { t: 5, x: -6, y: 96 },
            { t: 16, x: 34, y: 94, ease: "linear" },
          ],
          poses: [{ t: 5, cycle: [0, 1], fps: 2.2, until: 16 }],
          bob: [[0.8, 0.45, 5, 16]],
        },
      ],
    },
    {
      // By the jetty the girl spots the first star rising over the spire.
      bg: p("lake/shore"),
      dur: 14,
      fade: 1.4,
      snow: 0.15,
      cam: [
        { t: 0, x: 40, y: 62, s: 1.3 },
        { t: 6, x: 55, y: 55, s: 1.3 },
        { t: 9, x: 62, y: 35, s: 1.35 },
        { t: 14, x: 55, y: 50, s: 1.1 },
      ],
      lead: [
        { t: 0, i: 0 },
        { t: 7.5, i: 1 },
        { t: 11, i: 0 },
      ],
      glows: [
        { x: 70, y: 6, r: 12, color: STAR_LIGHT, mode: "pulse", at: 7, fade: 2 },
        { x: 70, y: 6, r: 1.4, color: "rgba(255,255,250,1)", o: 1, mode: "twinkle", at: 6.8, fade: 1.5 },
        { x: 70, y: 22, r: 5, color: WARM, mode: "flicker" },
      ],
      sparkles: [
        { x: 70, y: 7, at: 7, spread: 3, count: 18, color: "#ffffff" },
        { x: 70, y: 7, at: 10, spread: 4, count: 14 },
      ],
      actors: [
        {
          src: WALK,
          w: 26,
          shadow: true,
          keys: [
            { t: 0, x: -14, y: 99 },
            { t: 6, x: 54, y: 97, ease: "ease-out" },
          ],
          poses: [
            { t: 0, cycle: [0, 1], fps: 2.2, until: 6 },
            { t: 6.4, i: 2 },
          ],
          bob: [[0.8, 0.45, 0, 6]],
        },
        // The star, for the camera on a phone.
        {
          src: p("cards/star"),
          w: 0.1,
          keys: [{ t: 0, x: 70, y: 12, o: 0 }],
        },
      ],
    },
    {
      // The bells ring; villagers with lanterns go up the lane to church, and the two follow.
      bg: p("lake/path"),
      dur: 14,
      fade: 1.4,
      snow: 0.35,
      cam: [
        { t: 0, x: 40, y: 60, s: 1.15 },
        { t: 14, x: 68, y: 62, s: 1.25 },
      ],
      lead: [
        { t: 0, i: 0 },
        { t: 6, i: 1 },
      ],
      glows: [
        { x: 21, y: 44, r: 3, color: WARM, mode: "flicker" },
        { x: 40, y: 54, r: 2.5, color: WARM, mode: "flicker" },
        { x: 62, y: 40, r: 6, color: "rgba(255,200,120,0.4)", mode: "pulse" },
      ],
      actors: [
        {
          src: p("lake/villagers"),
          w: 28,
          shadow: true,
          keys: [
            { t: 0, x: 10, y: 99 },
            { t: 9, x: 72, y: 88, s: 0.85, ease: "linear" },
            { t: 10.5, x: 79, y: 84, s: 0.75, o: 1 },
            { t: 11.5, x: 81, y: 83, o: 0 },
          ],
          bob: [[0.8, 0.5, 0, 11.5]],
        },
        {
          src: WALK,
          w: 20,
          shadow: true,
          keys: [
            { t: 0, x: -14, y: 100 },
            { t: 3, x: -12, y: 100 },
            { t: 14, x: 62, y: 92, s: 0.9, ease: "linear" },
          ],
          poses: [{ t: 3, cycle: [0, 1], fps: 2.2, until: 14 }],
          bob: [[0.8, 0.45, 3, 14]],
        },
      ],
    },
    {
      // In the churchyard the windows light up, the star shines and she holds her candle.
      bg: p("lake/church"),
      swaps: [{ src: p("lake/church-lit"), at: 7, fade: 2.5 }],
      dur: 30,
      fade: 1.6,
      snow: 0.25,
      cam: [
        { t: 0, x: 45, y: 70, s: 1.4 },
        { t: 6, x: 55, y: 55, s: 1.3 },
        { t: 10, x: 56, y: 25, s: 1.35 },
        { t: 15, x: 50, y: 50, s: 1 },
      ],
      lead: [
        { t: 0, i: 0 },
        { t: 9, i: 1 },
        { t: 14, i: 2 },
      ],
      glows: [
        { x: 58, y: 5, r: 10, color: STAR_LIGHT, mode: "pulse" },
        { x: 56, y: 60, r: 9, color: "rgba(255,200,110,0.45)", mode: "flicker" },
        { x: 85, y: 64, r: 8, color: "rgba(255,210,130,0.45)", mode: "pulse", at: 7.5, fade: 2.5 },
        { x: 75, y: 45, r: 12, color: "rgba(255,190,120,0.25)", mode: "pulse", at: 7, fade: 2.5 },
        ...twinkles([[12, 8], [24, 4], [36, 12], [72, 6], [84, 14], [94, 4], [46, 18]], 0.6, "rgba(255,255,240,0.95)"),
      ],
      sparkles: [
        { x: 58, y: 5, at: 9, spread: 4, count: 18, color: "#ffffff" },
        { x: 85, y: 62, at: 8.5, spread: 5, count: 16 },
      ],
      actors: [
        {
          src: WALK,
          w: 28,
          shadow: true,
          keys: [
            { t: 0, x: 22, y: 102 },
            { t: 5, x: 38, y: 99, ease: "ease-out" },
          ],
          poses: [
            { t: 0, cycle: [0, 1], fps: 2.2, until: 5 },
            { t: 5.2, i: 3 },
          ],
          bob: [[0.8, 0.45, 0, 5]],
        },
        // The star, then the church door, for the camera on a phone.
        {
          src: p("cards/star"),
          w: 0.1,
          keys: [{ t: 0, x: 58, y: 10, o: 0 }],
        },
        {
          src: p("cards/star"),
          w: 0.1,
          keys: [{ t: 0, x: 50, y: 60, o: 0 }],
        },
      ],
    },
  ],
};

/*
 * The Snow Friend: a boy builds a snowman one winter afternoon; that night
 * it comes alive, takes his hand and flies him over the village under the
 * moon, and at dawn he runs out to hug his friend.
 */
const STAGES = [p("snow/snow-base"), p("snow/snow-body"), p("snow/snowman"), p("snow/snowman-wave")];
const MOON = "rgba(225,235,255,0.55)";
const snowFriend: Film = {
  id: "snow-friend",
  title: "The Snow Friend",
  tagline: "A boy builds a snowman one winter afternoon, and that night it comes alive and flies him over the snowy village.",
  song: "/audio/painted/songs/snow-friend.mp3",
  songTitle: "Fly With Me Tonight",
  score: "/audio/painted/snowfriend.mp3",
  scoreTitle: "The Snow Friend",
  backdrop: "#1d2546",
  greetingLead: 11,
  shots: [
    {
      // Afternoon: he rolls a big snowball across the lawn and builds his snowman.
      bg: p("snow/garden"),
      dur: 18,
      snow: 0.08,
      rays: 0.35,
      cam: [
        { t: 0, x: 40, y: 55, s: 1 },
        { t: 6, x: 52, y: 62, s: 1.25 },
        { t: 12, x: 58, y: 60, s: 1.45 },
        { t: 18, x: 56, y: 58, s: 1.4 },
      ],
      lead: [
        { t: 0, i: 0 },
        { t: 6, i: 1 },
      ],
      glows: [{ x: 9.5, y: 32, r: 5, color: WARM, mode: "flicker" }],
      sparkles: [{ x: 62, y: 62, at: 10.4, spread: 6, count: 18, color: "#ffffff" }],
      actors: [
        {
          src: [p("snow/boy-roll"), p("snow/boy-roll-b")],
          w: 26,
          shadow: true,
          keys: [
            { t: 0, x: 4, y: 92 },
            { t: 5.2, x: 56, y: 90, o: 1, ease: "ease-out" },
            { t: 5.8, o: 0 },
          ],
          poses: [{ t: 0, cycle: [0, 1], fps: 2.4, until: 5.2 }],
          bob: [[0.6, 0.42, 0, 5.2]],
        },
        {
          src: STAGES,
          w: 14,
          shadow: true,
          keys: [
            { t: 0, x: 62, y: 90, o: 0 },
            { t: 5.2, o: 0 },
            { t: 5.8, o: 1 },
          ],
          poses: [
            { t: 0, i: 0 },
            { t: 7.6, i: 1 },
            { t: 10.4, i: 2 },
          ],
        },
        {
          src: p("snow/boy-admire"),
          w: 9.5,
          shadow: true,
          keys: [
            { t: 0, x: 47, y: 91, o: 0 },
            { t: 5.4, o: 0 },
            { t: 6, o: 1 },
            { t: 9, x: 49 },
            { t: 11, x: 50, y: 91.5 },
          ],
          bob: [[1.5, 0.5, 11, 13]],
        },
      ],
    },
    {
      // Night: he creeps out in his dressing gown; the snowman waves, takes his hand, and up they go.
      bg: p("snow/garden-night"),
      dur: 24,
      fade: 1.6,
      snow: 0.12,
      tint: "rgba(30,50,110,0.12)",
      cam: [
        { t: 0, x: 50, y: 45, s: 1 },
        { t: 5, x: 50, y: 60, s: 1.3 },
        { t: 10, x: 58, y: 58, s: 1.5 },
        { t: 15, x: 54, y: 52, s: 1.35 },
        { t: 22, x: 52, y: 22, s: 1.3 },
      ],
      lead: [
        { t: 0, i: 0 },
        { t: 3, i: 1 },
        { t: 6.5, i: 0 },
        { t: 10, i: 1 },
        { t: 14, i: 2 },
      ],
      glows: [
        { x: 49.5, y: 13, r: 9, color: MOON, mode: "pulse" },
        { x: 9.5, y: 32, r: 6, color: WARM, mode: "flicker" },
        { x: 22, y: 30, r: 4, color: "rgba(255,200,120,0.4)", mode: "flicker", at: 2, fade: 1 },
        ...twinkles([[8, 8], [18, 4], [30, 10], [38, 5], [64, 6], [74, 12], [86, 5], [94, 10]], 0.5, "rgba(255,255,240,0.95)"),
      ],
      sparkles: [
        { x: 62, y: 62, at: 7.2, spread: 6, count: 22, color: "#ffffff" },
        { x: 54, y: 70, at: 13.4, spread: 7, count: 24 },
        { x: 54, y: 40, at: 17, spread: 6, count: 16, color: "#ffffff" },
      ],
      actors: [
        {
          src: STAGES,
          w: 14,
          shadow: true,
          keys: [
            { t: 0, x: 62, y: 90, o: 1 },
            { t: 12.8, o: 1 },
            { t: 13.4, o: 0 },
          ],
          poses: [
            { t: 0, i: 2 },
            { t: 7.4, i: 3 },
          ],
          sway: [0, 1],
        },
        {
          src: p("snow/boy-pj"),
          w: 10.5,
          shadow: true,
          keys: [
            { t: 0, x: 23, y: 74, s: 0.75, o: 0 },
            { t: 2.4, o: 0 },
            { t: 3.2, o: 1 },
            { t: 8, x: 46, y: 91, s: 1 },
            { t: 12.8, o: 1 },
            { t: 13.4, o: 0 },
          ],
          bob: [[1.2, 0.45, 3.2, 8]],
        },
        {
          src: p("snow/takeoff"),
          w: 18,
          keys: [
            { t: 0, x: 54, y: 91, o: 0 },
            { t: 12.8, o: 0 },
            { t: 13.4, o: 1 },
            { t: 15, y: 86 },
            { t: 22, x: 56, y: 18, s: 0.65, ease: "ease-in" },
            { t: 24, x: 58, y: -10, s: 0.5 },
          ],
          bob: [[1, 1.4, 13.4, 24]],
        },
      ],
    },
    {
      // Over the rooftops: past the church spire and across the river, under the moon.
      bg: p("snow/sky-pan"),
      aspect: PAN,
      dur: 22,
      fade: 1.4,
      snow: 0.08,
      cam: [
        { t: 0, x: 18, y: 45, s: 1.1 },
        { t: 22, x: 80, y: 42, s: 1.1, ease: "linear" },
      ],
      lead: 0,
      glows: [
        { x: 85, y: 18, r: 7, color: MOON, mode: "pulse" },
        { x: 26.5, y: 52, r: 3, color: WARM, mode: "flicker" },
        { x: 54, y: 82, r: 4, color: "rgba(255,200,120,0.3)", mode: "flicker" },
        ...twinkles([[6, 10], [14, 22], [22, 6], [33, 14], [41, 4], [48, 20], [57, 8], [65, 16], [72, 5], [92, 10], [97, 24]], 0.45, "rgba(255,255,240,0.95)"),
      ],
      sparkles: [
        { x: 30, y: 30, at: 5, spread: 4, count: 12, color: "#ffffff" },
        { x: 60, y: 24, at: 13, spread: 4, count: 12, color: "#ffffff" },
      ],
      actors: [
        {
          src: p("snow/fly"),
          w: 18,
          keys: [
            { t: 0, x: 2, y: 46, r: -6 },
            { t: 7, x: 30, y: 30, r: -10 },
            { t: 12, x: 50, y: 34, r: 2 },
            { t: 17, x: 68, y: 26, r: -8 },
            { t: 22, x: 96, y: 22, r: -4, ease: "ease-in" },
          ],
          bob: [[3, 2.2, 0, 22]],
          origin: "50% 50%",
        },
      ],
    },
    {
      // Dawn: he runs out to his friend and hugs him tight.
      bg: p("snow/garden-dawn"),
      dur: 20,
      fade: 1.8,
      snow: 0.04,
      rays: 0.4,
      cam: [
        { t: 0, x: 50, y: 50, s: 1 },
        { t: 7, x: 58, y: 62, s: 1.4 },
        { t: 20, x: 54, y: 58, s: 1.25 },
      ],
      lead: 0,
      glows: [
        { x: 82, y: 33, r: 10, color: "rgba(255,200,150,0.45)", mode: "pulse" },
        { x: 9.5, y: 32, r: 5, color: WARM, mode: "flicker" },
      ],
      sparkles: [{ x: 60, y: 66, at: 4.4, spread: 6, count: 16 }],
      actors: [
        {
          src: p("snow/hug"),
          w: 14.5,
          shadow: true,
          keys: [
            { t: 0, x: 59, y: 90, o: 0 },
            { t: 3, o: 0 },
            { t: 4.2, o: 1 },
          ],
          sway: [0.8, 2.4],
        },
        {
          src: STAGES,
          w: 14,
          shadow: true,
          keys: [
            { t: 0, x: 62, y: 90, o: 1 },
            { t: 3.4, o: 1 },
            { t: 4.2, o: 0 },
          ],
          poses: [{ t: 0, i: 2 }],
        },
        {
          src: p("snow/boy-pj"),
          w: 10.5,
          shadow: true,
          keys: [
            { t: 0, x: 22, y: 76, s: 0.75, o: 0 },
            { t: 0.6, o: 1 },
            { t: 3.4, x: 52, y: 91, s: 1, o: 1, ease: "linear" },
            { t: 4.2, o: 0 },
          ],
          bob: [[2, 0.32, 0.6, 3.4]],
        },
      ],
    },
  ],
};

export const FILMS_THREE = {
  "pub-crawl": pubCrawl,
  "frozen-lake": frozenLake,
  "snow-friend": snowFriend,
};
