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
  /**
   * How the accompaniment moves: waltz "oom-pah-pah", flowing arpeggios, or
   * "stride": bass on the strong beats with bright chord stabs between.
   */
  accompaniment: "waltz" | "arpeggio" | "stride";
  /** Voice of the tune: the music box (default) or a soft, breathy flute. */
  lead?: "bell" | "flute";
  /** Sleigh bells shaken on every beat, or on every half beat. */
  jingle?: "beats" | "halves";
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

/*
 * Traditional carols. The melodies are centuries old and in the public
 * domain; these arrangements are our own.
 */

// C major voicings shared by the carols.
const C = { chord: [48, 55, 60, 64], bass: 36 };
const F = { chord: [48, 53, 57, 60], bass: 41 };
const G7 = { chord: [50, 53, 55, 59], bass: 43 };
const Gm = { chord: [50, 55, 59, 62], bass: 43 };
const D7 = { chord: [50, 54, 57, 60], bass: 38 };
const E7 = { chord: [50, 52, 56, 59], bass: 40 };
const Am = { chord: [48, 52, 57, 60], bass: 45 };

/** "Jingle Bells" (James Lord Pierpont, 1857): the chorus, with sleigh bells. */
export const JINGLE_BELLS: Score = {
  title: "Jingle Bells",
  bpm: 132,
  beatsPerBar: 4,
  accompaniment: "stride",
  jingle: "halves",
  bars: [
    { ...C, melody: [[76, 1], [76, 1], [76, 2]] },
    { ...C, melody: [[76, 1], [76, 1], [76, 2]] },
    { ...C, melody: [[76, 1], [79, 1], [72, 1.5], [74, 0.5]] },
    { ...C, melody: [[76, 4]] },
    { ...F, melody: [[77, 1], [77, 1], [77, 1.5], [77, 0.5]] },
    { ...C, melody: [[77, 1], [76, 1], [76, 1], [76, 0.5], [76, 0.5]] },
    { ...D7, melody: [[76, 1], [74, 1], [74, 1], [76, 1]] },
    { ...Gm, melody: [[74, 2], [79, 2]] },
    { ...C, melody: [[76, 1], [76, 1], [76, 2]] },
    { ...C, melody: [[76, 1], [76, 1], [76, 2]] },
    { ...C, melody: [[76, 1], [79, 1], [72, 1.5], [74, 0.5]] },
    { ...C, melody: [[76, 4]] },
    { ...F, melody: [[77, 1], [77, 1], [77, 1.5], [77, 0.5]] },
    { ...C, melody: [[77, 1], [76, 1], [76, 1], [76, 0.5], [76, 0.5]] },
    { ...G7, melody: [[79, 1], [79, 1], [77, 1], [74, 1]] },
    { ...C, melody: [[72, 4]] },
  ],
};

// G major voicings for "Deck the Halls".
const GG = { chord: [50, 55, 59, 62], bass: 43 };
const DD = { chord: [50, 54, 57, 62], bass: 38 };
const A7 = { chord: [49, 55, 57, 61], bass: 45 };
const CC = { chord: [48, 55, 60, 64], bass: 36 };

