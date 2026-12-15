/**
 * Painted films and cards are plain data: painted backgrounds, painted
 * characters cut out on transparent backgrounds, and keyframes saying where
 * everything is when. `Scene` turns this into Web Animations.
 *
 * Coordinates are percentages of the painting (its "world"): x across, y
 * down. Times are seconds from the start of the shot.
 */

/** A moment in an actor's path. Missing values carry over from the previous key. */
export interface Key {
  t: number;
  /** Where the actor's feet are (bottom centre), as % of the painting. */
  x?: number;
  y?: number;
  /** Size multiplier. */
  s?: number;
  /** Rotation in degrees. */
  r?: number;
  /** Opacity. */
  o?: number;
  /** Facing: 1 as painted, -1 mirrored. Between keys the actor turns around. */
  f?: number;
  /** Easing into this key. Defaults to ease-in-out. */
  ease?: string;
}

/** A painted character, prop or overlay. */
export interface Actor {
  /** One image, or several poses of the same character. */
  src: string | string[];
  /** Width as % of the painting's width. */
  w: number;
  /** Path through the shot. Before the first key and after the last, it holds. */
  keys: Key[];
  /**
   * Which pose shows when. `{ t, i }` switches to pose i at t;
   * `{ t, cycle, fps, until }` alternates through the listed poses.
   */
  poses?: ({ t: number; i: number } | { t: number; cycle: number[]; fps: number; until: number })[];
  /** A gentle bounce while walking or flying: [height in % of the actor, period in s, from, until] for each stretch. */
  bob?: [number, number, number, number][];
  /** A slow sway, like breathing or a wagging tail: [degrees, period in s]. */
  sway?: [number, number];
  /** Pivot for rotation and sway, as % of the actor box. Default bottom centre. */
  origin?: string;
  /** Soft painted shadow under the feet. */
  shadow?: boolean;
  /** Stacking order within the shot (default by list order). */
  z?: number;
  /** Extra CSS filter, e.g. to warm a sprite into firelight. */
  filter?: string;
}

/** Warm light that can flicker (fires, lamps) or twinkle (fairy lights). */
export interface Glow {
  x: number;
  y: number;
  /** Radius as % of the painting's width. */
  r: number;
  color: string;
  /** Peak opacity. */
  o?: number;
  /** When it lights up, and how long that takes. */
  at?: number;
  fade?: number;
  mode?: "steady" | "flicker" | "twinkle" | "pulse";
}

/** A burst of golden sparkles, for magic moments. */
export interface Sparkle {
  x: number;
  y: number;
  at: number;
  /** Spread as % of the painting's width. */
  spread?: number;
  count?: number;
  color?: string;
}

/** Where the camera looks: focal point (% of the painting) and zoom (1 = the whole height fits). */
export interface Cam {
  t: number;
  x: number;
  y: number;
  s: number;
  ease?: string;
}

export interface Shot {
  /** Background painting. */
  bg: string;
  /** Painting width / height. Defaults to 16 / 9. */
  aspect?: number;
  /** Paintings that fade in over the background (a door opening, a tree decorated). */
  swaps?: { src: string; at: number; fade?: number }[];
  /** Length of the shot, including the crossfade into the next one. */
  dur: number;
  /** Crossfade from the previous shot, in seconds. */
  fade?: number;
  cam: Cam[];
  /**
   * Who the story is about, as an index into `actors`, or a list of
   * `{ t, i }` when it moves from one character to another. On narrow
   * screens (a phone held upright) the camera follows them.
   * Defaults to the character who travels furthest.
   */
  lead?: number | { t: number; i: number }[];
  actors?: Actor[];
  glows?: Glow[];
  sparkles?: Sparkle[];
  /** Snowfall density over this shot (0 for none). */
  snow?: number;
  /** Soft beams of light falling from the upper left (0–1 strength). */
  rays?: number;
  /** Colour wash over the whole shot, e.g. warmth or night. */
  tint?: string;
}

export interface Film {
  id: string;
  title: string;
  tagline: string;
  /** Song written for this film, with lyrics following the story. Plays by default. */
  song: string;
  songTitle: string;
  /** Instrumental score composed for this film. */
  score: string;
  scoreTitle: string;
  /** Colour behind the painting on screens of other shapes. */
  backdrop: string;
  shots: Shot[];
  /** Seconds before the end of the last shot that the greeting appears. */
  greetingLead: number;
  /** Christmas unless set. */
  occasion?: import("@/config/occasions").Occasion;
}
