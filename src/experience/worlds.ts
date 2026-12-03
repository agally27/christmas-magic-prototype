import type { ComponentType } from "react";
import { DEFAULT_NARRATION, type Narration } from "@/config/greeting";
import {
  ChristmasWorld,
  GLOBE_CHAPTERS,
  LANTERN_CHAPTERS,
  LanternWorld,
  SnowGlobeWorld,
  VILLAGE_CHAPTERS,
  type ChapterSpan,
  type WorldProps,
} from "@/engine";

export type WorldId = "village" | "lanterns" | "snow-globe";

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
  Component: ComponentType<WorldProps>;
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
};
