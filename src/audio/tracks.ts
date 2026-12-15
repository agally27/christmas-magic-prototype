import type { TrackId } from "@/config/greeting";
import { DECK_THE_HALLS, JINGLE_BELLS, SILENT_NIGHT, SILENT_SNOWFALL, STARLIGHT_WALTZ, WE_WISH_YOU, type Score } from "./scores";

/**
 * Soundtrack registry. A track is either performed live from a score, or
 * streamed from a file. Swapping in a commissioned recording is a one-line
 * change: `{ kind: "file", title, src: "/audio/starlight-waltz.mp3" }`.
 */
export type Track =
  | { kind: "procedural"; title: string; score: Score }
  | { kind: "file"; title: string; src: string }
  | { kind: "none"; title: string }
  /** Whatever the format brings with it; formats without their own music play Starlight Waltz. */
  | { kind: "story"; title: string };

export const TRACKS: Record<TrackId, Track> = {
  "story-song": { kind: "story", title: "Story's own song" },
  "story-music": { kind: "story", title: "Story's own music" },
  "starlight-waltz": { kind: "procedural", title: STARLIGHT_WALTZ.title, score: STARLIGHT_WALTZ },
  "silent-snowfall": { kind: "procedural", title: SILENT_SNOWFALL.title, score: SILENT_SNOWFALL },
  "jingle-bells": { kind: "procedural", title: JINGLE_BELLS.title, score: JINGLE_BELLS },
  "deck-the-halls": { kind: "procedural", title: DECK_THE_HALLS.title, score: DECK_THE_HALLS },
  "we-wish-you": { kind: "procedural", title: WE_WISH_YOU.title, score: WE_WISH_YOU },
  "silent-night": { kind: "procedural", title: SILENT_NIGHT.title, score: SILENT_NIGHT },
  "light-up-the-night": { kind: "file", title: "Light Up the Night", src: "/audio/worlds/birthday-gift.mp3" },
  none: { kind: "none", title: "No music" },
};