/** "Deck the Halls" (traditional Welsh): bright and bouncy, in G. */
export const DECK_THE_HALLS: Score = {
  title: "Deck the Halls",
  bpm: 116,
  beatsPerBar: 4,
  accompaniment: "stride",
  jingle: "beats",
  bars: [
    { ...GG, melody: [[74, 1.5], [72, 0.5], [71, 1], [69, 1]] },
    { ...GG, melody: [[67, 1], [69, 1], [71, 1], [67, 1]] },
    { ...DD, melody: [[69, 0.5], [71, 0.5], [72, 0.5], [69, 0.5], [71, 1.5], [69, 0.5]] },
    { ...GG, melody: [[67, 1], [66, 1], [67, 2]] },
    { ...GG, melody: [[74, 1.5], [72, 0.5], [71, 1], [69, 1]] },
    { ...GG, melody: [[67, 1], [69, 1], [71, 1], [67, 1]] },
    { ...DD, melody: [[69, 0.5], [71, 0.5], [72, 0.5], [69, 0.5], [71, 1.5], [69, 0.5]] },
    { ...GG, melody: [[67, 1], [66, 1], [67, 2]] },
    { ...DD, melody: [[69, 1.5], [71, 0.5], [72, 1], [69, 1]] },
    { ...DD, melody: [[71, 1.5], [72, 0.5], [74, 1], [69, 1]] },
    { ...A7, melody: [[71, 0.5], [73, 0.5], [74, 1], [76, 0.5], [78, 0.5], [79, 1]] },
    { ...DD, melody: [[78, 1], [76, 1], [74, 2]] },
    { ...GG, melody: [[74, 1.5], [72, 0.5], [71, 1], [69, 1]] },
    { ...GG, melody: [[67, 1], [69, 1], [71, 1], [67, 1]] },
    { ...CC, melody: [[76, 0.5], [76, 0.5], [76, 0.5], [76, 0.5], [74, 1.5], [72, 0.5]] },
    { ...GG, melody: [[71, 1], [69, 1], [67, 2]] },
  ],
};

/** "We Wish You a Merry Christmas" (traditional English): a brisk waltz. */
export const WE_WISH_YOU: Score = {
  title: "We Wish You a Merry Christmas",
  bpm: 138,
  beatsPerBar: 3,
  accompaniment: "waltz",
  jingle: "beats",
  bars: [
    { ...G7, melody: [[null, 2], [67, 1]] },
    { ...C, melody: [[72, 1], [72, 0.5], [74, 0.5], [72, 0.5], [71, 0.5]] },
    { ...F, melody: [[69, 1], [69, 1], [69, 1]] },
    { ...D7, melody: [[74, 1], [74, 0.5], [76, 0.5], [74, 0.5], [72, 0.5]] },
    { ...Gm, melody: [[71, 1], [67, 1], [67, 1]] },
    { ...E7, melody: [[76, 1], [76, 0.5], [77, 0.5], [76, 0.5], [74, 0.5]] },
    { ...Am, melody: [[72, 1], [69, 1], [67, 0.5], [67, 0.5]] },
    { ...F, melody: [[69, 1], [74, 1], [71, 1]] },
    { ...C, melody: [[72, 3]] },
  ],
};

/** "Silent Night" (Franz Gruber, 1818): a gentle lullaby on flute, in 6/8. */
export const SILENT_NIGHT: Score = {
  title: "Silent Night",
  bpm: 138,
  beatsPerBar: 6,
  accompaniment: "arpeggio",
  lead: "flute",
  bars: [
    { ...C, melody: [[67, 3], [69, 1], [67, 2]] },
    { ...C, melody: [[64, 6]] },
    { ...C, melody: [[67, 3], [69, 1], [67, 2]] },
    { ...C, melody: [[64, 6]] },
    { ...G7, melody: [[74, 4], [74, 2]] },
    { ...G7, melody: [[71, 6]] },
    { ...C, melody: [[72, 4], [72, 2]] },
    { ...C, melody: [[67, 6]] },
    { ...F, melody: [[69, 4], [69, 2]] },
    { ...F, melody: [[72, 3], [71, 1], [69, 2]] },
    { ...C, melody: [[67, 3], [69, 1], [67, 2]] },
    { ...C, melody: [[64, 6]] },
    { ...F, melody: [[69, 4], [69, 2]] },
    { ...F, melody: [[72, 3], [71, 1], [69, 2]] },
    { ...C, melody: [[67, 3], [69, 1], [67, 2]] },
    { ...C, melody: [[64, 6]] },
    { ...G7, melody: [[74, 4], [74, 2]] },
    { ...G7, melody: [[77, 3], [74, 1], [71, 2]] },
    { ...C, melody: [[72, 6]] },
    { ...C, melody: [[76, 6]] },
    { ...C, melody: [[72, 3], [67, 1], [64, 2]] },
    { ...G7, melody: [[67, 3], [65, 1], [62, 2]] },
    { ...C, melody: [[60, 6]] },
    { ...C, melody: [[null, 6]] },
  ],
};
