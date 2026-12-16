/**
 * Personalisation contract.
 *
 * A GreetingConfig is pure data. It never touches the 3D engine: the same
 * world renders for every greeting, and only this object changes. In the
 * future SaaS platform this is what a database row / API response produces.
 */

import { occasionOf, type Occasion } from "./occasions";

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
  | "light-up-the-night"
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
  /** A short video of special memories, shown in bubbles by worlds that have a memories moment. */
  memories?: string;
  /** How many bubbles the memories video is split into (equal parts, 4 by default). */
  memoryParts?: number;
  /** A scene painted for this greeting from the sender's own description. */
  custom?: CustomScene;
}

/**
 * A card or film the sender described in their own words, painted for them
 * by /api/create. Only the finished pictures and the score's address travel
 * in the link; the player builds the animation from them.
 */
export interface CustomScene {
  kind: "card" | "film";
  title: string;
  /** Background paintings: one for a card, two for a film. */
  bg: string[];
  /** A painted character cut out on a transparent background, if there is one. */
  sprite?: string;
  /** The character's width / height, so it can be sized before it loads. */
  spriteAspect?: number;
  /** How the character arrives. */
  motion?: CustomMotion;
  /** Instrumental score written for the scene. */
  score?: string;
  /** Christmas unless set. */
  occasion?: Occasion;
}

export type CustomMotion = "walk-left" | "walk-right" | "fly" | "stand";
const MOTIONS: CustomMotion[] = ["walk-left", "walk-right", "fly", "stand"];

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

/** Pictures, like audio, may only come from our own Blob store. */
export function cleanImageUrl(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length > 400) return undefined;
  if (process.env.NODE_ENV !== "production" && /^\/[a-z0-9/_.-]+\.(webp|png|jpg)$/i.test(value)) return value;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && /^[a-z0-9]+\.public\.blob\.vercel-storage\.com$/i.test(url.hostname)) return url.href;
  } catch {
    // Not a URL.
  }
  return undefined;
}

export function cleanCustomScene(value: unknown): CustomScene | undefined {
  if (!value || typeof value !== "object") return undefined;
  const raw = value as Record<string, unknown>;
  const kind = raw.kind === "film" ? "film" : raw.kind === "card" ? "card" : undefined;
  const bg = (Array.isArray(raw.bg) ? raw.bg : []).map(cleanImageUrl).filter((u): u is string => !!u).slice(0, 2);
  if (!kind || !bg.length) return undefined;
  const aspect = typeof raw.spriteAspect === "number" && raw.spriteAspect > 0.1 && raw.spriteAspect < 10 ? raw.spriteAspect : undefined;
  const sprite = cleanImageUrl(raw.sprite);
  return {
    kind,
    title: cleanText(raw.title, 60) ?? "A Christmas Story",
    bg,
    sprite,
    spriteAspect: sprite ? (aspect ?? 0.7) : undefined,
    motion: MOTIONS.includes(raw.motion as CustomMotion) ? (raw.motion as CustomMotion) : "stand",
    score: cleanAudioUrl(raw.score),
    occasion: occasionOf(raw.occasion),
  };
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

const TRACK_IDS: TrackId[] = ["story-song", "story-music", "starlight-waltz", "silent-snowfall", "jingle-bells", "deck-the-halls", "we-wish-you", "silent-night", "light-up-the-night", "none"];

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
    memories: raw.memories === "" ? undefined : cleanAudioUrl(raw.memories) ?? base.memories,
    memoryParts:
      typeof raw.memoryParts === "number" && [4, 6].includes(raw.memoryParts) ? raw.memoryParts : base.memoryParts,
    custom: "custom" in raw ? cleanCustomScene(raw.custom) : base.custom,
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
