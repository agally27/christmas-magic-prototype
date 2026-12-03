"use client";

import { ChristmasTree } from "../props/ChristmasTree";
import { FrozenLake } from "../props/FrozenLake";
import { Lamps } from "../props/Lamps";
import { Market } from "../props/Market";
import { PineForest } from "../props/PineForest";
import { Skaters } from "../props/Skaters";
import { Village } from "../props/Village";
import type { QualitySettings } from "../quality";
import { Mist, Mountains } from "../scene/Atmosphere";
import { Lighting } from "../scene/Lighting";
import { Sky } from "../scene/Sky";
import { Snowfall } from "../scene/Snowfall";
import { Terrain } from "../scene/Terrain";

/** The valley itself, shared by the Winter Village and Lantern Night worlds. */
export function VillageScene({
  quality,
  aurora = 0,
  snow = 1,
}: {
  quality: QualitySettings;
  aurora?: number;
  snow?: number;
}) {
  return (
    <>
      <Sky aurora={aurora} />
      <Mountains />
      <Lighting quality={quality} />
      <Terrain segments={quality.terrainSegments} />
      <ChristmasTree />
      <Village />
      <Market />
      <Lamps />
      <FrozenLake quality={quality} />
      <Skaters count={quality.skaters} />
      <PineForest count={quality.pineCount} />
      <Snowfall count={Math.round(quality.snowCount * snow)} />
      <Mist count={quality.mist} />
    </>
  );
}
