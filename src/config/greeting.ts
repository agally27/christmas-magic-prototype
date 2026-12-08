/**
 * Personalisation contract.
 *
 * A GreetingConfig is pure data. It never touches the 3D engine: the same
 * world renders for every greeting, and only this object changes. In the
 * future SaaS platform this is what a database row / API response produces.
 */

export type TrackId =
  /** The format's own song (painted stories), otherwise Starlight Waltz. The default. */
  | "story-song"
  /** The format's own instrumental score (painted stories), otherwise Starlight Waltz. */
  | "story-music"
  | "starlight-waltz"
  | "silent-snowfall"
  | "jingle-bells"
  | "deck-the-halls"
  | "we-wish-you"
  | "silent-night"
  | "none";

/** What sits inside the snow globe (only the Snow Globe world uses it). */
export type GlobeSceneId = "village" | "snowman" | "reindeer" | "gingerbread" | "tree";
export const GLOBE_SCENES: { id: GlobeSceneId; title: string }[] = [
  { id: "village", title: "Village" },
  { id: "snowman", title: "Snowman" },
  { id: "reindeer", title: "Reindeer" },
  { id: "gingerbread", title: "Gingerbread" },
  { id: "tree", title: "Tree & train" },
];

export interface Narration {
  opening?: string;
  discovery?: string;
  exploration?: string;
}

export interface GreetingConfig {
  /** Who the greeting is for, e.g. "Kelly". */
  recipientName: string;
  /** Who sent it, e.g. "The Harrington Family". */
  senderName: string;
  /** The main personal message. Line breaks are respected. */
  message: string;
  /** Optional line shown beneath the greeting, e.g. "Merry Christmas & a Happy New Year". */
  subtitle?: string;
  /** Soundtrack chosen for this greeting. */
  music: TrackId;
  /** Scene inside the snow globe. */
  globe?: GlobeSceneId;
  /** Optional captions for the cinematic chapters. Defaults are used when omitted. */
  narration?: Narration;
  /** A recorded voice message, played when the greeting is revealed. */
  voice?: string;
  /** The sender's own song, played instead of the built-in music. */
  song?: string;
  /** What to call that song in the player. */
  songTitle?: string;
}

/**
 * Uploaded audio must live in our Vercel Blob store, so a link can't be made
 * to play sound from anywhere else. In development, same-site paths are
 * allowed too, for testing without a store.
 */
export function cleanAudioUrl(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length > 400) return undefined;
  if (process.env.NODE_ENV !== "production" && /^\/[a-z0-9/_.-]+$/i.test(value)) return value;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && /^[a-z0-9]+\.public\.blob\.vercel-storage\.com$/i.test(url.hostname)) return url.href;
  } catch {
    // Not a URL.
  }
  return undefined;
}

export const DEFAULT_NARRATION: Required<Narration> = {
  opening: "Somewhere beneath a winter sky…",
  discovery: "…a little village is lighting up for Christmas.",
  exploration: "Laughter glides across the frozen lake,",
};

export const EXAMPLE_GREETING: GreetingConfig = {
  recipientName: "Kelly",
  senderName: "Andy and Theo Xxx",
  message:
    "May your Christmas be filled with warm lights,\nquiet snowfall and all the people you love.",
  subtitle: "Merry Christmas & a magical New Year",
  music: "story-song",
};

const TRACK_IDS: TrackId[] = ["story-song", "story-music", "starlight-waltz", "silent-snowfall", "jingle-bells", "deck-the-halls", "we-wish-you", "silent-night", "none"];

const LIMITS = { name: 60, message: 400, subtitle: 120, narration: 120 } as const;

function cleanText(value: unknown, max: number): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.replace(/\r\n/g, "\n").trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, max);
}

/**
 * Accepts untrusted input (URL params, JSON files, future API payloads) and
 * returns a safe, complete config. Unknown fields are ignored; missing fields
 * fall back to `base`.
 */
export function normaliseGreeting(
  input: unknown,
  base: GreetingConfig = EXAMPLE_GREETING,
): GreetingConfig {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const rawNarration = (raw.narration && typeof raw.narration === "object"
    ? raw.narration
    : {}) as Record<string, unknown>;

  const music = TRACK_IDS.includes(raw.music as TrackId) ? (raw.music as TrackId) : base.music;

  const narration: Narration = {
    opening: cleanText(rawNarration.opening, LIMITS.narration) ?? base.narration?.opening,
    discovery: cleanText(rawNarration.discovery, LIMITS.narration) ?? base.narration?.discovery,
    exploration:
      cleanText(rawNarration.exploration, LIMITS.narration) ?? base.narration?.exploration,
  };

  return {
    recipientName: cleanText(raw.recipientName, LIMITS.name) ?? base.recipientName,
    senderName: cleanText(raw.senderName, LIMITS.name) ?? base.senderName,
    message: cleanText(raw.message, LIMITS.message) ?? base.message,
    subtitle:
      raw.subtitle === "" ? undefined : cleanText(raw.subtitle, LIMITS.subtitle) ?? base.subtitle,
    music,
    globe: GLOBE_SCENES.some((g) => g.id === raw.globe) ? (raw.globe as GlobeSceneId) : base.globe,
    narration,
    // An empty string removes the audio; anything invalid keeps the base.
    voice: raw.voice === "" ? undefined : cleanAudioUrl(raw.voice) ?? base.voice,
    song: raw.song === "" ? undefined : cleanAudioUrl(raw.song) ?? base.song,
    songTitle: cleanText(raw.songTitle, LIMITS.subtitle) ?? (raw.song === "" ? undefined : base.songTitle),
  };
}

export function narrationFor(
  config: GreetingConfig,
  defaults: Required<Narration> = DEFAULT_NARRATION,
): Required<Narration> {
  return { ...defaults, ...stripUndefined(config.narration ?? {}) };
}

function stripUndefined<T extends object>(obj: T): Partial<T> {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as Partial<T>;
}
