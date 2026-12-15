import type { Metadata } from "next";
import { shareTitle } from "@/config/formats";
import { CustomRoute } from "@/custom/CustomRoute";
import { originFromHeaders, resolveGreeting, toParams, type SearchParams } from "../share-metadata";

/** Link previews show the painting made for this greeting. */
export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const config = await resolveGreeting(toParams(await searchParams));
  const origin = await originFromHeaders();
  const title = shareTitle(config, config.custom?.occasion);
  const description = `From ${config.senderName} · ${config.custom?.title ?? "A painted greeting"} · open with sound on`;
  const image = config.custom?.bg[0];
  return {
    metadataBase: new URL(origin),
    title,
    description,
    robots: { index: false },
    openGraph: { title, description, type: "website", ...(image ? { images: [{ url: image, alt: title }] } : {}) },
    twitter: { card: image ? "summary_large_image" : "summary", title, description, ...(image ? { images: [image] } : {}) },
  };
}

export default function Page() {
  return <CustomRoute />;
}
