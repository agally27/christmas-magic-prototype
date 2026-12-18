import type { ComponentType } from "react";
import { DEFAULT_NARRATION, type Narration } from "@/config/greeting";
import type { Occasion } from "@/config/occasions";
import {
  BIRTHDAY_GIFT_CHAPTERS,
  starPlan,
  BirthdayCakeWorld,
  BirthdayGiftWorld,
  ChristmasWorld,
  GLOBE_CHAPTERS,
  IcePalaceWorld,
  GiftWorld,
  GIFT_CHAPTERS,
  CabinWorld,
  RinkWorld,
  RINK_CHAPTERS,
  CABIN_CHAPTERS,
  FireflyForestWorld,
  FOREST_CHAPTERS,
  LANTERN_CHAPTERS,
  LanternWorld,
  PALACE_CHAPTERS,
  SnowGlobeWorld,
  StarlitTreeWorld,
  STARLIT_TREE_CHAPTERS,
  VILLAGE_CHAPTERS,
  type ChapterSpan,
  type WorldProps,
} from "@/engine";

export type WorldId = "village" | "lanterns" | "snow-globe" | "ice-palace" | "gift" | "starlit-tree" | "cabin" | "forest" | "ice-rink" | "birthday-gift" | "wishing-cake";

export interface WorldDefinition {
  id: WorldId;
  title: string;
  /** One line for the studio menu. */
  tagline: string;
  /** Route that plays it. */
  path: string;
  chapters: ChapterSpan[];
  narration: Required<Narration>;
  /** Shown quietly once the sequence has finished. */
  hint?: string;
  /** The world's own song, played by default (like the painted stories). */
  song?: { src: string; title: string };
  Component: ComponentType<WorldProps>;
  /** Christmas unless set. */
  occasion?: Occasion;
  /** Seconds when the sender's memories video (if any) floats among the stars. */
  memories?: { start: number; end: number };
  /** Worlds that stretch to their song: the chapters and moments for a given length. */
  plan?: (length?: number) => { length: number; chapters: ChapterSpan[]; memories: { start: number; end: number }; fadeOut: boolean };
}

