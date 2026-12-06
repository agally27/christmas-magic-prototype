import { put } from "@vercel/blob";
import { storageMode } from "@/lib/storage";
import { FORMATS, type FormatId } from "@/config/formats";
import { SONG_STYLES, compositionPlan, singableName, type SongStyle } from "@/audio/songbook";

// Writing a song usually takes 5–30 seconds.
export const maxDuration = 120;

/**
 * Songs cost far more than narration, so the limits are tighter: a few per
 * visitor an hour, and a ceiling per server instance. Both live in memory,
 * so they are speed bumps; the real cap is the credit limit on the key.
 */
const WINDOW_MS = 60 * 60 * 1000;
const PER_VISITOR = 3;
const PER_INSTANCE = 60;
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

/**
 * Writes a personalised song with ElevenLabs Music, inspired by the chosen
 * scene and with the recipient's name in the lyrics, then stores the MP3 in
 * Vercel Blob and returns its URL.
 */
export async function POST(request: Request) {
  const key = process.env.ELEVENLABS_API_KEY;
  const local = process.env.NODE_ENV === "development" && process.env.NARRATION_DEV_LOCAL === "1";
  if (!key || (!storageMode() && !local)) {
    return Response.json({ error: "Song writing isn't switched on yet." }, { status: 503 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Bad request." }, { status: 400 });
  }
  const format = (typeof body.format === "string" && body.format in FORMATS ? body.format : "village") as FormatId;
  const style = (typeof body.style === "string" && body.style in SONG_STYLES ? body.style : "magical") as SongStyle;
  const name = singableName(typeof body.recipientName === "string" ? body.recipientName : "");
  if (!name) return Response.json({ error: "Add their name first, so it can go in the song." }, { status: 400 });

  const visitor = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const blocked = allow(visitor);
  if (blocked) {
    return Response.json(
      { error: blocked === "visitor" ? "You've written a few songs already! Please try again in a little while." : "The songwriter is busy. Please try again in a few minutes." },
      { status: 429 },
    );
  }

  const res = await fetch("https://api.elevenlabs.io/v1/music?output_format=mp3_48000_192", {
    method: "POST",
    headers: { "xi-api-key": key, "Content-Type": "application/json" },
    body: JSON.stringify({ model_id: "music_v2_5", composition_plan: compositionPlan(format, style, name) }),
    signal: AbortSignal.timeout(110_000),
  }).catch((e: unknown) => e as Error);

  if (res instanceof Error || !res.ok) {
    const detail = res instanceof Error ? res.message : (await res.text()).slice(0, 400);
    console.error("ElevenLabs music", res instanceof Error ? "" : res.status, detail);
    // A name ElevenLabs won't sing (for example a famous artist's) comes back as a bad prompt.
    const badPrompt = /bad_prompt|bad_composition_plan/.test(detail);
    return Response.json(
      { error: badPrompt ? "The songwriter couldn't use that name. Try a nickname or first name." : "The song couldn't be written just now. Please try again." },
      { status: 502 },
    );
  }
  const audio = await res.arrayBuffer();
  const title = `${name}'s Christmas Song`;

  if (local) {
    // Development only: save under public/ so it plays without a Blob store.
    const { writeFile, mkdir } = await import("node:fs/promises");
    const file = `song-${Date.now().toString(36)}.mp3`;
    await mkdir("public/dev-narration", { recursive: true });
    await writeFile(`public/dev-narration/${file}`, Buffer.from(audio));
    return Response.json({ url: `/dev-narration/${file}`, title });
  }

  const blob = await put("song/written.mp3", audio, { access: "public", contentType: "audio/mpeg", addRandomSuffix: true });
  return Response.json({ url: blob.url, title });
}
