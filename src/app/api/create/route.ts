import { put } from "@vercel/blob";
import sharp from "sharp";
import { storageMode } from "@/lib/storage";
import type { CustomMotion, CustomScene } from "@/config/greeting";
import { occasionOf, type Occasion } from "@/config/occasions";

// Painting two or three pictures and writing a score takes one to three minutes.
export const maxDuration = 300;

/**
 * Pictures and music are the most expensive things the app makes, so the
 * limits are tight: a few creations per visitor an hour and a ceiling per
 * server instance. Both live in memory, so they are speed bumps; the real
 * cap is the spending limit on the keys.
 */
const WINDOW_MS = 60 * 60 * 1000;
const PER_VISITOR = 3;
const PER_INSTANCE = 40;
const recent = new Map<string, number[]>();
let all: number[] = [];

function allow(visitor: string) {
  const now = Date.now();
  all = all.filter((t) => now - t < WINDOW_MS);
  const times = (recent.get(visitor) ?? []).filter((t) => now - t < WINDOW_MS);
  if (times.length >= PER_VISITOR) return "visitor";
  if (all.length >= PER_INSTANCE) return "busy";
  times.push(now);
  all.push(now);
  recent.set(visitor, times);
  if (recent.size > 5000) recent.clear();
  return null;
}

/** A creation that failed doesn't count against the visitor. */
function refund(visitor: string) {
  recent.get(visitor)?.pop();
  all.pop();
}

/** The same house style as the hand-made painted films and cards. */
const STYLE =
  "Traditional hand-painted Christmas greeting card illustration, soft gouache and acrylic on textured paper, gentle painterly brushwork, warm glowing light, rich but soft colours, cosy and nostalgic, classic English storybook illustration. No text, no lettering, no signature, no watermark, no border.";
const SPRITE =
  "Hand-painted storybook character in soft gouache and acrylic, gentle painterly brushwork, warm soft light from the upper left, charming and expressive, classic English Christmas greeting card style. Shown whole from head to toe, standing, as a single isolated cut-out on a fully transparent background: no ground, no snow underneath, no cast shadow, no frame, no text.";
const SPRITE_FLY =
  "Hand-painted storybook character in soft gouache and acrylic, gentle painterly brushwork, warm soft light from the upper left, charming and expressive, classic English Christmas greeting card style. Shown whole, flying through the air, as a single isolated cut-out on a fully transparent background: no ground, no sky, no cast shadow, no frame, no text.";

/** For models that can't paint on a transparent background: a flat colour that is keyed out afterwards. */
const SPRITE_KEYED =
  "Hand-painted storybook character in soft gouache and acrylic, gentle painterly brushwork, warm soft light from the upper left, charming and expressive, classic English Christmas greeting card style. Shown whole from head to toe, standing, as a single isolated cut-out, centred with space around it, on a perfectly flat, uniform, pure magenta (#FF00FF) background: no ground, no snow underneath, no cast shadow, no frame, no text, and no magenta or pink anywhere on the character.";
const SPRITE_KEYED_FLY = SPRITE_KEYED.replace("standing", "flying through the air");

/** The prompts are written for Christmas; other occasions swap the words. */
function forOccasion(text: string, occasion: Occasion) {
  if (occasion === "christmas") return text;
  return text
    .replace(/Christmas greetings/g, "birthday greetings")
    .replace(/Christmas/g, "birthday")
    .replace("cosy and nostalgic", "joyful, cosy and nostalgic")
    .replace(/no snow underneath/g, "nothing underneath");
}

const IMAGE_MODEL = process.env.OPENAI_IMAGE_MODEL || "gpt-image-2";
const TEXT_MODEL = process.env.OPENAI_TEXT_MODEL || "gpt-5.4-mini";

interface Plan {
  title: string;
  scenes: string[];
  character: string;
  motion: CustomMotion;
  music: string;
}

const PLAN_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["title", "scenes", "character", "motion", "music"],
  properties: {
    title: { type: "string", description: "A short, warm title for the card or film, at most 6 words." },
    scenes: {
      type: "array",
      items: { type: "string" },
      description: "Background paintings, described for an illustrator: one for a card, two for a film (the story's opening and its happy ending).",
    },
    character: { type: "string", description: "The main character or group, described for an illustrator, or an empty string if the scene has no character." },
    motion: { type: "string", enum: ["walk-left", "walk-right", "fly", "stand"], description: "How the character arrives: walk-right walks in from the left edge heading right, walk-left walks in from the right edge heading left, fly flies across the sky, stand is already there." },
    music: { type: "string", description: "A short brief for an instrumental score that fits the scene's mood: instruments, tempo and feeling." },
  },
} as const;

