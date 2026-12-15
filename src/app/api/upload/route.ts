import { issueSignedToken } from "@vercel/blob";
import { handleUpload, handleUploadPresigned, type HandleUploadBody, type HandleUploadPresignedBody } from "@vercel/blob/client";
import { storageMode } from "@/lib/storage";

/** Upload limits, by the folder the studio uploads into. */
const LIMITS: Record<string, number> = {
  "voice/": 8 * 1024 * 1024,
  "song/": 20 * 1024 * 1024,
  "memories/": 60 * 1024 * 1024,
};

/** Audio everywhere, except the memories folder, which takes short videos. */
function typesFor(pathname: string) {
  return pathname.startsWith("memories/") ? ["video/mp4", "video/quicktime", "video/webm"] : ["audio/*"];
}

function limitFor(pathname: string) {
  const folder = Object.keys(LIMITS).find((f) => pathname.startsWith(f));
  if (!folder) throw new Error("Only voice messages, songs and memories videos can be uploaded.");
  return LIMITS[folder];
}

/** Lets the studio know whether uploads, and the ElevenLabs extras, are available. */
export async function GET() {
  const mode = storageMode();
  const devLocal = process.env.NODE_ENV === "development" && process.env.NARRATION_DEV_LOCAL === "1";
  const voice = !!process.env.ELEVENLABS_API_KEY && (!!mode || devLocal);
  const create = !!process.env.OPENAI_API_KEY && (!!mode || devLocal);
  return Response.json({ enabled: !!mode, mode, narration: voice, songs: voice, create });
}

/**
 * Lets the studio upload a voice message or a song straight to Vercel Blob.
 * Only audio (and short videos for memories) is accepted, size-capped, and each file gets a random,
 * unguessable name. Works with both kinds of store: a read-write token
 * (client tokens) or OIDC (presigned upload URLs).
 */
export async function POST(request: Request) {
  const mode = storageMode();
  if (!mode) return Response.json({ error: "Audio uploads aren't switched on yet." }, { status: 503 });
  try {
    const body = (await request.json()) as HandleUploadBody | HandleUploadPresignedBody;
    if (body.type === "blob.generate-presigned-url" || (mode === "oidc" && body.type === "blob.upload-completed")) {
      const result = await handleUploadPresigned({
        body: body as HandleUploadPresignedBody,
        request,
        getSignedToken: async (pathname) => {
          const options = { allowedContentTypes: typesFor(pathname), maximumSizeInBytes: limitFor(pathname) };
          const token = await issueSignedToken({ pathname, operations: ["put"], validUntil: Date.now() + 10 * 60 * 1000, ...options });
          return { token, urlOptions: { ...options, addRandomSuffix: true } };
        },
      });
      return Response.json(result);
    }
    const result = await handleUpload({
      body: body as HandleUploadBody,
      request,
      onBeforeGenerateToken: async (pathname) => ({
        allowedContentTypes: typesFor(pathname),
        maximumSizeInBytes: limitFor(pathname),
        addRandomSuffix: true,
      }),
    });
    return Response.json(result);
  } catch (error) {
    console.error("upload", error);
    return Response.json({ error: error instanceof Error ? error.message : "Upload failed." }, { status: 400 });
  }
}