/** Every cinematic world the studio offers. */
export const WORLDS: Record<WorldId, WorldDefinition> = {
  village: {
    id: "village",
    title: "Winter Village",
    tagline: "Snowfall, a glowing tree, a market and skaters on the frozen lake.",
    path: "/village",
    chapters: VILLAGE_CHAPTERS,
    narration: DEFAULT_NARRATION,
    hint: "Drag to look around",
    Component: ChristmasWorld,
  },
  lanterns: {
    id: "lanterns",
    title: "Lantern Night",
    tagline: "Northern lights, and a whole village releasing paper lanterns.",
    path: "/lanterns",
    chapters: LANTERN_CHAPTERS,
    narration: {
      opening: "On the clearest night of the year…",
      discovery: "…the whole village gathers with a wish,",
      exploration: "and lets a thousand little lights go.",
    },
    hint: "Drag to look around",
    Component: LanternWorld,
  },
  "snow-globe": {
    id: "snow-globe",
    title: "Snow Globe",
    tagline: "A candlelit keepsake with a tiny village inside. Tap to shake it.",
    path: "/snow-globe",
    chapters: GLOBE_CHAPTERS,
    narration: {
      opening: "By candlelight, on the mantelpiece…",
      discovery: "…a tiny village waits for its snow.",
      exploration: "Every shake, a little more magic.",
    },
    hint: "Tap to shake the globe · drag to turn",
    Component: SnowGlobeWorld,
  },
  "ice-palace": {
    id: "ice-palace",
    title: "Ice Palace",
    tagline: "An avenue of snowy firs, and a frosted palace that lights up to its spires.",
    path: "/ice-palace",
    chapters: PALACE_CHAPTERS,
    narration: {
      opening: "At the end of a long, snowy avenue…",
      discovery: "…a palace wakes, one light at a time,",
      exploration: "until every spire is glittering.",
    },
    hint: "Drag to look around",
    Component: IcePalaceWorld,
  },
  "forest": {
    id: "forest",
    title: "Firefly Forest",
    tagline: "A snowy path through towering firs, fireflies, and a great glowing tree.",
    path: "/forest",
    chapters: FOREST_CHAPTERS,
    narration: {
      opening: "As the sun sets over the forest…",
      discovery: "…the little trees light the way,",
      exploration: "and fireflies lead you somewhere magical.",
    },
    hint: "Drag to look around",
    Component: FireflyForestWorld,
  },
  "cabin": {
    id: "cabin",
    title: "Cosy Cabin",
    tagline: "A log cabin deep in the snowy woods, icicle lights and a glowing tree.",
    path: "/cabin",
    chapters: CABIN_CHAPTERS,
    narration: {
      opening: "Deep in the snowy woods…",
      discovery: "…a little cabin glows,",
      exploration: "and there is always a light on for you.",
    },
    hint: "Drag to look around",
    Component: CabinWorld,
  },
  "gift": {
    id: "gift",
    title: "The Gift",
    tagline: "A glowing present in the snow that unwraps itself in a fountain of light.",
    path: "/gift",
    chapters: GIFT_CHAPTERS,
    narration: {
      opening: "Waiting in the snow…",
      discovery: "…something wrapped with love,",
      exploration: "just for you.",
    },
    hint: "Drag to look around",
    Component: GiftWorld,
  },
  "starlit-tree": {
    id: "starlit-tree",
    title: "The Starlit Tree",
    tagline: "A great tree lights up in the falling snow; climb it to the star, then fly up among shooting stars and the northern lights, and come back down as the whole forest lights up.",
    path: "/starlit-tree",
    chapters: STARLIT_TREE_CHAPTERS,
    narration: {
      opening: "On a quiet, snowy night…",
      discovery: "…one tree begins to glow,",
      exploration: "and its star lights up the whole sky.",
    },
    hint: "Drag to look around",
    song: { src: "/audio/worlds/starlit-tree.mp3", title: "Top of the Tree" },
    Component: StarlitTreeWorld,
  },
  "ice-rink": {
    id: "ice-rink",
    title: "Meet on the Ice",
    tagline: "Two strangers on a town-square ice rink, a near miss, and a twirl beneath the tree.",
    path: "/ice-rink",
    chapters: RINK_CHAPTERS,
    narration: {
      opening: "On a snowy night in the square…",
      discovery: "…two skaters, and one lucky stumble,",
      exploration: "and some meetings are meant to be.",
    },
    hint: "Drag to look around",
    song: { src: "/audio/worlds/ice-rink.mp3", title: "Meet Me on the Ice" },
    Component: RinkWorld,
  },
  "birthday-gift": {
    id: "birthday-gift",
    title: "The Birthday Present",
    tagline: "A pink present among the balloons bursts open, its lights fly up into a sky full of stars, and your memories float among them.",
    path: "/birthday-gift",
    chapters: BIRTHDAY_GIFT_CHAPTERS,
    narration: {
      opening: "At the bottom of the garden…",
      discovery: "…something can hardly wait,",
      exploration: "and every light is a wish for you.",
    },
    hint: "Drag to look around",
    song: { src: "/audio/worlds/birthday-gift.mp3", title: "Light Up the Night" },
    Component: BirthdayGiftWorld,
    occasion: "birthday",
    plan: starPlan,
  },
  "wishing-cake": {
    id: "wishing-cake",
    title: "The Wishing Cake",
    tagline: "A birthday cake in a garden of balloons. The candles light one by one, then it's time to make a wish.",
    path: "/wishing-cake",
    chapters: GIFT_CHAPTERS,
    narration: {
      opening: "Lights down low, everyone…",
      discovery: "…one candle, then another,",
      exploration: "now close your eyes and make a wish.",
    },
    hint: "Drag to look around",
    song: { src: "/audio/worlds/wishing-cake.mp3", title: "Make a Wish" },
    Component: BirthdayCakeWorld,
    occasion: "birthday",
  },
};