function planningPrompt(kind: "card" | "film") {
  return `You plan hand-painted animated Christmas greetings. The sender describes what they would like; you turn it into a brief for an illustrator.

It will be a ${kind === "card" ? "portrait greeting card with ONE background painting" : "short animated film with TWO landscape background paintings: the opening, then the happy ending, in the same world"}, plus at most one painted character (a person, animal or small group) cut out separately and animated over the backgrounds.

Rules:
- Everything must be original. Never use characters, places, logos or designs from films, books, games, brands or other existing works, even if asked: invent an original equivalent in the same spirit. No real or famous people; ordinary people are fine, described by appearance only.
- Keep it warm and suitable for all ages. If the request is not suitable, quietly turn it into a gentle, wholesome Christmas scene.
- Backgrounds contain NO people or animals (the character is added separately). If there is a character, leave the ${kind === "card" ? "lower middle" : "lower middle third"} of the painting as open, clear ground (snow, a path, a floor or a rug) for them to stand on; for a flying character, leave open sky instead.
- Describe each background in 2-4 sentences: place, time of day, light, weather, colours and a few lovely details. Describe the character in 1-2 sentences: who they are, clothes and colours, pose.
- Do not mention art style, text or lettering: that is added for you.`;
}

async function plan(description: string, kind: "card" | "film", occasion: Occasion, key: string): Promise<Plan> {
  const res = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: TEXT_MODEL,
      input: [
        { role: "system", content: forOccasion(planningPrompt(kind), occasion) },
        { role: "user", content: description },
      ],
      text: { format: { type: "json_schema", name: "plan", schema: PLAN_SCHEMA, strict: true } },
    }),
    signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok) throw new Error(`plan ${res.status} ${(await res.text()).slice(0, 300)}`);
  const json = (await res.json()) as { output?: { type: string; content?: { type: string; text?: string }[] }[] };
  const text = json.output?.flatMap((o) => o.content ?? []).find((c) => c.type === "output_text")?.text;
  if (!text) throw new Error("plan: no text");
  const p = JSON.parse(text) as Plan;
  const wanted = kind === "card" ? 1 : 2;
  const scenes = p.scenes.filter((s) => s.trim()).slice(0, wanted);
  while (scenes.length < wanted) scenes.push(scenes[0] ?? description);
  return { ...p, title: p.title.slice(0, 60), scenes };
}

async function paint(prompt: string, size: string, transparent: boolean, key: string): Promise<Buffer> {
  const res = await fetch("https://api.openai.com/v1/images/generations", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: IMAGE_MODEL,
      prompt,
      size,
      quality: "high",
      n: 1,
      ...(transparent ? { background: "transparent", output_format: "png" } : { output_format: "jpeg" }),
    }),
    signal: AbortSignal.timeout(240_000),
  });
  if (!res.ok) {
    const detail = (await res.text()).slice(0, 400);
    throw new Error(/moderation|safety/i.test(detail) ? "moderation" : `image ${res.status} ${detail}`);
  }
  const json = (await res.json()) as { data: { b64_json: string }[] };
  return Buffer.from(json.data[0].b64_json, "base64");
}

/** Whether the image model has refused transparent backgrounds; remembered for this instance. */
let noTransparency = false;

/** A cut-out character: painted on transparency where the model can, otherwise on magenta and keyed out. */
async function paintSprite(description: string, motion: CustomMotion, occasion: Occasion, key: string): Promise<Buffer> {
  const flying = motion === "fly";
  // Walkers face the way they walk, so they don't go backwards.
  const facing = motion === "walk-right" ? " Seen side-on, facing and walking towards the right." : motion === "walk-left" ? " Seen side-on, facing and walking towards the left." : flying ? " Flying towards the right." : "";
  const character = description + facing;
  if (!noTransparency) {
    try {
      return await paint(`${character} ${forOccasion(flying ? SPRITE_FLY : SPRITE, occasion)}`, "1024x1024", true, key);
    } catch (e) {
      if (!(e instanceof Error && /transparent/i.test(e.message))) throw e;
      noTransparency = true;
    }
  }
  const flat = await paint(`${character} ${forOccasion(flying ? SPRITE_KEYED_FLY : SPRITE_KEYED, occasion)}`, "1024x1024", false, key);
  return keyOut(flat);
}

