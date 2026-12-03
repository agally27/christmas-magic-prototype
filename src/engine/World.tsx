"use client";

import { VILLAGE_SHOTS } from "./camera/shots";
import { PALETTE } from "./palette";
import type { QualitySettings } from "./quality";
import type { ChapterSpan } from "./timeline";
import { WorldCanvas, type WorldProps } from "./WorldCanvas";
import { VillageScene } from "./worlds/VillageScene";

/**
 *  0–13s   Opening      sky and moon, tilt down to reveal the valley
 *  13–26s  Discovery    glide down the lantern path, through the market
 *  26–42s  Exploration  sweep past the tree to the frozen lake and skaters
 *  42–52s  Finale       rise toward the tree and frame it for the greeting
 */
export const VILLAGE_CHAPTERS: ChapterSpan[] = [
  { id: "opening", start: 0, end: 13 },
  { id: "discovery", start: 13, end: 26 },
  { id: "exploration", start: 26, end: 42 },
  { id: "finale", start: 42, end: 52 },
];

/**
 * The reusable world. It knows nothing about greetings or UI: give it a
 * Timeline and it renders the village and performs the camera sequence.
 */
export function ChristmasWorld(props: WorldProps) {
  return (
    <WorldCanvas {...props} shots={VILLAGE_SHOTS} background={PALETTE.fog} fogDensity={0.0078}>
      {(quality) => <VillageScene quality={quality} />}
    </WorldCanvas>
  );
}

export type ChristmasWorldProps = WorldProps;
export type { QualitySettings };
