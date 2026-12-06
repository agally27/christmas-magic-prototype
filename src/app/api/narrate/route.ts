import { put } from "@vercel/blob";
import { storageMode } from "@/lib/storage";
import { NARRATOR, narrationScript } from "@/audio/narration";

// Reading a long message aloud takes a few seconds.
export const maxDuration = 30;

const LIMITS = { name: 60, message: 400, subtitle: 120 };

/**
 * A simple per-visitor limit, so nobody can run up the ElevenLabs bill. It
 * lives in memory, so it resets when the server restarts and is counted per
 * server instance: a speed bump, not a wall. The real cap is the spending
 * limit on the ElevenLabs account.
 */
const WINDOW_MS = 60 * 60 * 1000;
const PER_VISITOR = 8;
const recent = new Map<string, number[]>();

function allow(visitor: string) {
  const now = Date.now();
  const times = (recent.get(visitor) ?? []).filter((t) => now - t < WINDOW_MS);
  if (times.length >= PER_VISITOR) return false;
  times.push(now);
  recent.set(visitor, times);
  if (recent.size > 5000) recent.clear();
  return true;
}

function text(value: unknown, max: number) {
  return typeof value === "string" ? value.replace(/\r\n/g, "\n").trim().slice(0, max) : "";
}

/**
 * Reads the greeting aloud with ElevenLabs and stores the MP3 in Vercel Blob,
 * returning its URL, which then plays like a recorded voice message.
 */
export async function POST(request: Request) {
  const key = process.env.ELEVENLABS_API_KEY;
  const local = process.env.NODE_ENV === "development" && process.env.NARRATION_DEV_LOCAL === "1";
  if (!key || (!storageMode() && !local)) {
    return Response.json({ error: "Reading messages aloud isn't switched on yet." }, { status: 503 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Bad request." }, { status: 400 });
  }
  const input = {
    recipientName: text(body.recipientName, LIMITS.name),
    senderName: text(body.senderName, LIMITS.name),
    message: text(body.message, LIMITS.message),
    subtitle: text(body.subtitle, LIMITS.subtitle),
  };
  if (!input.recipientName || !input.senderName || !input.message) {
    return Response.json({ error: "Add their name, your name and a message first." }, { status: 400 });
  }

  const visitor = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (!allow(visitor)) {
    return Response.json({ error: "That's a lot of readings! Please try again in a little while." }, { status: 429 });
  }

  const tts = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${NARRATOR.id}?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": key, "Content-Type": "application/json" },
    body: JSON.stringify({
      text: narrationScript(input),
      model_id: "eleven_multilingual_v2",
      voice_settings: { stability: 0.55, similarity_boost: 0.75, style: 0.25 },
    }),
  });
  if (!tts.ok) {
    console.error("ElevenLabs", tts.status, (await tts.text()).slice(0, 300));
    return Response.json({ error: "The narrator couldn't read that just now. Please try again." }, { status: 502 });
  }
  const audio = await tts.arrayBuffer();

  if (local) {
    // Development only: save under public/ so it plays without a Blob store.
    const { writeFile, mkdir } = await import("node:fs/promises");
    const name = `${Date.now().toString(36)}.mp3`;
    await mkdir("public/dev-narration", { recursive: true });
    await writeFile(`public/dev-narration/${name}`, Buffer.from(audio));
    return Response.json({ url: `/dev-narration/${name}` });
  }

  const blob = await put("narration/message.mp3", audio, {
    access: "public",
    contentType: "audio/mpeg",
    addRandomSuffix: true,
  });
  return Response.json({ url: blob.url });
}