/**
 * Removes a flat background colour: pixels close to the corner colour become
 * transparent, those a little further blend into the outline, and the
 * colour's tint is taken out of the edges (fur, hair, snow).
 */
async function keyOut(input: Buffer): Promise<Buffer> {
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const n = w * h;
  // The key colour: the average of the four corners.
  const corners = [0, w - 1, (h - 1) * w, n - 1];
  const key = [0, 1, 2].map((c) => corners.reduce((sum, i) => sum + data[i * 4 + c], 0) / 4);
  const HARD = 80; // Certainly background.
  const SOFT = 150; // Blends into the outline.
  for (let i = 0; i < n; i++) {
    const o = i * 4;
    const d = Math.hypot(data[o] - key[0], data[o + 1] - key[1], data[o + 2] - key[2]);
    if (d < HARD) data[o + 3] = 0;
    else if (d < SOFT) {
      const a = (d - HARD) / (SOFT - HARD);
      data[o + 3] = Math.round(255 * a);
      for (let c = 0; c < 3; c++) data[o + c] = Math.max(0, Math.min(255, Math.round((data[o + c] - key[c] * (1 - a)) / a)));
    }
  }
  // Pixels within a few pixels of the background lose any magenta cast.
  const near = new Uint8Array(n);
  for (let i = 0; i < n; i++) if (data[i * 4 + 3] < 128) near[i] = 4;
  for (let pass = 0; pass < 2; pass++) {
    // Two sweeps spread "distance to background" a few pixels inward.
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const best = Math.max(near[i], x > 0 ? near[i - 1] - 1 : 0, y > 0 ? near[i - w] - 1 : 0);
        near[i] = Math.max(0, best);
      }
    for (let y = h - 1; y >= 0; y--)
      for (let x = w - 1; x >= 0; x--) {
        const i = y * w + x;
        const best = Math.max(near[i], x < w - 1 ? near[i + 1] - 1 : 0, y < h - 1 ? near[i + w] - 1 : 0);
        near[i] = Math.max(0, best);
      }
  }
  for (let i = 0; i < n; i++) {
    if (!near[i]) continue;
    const o = i * 4;
    const m = Math.min(data[o], data[o + 2]) - data[o + 1];
    if (m > 0) {
      data[o] -= m;
      data[o + 2] -= m;
    }
  }
  return sharp(data, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
}

async function score(brief: string, seconds: number, occasion: Occasion, key: string): Promise<ArrayBuffer | null> {
  const res = await fetch("https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128", {
    method: "POST",
    headers: { "xi-api-key": key, "Content-Type": "application/json" },
    body: JSON.stringify({
      model_id: "music_v2_5",
      prompt: forOccasion(`Instrumental only, no vocals. An original, warm Christmas score for a hand-painted animated greeting card, gently building to a magical moment and ending softly. ${brief}`, occasion),
      music_length_ms: seconds * 1000,
      force_instrumental: true,
    }),
    signal: AbortSignal.timeout(200_000),
  }).catch(() => null);
  if (!res?.ok) {
    if (res) console.error("ElevenLabs score", res.status, (await res.text()).slice(0, 300));
    return null;
  }
  return res.arrayBuffer();
}

/** Saves a finished file: to Vercel Blob, or under public/ while developing without a store. */
async function save(name: string, data: Buffer | ArrayBuffer, contentType: string, local: boolean) {
  if (local) {
    const { writeFile, mkdir } = await import("node:fs/promises");
    const file = `${name.replace(/\W+/g, "-")}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}.${contentType.split("/")[1].replace("mpeg", "mp3")}`;
    await mkdir("public/dev-narration", { recursive: true });
    await writeFile(`public/dev-narration/${file}`, Buffer.from(data as ArrayBuffer));
    return `/dev-narration/${file}`;
  }
  const ext = contentType === "audio/mpeg" ? "mp3" : "webp";
  const blob = await put(`create/${name}.${ext}`, Buffer.from(data as ArrayBuffer), { access: "public", contentType, addRandomSuffix: true });
  return blob.url;
}

/**
 * Paints a card or a short film from the sender's own description, in the
 * same style as the hand-made ones: plans the scene with a language model,
 * paints the backgrounds and a cut-out character, optionally writes an
 * instrumental score, stores it all and returns a `CustomScene` for the link.
 */
