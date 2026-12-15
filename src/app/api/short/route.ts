import { put } from "@vercel/blob";
import { FORMATS } from "@/config/formats";
import { storageMode } from "@/lib/storage";

/** Only links to our own greetings can be shortened. */
const PATHS = new Set([...Object.values(FORMATS).map((f) => f.path), "/yours"]);
const ALPHABET = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function newId(length = 8) {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}

/**
 * Turns a long greeting link (everything is packed into `?g=`) into a short
 * one, `/s/<id>`, that is easy to copy and paste. The long path is stored in
 * Vercel Blob under an unguessable id.
 */
export async function POST(request: Request) {
  if (!storageMode()) return Response.json({ error: "Short links aren't switched on yet." }, { status: 503 });
  let path: unknown;
  try {
    ({ path } = (await request.json()) as { path?: unknown });
  } catch {
    return Response.json({ error: "Bad request." }, { status: 400 });
  }
  if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//") || path.length > 12000) {
    return Response.json({ error: "Bad link." }, { status: 400 });
  }
  const url = new URL(path, "https://greeting.invalid");
  if (!PATHS.has(url.pathname)) return Response.json({ error: "Bad link." }, { status: 400 });

  const id = newId();
  await put(`links/${id}.json`, JSON.stringify({ path: url.pathname + url.search }), {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: false,
  });
  return Response.json({ path: `/s/${id}` });
}
