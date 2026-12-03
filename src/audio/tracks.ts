import type { TrackId } from "@/config/greeting";
import { SILENT_SNOWFALL, STARLIGHT_WALTZ, type Score } from "./scores";

/**
 * Soundtrack registry. A track is either performed live from a score, or
 * streamed from a file. Swapping in a commissioned recording is a one-line
 * change: `{ kind: "file", title, src: "/audio/starlight-waltz.mp3" }`.
 */
export type Track =
  | { kind: "procedural"; title: string; score: Score }
  | { kind: "file"; title: string; src: string }
  | { kind: "none"; title: string };

export const TRACKS: Record<TrackId, Track> = {
  "starlight-waltz": { kind: "procedural", title: STARLIGHT_WALTZ.title, score: STARLIGHT_WALTZ },
  "silent-snowfall": { kind: "procedural", title: SILENT_SNOWFALL.title, score: SILENT_SNOWFALL },
  none: { kind: "none", title: "No music" },
};
