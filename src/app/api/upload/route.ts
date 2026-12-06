import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";

/** Upload limits, by the folder the studio uploads into. */
const LIMITS: Record<string, number> = {
  "voice/": 8 * 1024 * 1024,
  "song/": 20 * 1024 * 1024,
};

/**
 * Issues short-lived tokens so the studio can upload a voice message or a
 * song straight to Vercel Blob. Only audio is accepted, size-capped, and each
 * file gets a random, unguessable name.
 */
/** Lets the studio know whether uploads are available. */
export async function GET() {
  return Response.json({ enabled: !!process.env.BLOB_READ_WRITE_TOKEN });
}

export async function POST(request: Request) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return Response.json({ error: "Audio uploads aren't switched on yet." }, { status: 503 });
  }
  try {
    const body = (await request.json()) as HandleUploadBody;
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        const folder = Object.keys(LIMITS).find((f) => pathname.startsWith(f));
        if (!folder) throw new Error("Only voice messages and songs can be uploaded.");
        return {
          allowedContentTypes: ["audio/*"],
          maximumSizeInBytes: LIMITS[folder],
          addRandomSuffix: true,
        };
      },
    });
    return Response.json(result);
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Upload failed." }, { status: 400 });
  }
}
