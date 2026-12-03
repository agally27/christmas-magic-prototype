/**
 * Original compositions, written for this project and performed live by the
 * Web Audio synth in `MusicEngine`. They are placeholders for a commissioned
 * soundtrack: no samples, no third-party recordings, no licensing concerns.
 *
 * Notes are MIDI numbers; durations are in beats; `null` is a rest.
 */

export interface Bar {
  /** Pad voicing, low to high. */
  chord: number[];
  bass: number;
  melody: [number | null, number][];
}

export interface Score {
  title: string;
  bpm: number;
  beatsPerBar: number;
  /** How the music box accompanies: waltz "oom-pah-pah" or flowing arpeggios. */
  accompaniment: "waltz" | "arpeggio";
  bars: Bar[];
}

const D = { chord: [50, 57, 62, 66], bass: 38 };
const Bm = { chord: [50, 54, 59, 62], bass: 35 };
const G = { chord: [50, 55, 59, 62], bass: 43 };
const A = { chord: [49, 57, 61, 64], bass: 45 };
const Fsm = { chord: [49, 54, 57, 61], bass: 42 };

/** "Starlight Waltz": a music-box waltz in D major, 3/4. */
export const STARLIGHT_WALTZ: Score = {
  title: "Starlight Waltz",
  bpm: 92,
  beatsPerBar: 3,
  accompaniment: "waltz",
  bars: [
    { ...D, melody: [[78, 2], [76, 1]] },
    { ...Bm, melody: [[74, 2], [71, 1]] },
    { ...G, melody: [[74, 1], [71, 1], [67, 1]] },
    { ...A, melody: [[69, 2], [73, 1]] },
    { ...D, melody: [[74, 1.5], [76, 0.5], [78, 1]] },
    { ...Fsm, melody: [[81, 2], [78, 1]] },
    { ...G, melody: [[79, 1], [78, 1], [76, 1]] },
    { ...A, melody: [[76, 3]] },
    { ...Bm, melody: [[78, 2], [74, 1]] },
    { ...G, melody: [[71, 2], [74, 1]] },
    { ...D, melody: [[69, 1], [74, 1], [78, 1]] },
    { ...A, melody: [[76, 2], [73, 1]] },
    { ...G, melody: [[71, 1], [74, 1], [79, 1]] },
    { ...A, melody: [[78, 1.5], [76, 0.5], [73, 1]] },
    { ...D, melody: [[74, 3]] },
    { ...D, melody: [[null, 1], [69, 1], [74, 1]] },
  ],
};

const Gmaj7 = { chord: [55, 59, 62, 66], bass: 43 };
const Em7 = { chord: [52, 55, 59, 62], bass: 40 };
const Cmaj7 = { chord: [48, 55, 59, 64], bass: 36 };
const Dsus = { chord: [50, 55, 57, 62], bass: 38 };
const Am7 = { chord: [52, 55, 57, 60], bass: 33 };
const Dmaj = { chord: [50, 54, 57, 62], bass: 38 };

/** "Silent Snowfall": a slow, hushed lullaby in G major, 4/4. */
export const SILENT_SNOWFALL: Score = {
  title: "Silent Snowfall",
  bpm: 62,
  beatsPerBar: 4,
  accompaniment: "arpeggio",
  bars: [
    { ...Gmaj7, melody: [[71, 2], [74, 1], [78, 1]] },
    { ...Em7, melody: [[79, 3], [78, 1]] },
    { ...Cmaj7, melody: [[76, 2], [74, 2]] },
    { ...Dsus, melody: [[69, 4]] },
    { ...Gmaj7, melody: [[71, 1], [74, 1], [79, 2]] },
    { ...Em7, melody: [[78, 2], [76, 2]] },
    { ...Am7, melody: [[72, 2], [74, 1], [76, 1]] },
    { ...Dmaj, melody: [[74, 3], [null, 1]] },
  ],
};
