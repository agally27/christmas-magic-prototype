"use client";

import { LANTERN_SHOTS } from "../camera/shots";
import { PALETTE } from "../palette";
import { SkyLanterns } from "../props/SkyLanterns";
import type { ChapterSpan } from "../timeline";
import { WorldCanvas, type WorldProps } from "../WorldCanvas";
import { VillageScene } from "./VillageScene";

export const LANTERN_CHAPTERS: ChapterSpan[] = [
  { id: "opening", start: 0, end: 12 },
  { id: "discovery", start: 12, end: 24 },
  { id: "exploration", start: 24, end: 38 },
  { id: "finale", start: 38, end: 48 },
];

/**
 * Lantern Night: the same valley on a clear, still night. The snow has
 * stopped, the aurora is out and the villagers release paper lanterns.
 */
export function LanternWorld(props: WorldProps) {
  return (
    <WorldCanvas {...props} shots={LANTERN_SHOTS} background={PALETTE.fog} fogDensity={0.0058}>
      {(quality) => (
        <>
          <VillageScene quality={quality} aurora={1} snow={0.22} />
          <SkyLanterns count={quality.tier === "high" ? 220 : 120} />
        </>
      )}
    </WorldCanvas>
  );
}
