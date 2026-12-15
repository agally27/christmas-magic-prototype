import { head } from "@vercel/blob";

/** A short link: looks up the greeting it stands for and sends the visitor there. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let target = "/";
  if (/^[A-Za-z0-9]{6,16}$/.test(id)) {
    try {
      const meta = await head(`links/${id}.json`);
      const res = await fetch(meta.url, { cache: "no-store" });
      const { path } = (await res.json()) as { path?: unknown };
      if (typeof path === "string" && path.startsWith("/") && !path.startsWith("//")) target = path;
    } catch {
      // Unknown link: fall through to the studio.
    }
  }
  return Response.redirect(new URL(target, request.url), 307);
}
