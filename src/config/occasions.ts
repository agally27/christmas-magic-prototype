/**
 * The occasions a greeting can be for. Every format belongs to one; the
 * studio's look, the words in the players and the share text follow it.
 * Plain data, safe for server and client.
 */
export type Occasion = "christmas" | "birthday";

export const OCCASION_IDS: Occasion[] = ["christmas", "birthday"];

export interface OccasionText {
  label: string;
  /** Shown above the name on cards and at the top of the film's letter. */
  kicker: string;
  /** The small line at the top of the studio. */
  brand: string;
  /** Above the name before a 3D world plays. */
  worldFor: string;
  /** Above the name before a film plays. */
  storyFor: string;
  /** "A ___ for Kelly" in link previews. */
  gift: string;
  /** The studio's heading and subheading. */
  heading: string;
  intro: string;
  /** The example greeting's message and closing line. */
  message: string;
  subtitle: string;
}

export const OCCASIONS: Record<Occasion, OccasionText> = {
  christmas: {
    label: "Christmas",
    kicker: "Merry Christmas",
    brand: "Christmas Magic",
    worldFor: "A gift of Christmas magic for",
    storyFor: "A Christmas story for",
    gift: "Christmas gift",
    heading: "Make a greeting",
    intro: "Paint your own, or write your greeting once and send it as any of the films, cards and worlds below.",
    message: "May your Christmas be filled with warm lights,\nquiet snowfall and all the people you love.",
    subtitle: "Merry Christmas & a magical New Year",
  },
  birthday: {
    label: "Birthday",
    kicker: "Happy Birthday",
    brand: "Birthday Wishes",
    worldFor: "A birthday surprise for",
    storyFor: "A birthday story for",
    gift: "birthday surprise",
    heading: "Make a birthday greeting",
    intro: "Paint your own, or write your birthday wishes once and send them as any of the worlds and cards below.",
    message: "Wishing you the happiest of birthdays,\nfull of laughter, cake and all the people you love.",
    subtitle: "Have the most wonderful day",
  },
};

/**
 * Swaps another occasion's example message or closing line, still exactly as
 * it came, for this occasion's: so a birthday card opened without a greeting
 * doesn't wish anyone a merry Christmas.
 */
export function withExampleFor<T extends { message: string; subtitle?: string }>(c: T, occasion: Occasion): T {
  const to = OCCASIONS[occasion];
  let next = c;
  for (const o of OCCASION_IDS) {
    if (o === occasion) continue;
    if (next.message.trim() === OCCASIONS[o].message) next = { ...next, message: to.message };
    if ((next.subtitle ?? "").trim() === OCCASIONS[o].subtitle) next = { ...next, subtitle: to.subtitle };
  }
  return next;
}

export function occasionOf(value: unknown): Occasion {
  return value === "birthday" ? "birthday" : "christmas";
}
