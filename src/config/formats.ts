import type { GreetingConfig } from "./greeting";

export type FormatId = "village" | "lanterns" | "snow-globe" | "ice-palace" | "gift" | "cabin" | "forest" | "wreath" | "pine" | "postcard" | "robin" | "candles" | "reindeer" | "bauble" | "aurora" | "snowflakes" | "hedgehog" | "fox" | "mouse" | "owls";

/** Every way a greeting can be sent. Plain data, safe for server and client. */
export const FORMATS: Record<FormatId, { title: string; path: string; kind: "world" | "card" }> = {
  village: { title: "Winter Village", path: "/village", kind: "world" },
  lanterns: { title: "Lantern Night", path: "/lanterns", kind: "world" },
  "snow-globe": { title: "Snow Globe", path: "/snow-globe", kind: "world" },
  "ice-palace": { title: "Ice Palace", path: "/ice-palace", kind: "world" },
  "gift": { title: "The Gift", path: "/gift", kind: "world" },
  "cabin": { title: "Cosy Cabin", path: "/cabin", kind: "world" },
  "forest": { title: "Firefly Forest", path: "/forest", kind: "world" },
  wreath: { title: "Gilded Wreath", path: "/cards/wreath", kind: "card" },
  pine: { title: "Starlit Pine", path: "/cards/pine", kind: "card" },
  postcard: { title: "Winter Postcard", path: "/cards/postcard", kind: "card" },
  robin: { title: "Robin & Holly", path: "/cards/robin", kind: "card" },
  candles: { title: "Candlelight", path: "/cards/candles", kind: "card" },
  reindeer: { title: "Reindeer Moon", path: "/cards/reindeer", kind: "card" },
  bauble: { title: "Glass Bauble", path: "/cards/bauble", kind: "card" },
  aurora: { title: "Northern Lights", path: "/cards/aurora", kind: "card" },
  snowflakes: { title: "Paper Snowflakes", path: "/cards/snowflakes", kind: "card" },
  owls: { title: "The Owls' Carol", path: "/cards/owls", kind: "card" },
  mouse: { title: "The Mouse's Christmas Eve", path: "/cards/mouse", kind: "card" },
  fox: { title: "Little Fox's First Snow", path: "/cards/fox", kind: "card" },
  hedgehog: { title: "Hedgehog's Gift", path: "/cards/hedgehog", kind: "card" },
};

/** Picture used for link previews and thumbnails, in /public/previews. */
export function previewImage(format: FormatId, config: Pick<GreetingConfig, "globe">) {
  if (format === "snow-globe" && config.globe && config.globe !== "village") return `/previews/snow-globe-${config.globe}.jpg`;
  return FORMATS[format].kind === "card" ? `/previews/card-${format}.jpg` : `/previews/${format}.jpg`;
}

/** The words that travel with the link. */
export function shareTitle(config: GreetingConfig) {
  return `A Christmas gift for ${config.recipientName}`;
}

export function shareText(config: GreetingConfig) {
  return `${config.recipientName}, ${config.senderName} sent you a little Christmas gift ✨ Open it with your sound on:`;
}