export async function POST(request: Request) {
  const openai = process.env.OPENAI_API_KEY;
  const eleven = process.env.ELEVENLABS_API_KEY;
  const local = process.env.NODE_ENV === "development" && process.env.NARRATION_DEV_LOCAL === "1";
  if (!openai || (!storageMode() && !local)) {
    return Response.json({ error: "Creating your own isn't switched on yet." }, { status: 503 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Bad request." }, { status: 400 });
  }
  const description = typeof body.description === "string" ? body.description.replace(/\s+/g, " ").trim().slice(0, 500) : "";
  const kind = body.kind === "film" ? "film" : "card";
  const wantScore = body.music !== "custom";
  const occasion = occasionOf(body.occasion);
  if (description.length < 8) return Response.json({ error: "Describe your scene in a few more words." }, { status: 400 });

  const visitor = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const blocked = allow(visitor);
  if (blocked) {
    return Response.json(
      { error: blocked === "visitor" ? "You've made a few already! Please try again in a little while." : "The painters are busy. Please try again in a few minutes." },
      { status: 429 },
    );
  }

  try {
    const p = await plan(description, kind, occasion, openai);
    const size = kind === "card" ? "1024x1536" : "2048x1152";
    const hasCharacter = p.character.trim().length > 0;

    const [backgrounds, sprite, music] = await Promise.all([
      Promise.all(p.scenes.map((s) => paint(`${s} ${forOccasion(STYLE, occasion)}`, size, false, openai))),
      hasCharacter ? paintSprite(p.character, p.motion, occasion, openai).catch((e) => (console.error("sprite", e), null)) : null,
      wantScore && eleven ? score(p.music, kind === "card" ? 40 : 45, occasion, eleven) : null,
    ]);

    // Pictures are stored as WebP: much smaller, so the card opens quickly.
    const bgFiles = await Promise.all(backgrounds.map((b) => sharp(b).webp({ quality: 82 }).toBuffer()));
    let spriteFile: Buffer | null = null;
    let spriteAspect: number | undefined;
    if (sprite) {
      // Trim the empty margins so the character's feet sit on the ground.
      const trimmed = await sharp(sprite).trim({ threshold: 1 }).webp({ quality: 85, alphaQuality: 90 }).toBuffer({ resolveWithObject: true });
      spriteFile = trimmed.data;
      spriteAspect = Math.round((trimmed.info.width / trimmed.info.height) * 1000) / 1000;
    }

    const [bg, spriteUrl, scoreUrl] = await Promise.all([
      Promise.all(bgFiles.map((f, i) => save(`scene-${i + 1}`, f, "image/webp", local))),
      spriteFile ? save("character", spriteFile, "image/webp", local) : undefined,
      music ? save("score", music, "audio/mpeg", local) : undefined,
    ]);

    const scene: CustomScene = {
      kind,
      occasion,
      title: p.title,
      bg,
      sprite: spriteUrl,
      spriteAspect,
      motion: spriteUrl ? p.motion : "stand",
      score: scoreUrl,
    };
    return Response.json({ scene });
  } catch (e) {
    refund(visitor);
    const message = e instanceof Error ? e.message : String(e);
    console.error("create", message);
    return Response.json(
      {
        // A short, safe hint for whoever runs the site (never the key or the raw reply).
        reason: reasonFor(message),
        error:
          message === "moderation"
            ? "The painters couldn't paint that one. Try describing it a little differently."
            : "Your scene couldn't be painted just now. Please try again.",
      },
      { status: 502 },
    );
  }
}

/** Sorts a failure into a cause the site owner can act on. */
function reasonFor(message: string) {
  if (message === "moderation") return "moderation";
  if (/^(plan|image) 401/.test(message)) return "openai-key-rejected";
  if (/insufficient_quota|billing/i.test(message)) return "openai-no-credit";
  if (/verif/i.test(message)) return "openai-org-not-verified";
  if (/^(plan|image) 429/.test(message)) return "openai-rate-limited";
  if (/^(plan|image) 403/.test(message)) return "openai-permission";
  if (/^(plan|image) 404/.test(message) || /model/i.test(message)) return "openai-model";
  if (/^plan/.test(message)) return "openai-plan";
  if (/^image/.test(message)) return "openai-image";
  return "other";
}
