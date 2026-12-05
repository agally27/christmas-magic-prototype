/**
 * Public surface of the rendering engine. Anything outside `src/engine`
 * should import from here only.
 */
export { ChristmasWorld, VILLAGE_CHAPTERS, type ChristmasWorldProps } from "./World";
export { LanternWorld, LANTERN_CHAPTERS } from "./worlds/LanternWorld";
export { SnowGlobeWorld, GLOBE_CHAPTERS } from "./worlds/SnowGlobeWorld";
export type { GlobeScene } from "./worlds/globeScenes";
export type { WorldProps } from "./WorldCanvas";
export { Timeline, type ChapterId, type ChapterSpan } from "./timeline";
export { HIGH, LOW, detectQuality, type QualitySettings } from "./quality";
