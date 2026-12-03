/**
 * Public surface of the rendering engine. Anything outside `src/engine`
 * should import from here only.
 */
export { ChristmasWorld, type ChristmasWorldProps } from "./World";
export { Timeline, CHAPTERS, SEQUENCE_END, type ChapterId } from "./timeline";
export { HIGH, LOW, detectQuality, type QualitySettings } from "./quality";
