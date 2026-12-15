import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { EXAMPLE_GREETING, normaliseGreeting, type GreetingConfig } from "@/config/greeting";
import { applyLinkParams } from "@/config/loadGreeting";
import { FORMATS, shareTitle, type FormatId } from "@/config/formats";

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export function toParams(raw: Record<string, string | string[] | undefined>) {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(raw)) if (typeof v === "string") params.set(k, v);
  return params;
}

/** Server-side greeting resolution (same rules as the client, minus fetch). */
export async function resolveGreeting(params: URLSearchParams): Promise<GreetingConfig> {
  let base = EXAMPLE_GREETING;
  const id = params.get("greeting");
  if (id && /^[a-z0-9-]{1,64}$/i.test(id)) {
    try {
      base = normaliseGreeting(JSON.parse(await readFile(join(process.cwd(), "public/greetings", `${id}.json`), "utf8")), base);
    } catch {
      // Unknown id: fall back to the example.
    }
  }
  return applyLinkParams(params, base);
}

export async function originFromHeaders() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/**
 * Link previews for WhatsApp, iMessage, email and social apps: the title
 * names the recipient and the image is drawn for this greeting.
 */
export async function shareMetadata(format: FormatId, searchParams: SearchParams): Promise<Metadata> {
  const params = toParams(await searchParams);
  const config = await resolveGreeting(params);
  const origin = await originFromHeaders();
  const image = `${origin}/api/og?${new URLSearchParams({ ...Object.fromEntries(params), format }).toString()}`;
  const title = shareTitle(config, FORMATS[format].occasion);
  const description = `From ${config.senderName} · ${FORMATS[format].title} · open with sound on`;
  return {
    metadataBase: new URL(origin),
    title,
    description,
    openGraph: { title, description, type: "website", images: [{ url: image, width: 1200, height: 630, alt: title }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}
