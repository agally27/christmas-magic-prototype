import type { GreetingConfig } from "./greeting";
import { OCCASIONS, type Occasion } from "./occasions";

export type FormatId = "village" | "lanterns" | "snow-globe" | "ice-palace" | "gift" | "starlit-tree" | "cabin" | "forest" | "wreath" | "pine" | "postcard" | "robin" | "candles" | "reindeer" | "bauble" | "aurora" | "snowflakes" | "hedgehog" | "fox" | "mouse" | "owls" | "robins-way" | "lost-mitten" | "toyshop" | "sleigh-ride" | "badger-star" | "skating-pond" | "starwatch" | "tinsel-kittens" | "carol-singers" | "runaway-letter" | "lighthouse" | "gingerbread-mice" | "mistletoe-mice" | "stable-star" | "snow-squirrel" | "wren-wreath" | "pub-crawl" | "frozen-lake" | "ice-rink" | "village-lights" | "home-station" | "snow-friend" | "birthday-gift" | "wishing-cake" | "birthday-cake" | "birthday-balloons" | "birthday-wish" | "birthday-present";

/** Every way a greeting can be sent. Plain data, safe for server and client. */
/** `hidden` formats still play from their link but are not offered in the studio. */
export const FORMATS: Record<FormatId, { title: string; path: string; kind: "world" | "card"; hidden?: boolean; occasion?: Occasion }> = {
  village: { title: "Winter Village", path: "/village", kind: "world" },
  lanterns: { title: "Lantern Night", path: "/lanterns", kind: "world" },
  "snow-globe": { title: "Snow Globe", path: "/snow-globe", kind: "world" },
  "ice-palace": { title: "Ice Palace", path: "/ice-palace", kind: "world" },
  "gift": { title: "The Gift", path: "/gift", kind: "world" },
  "starlit-tree": { title: "The Starlit Tree", path: "/starlit-tree", kind: "world" },
  "cabin": { title: "Cosy Cabin", path: "/cabin", kind: "world" },
  "ice-rink": { title: "Meet on the Ice", path: "/ice-rink", kind: "world", hidden: true },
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
  "robins-way": { title: "The Robin's Way Home", path: "/films/robins-way", kind: "world" },
  "lost-mitten": { title: "The Lost Mitten", path: "/films/lost-mitten", kind: "world" },
  toyshop: { title: "Midnight at the Toyshop", path: "/films/toyshop", kind: "world" },
  "sleigh-ride": { title: "The Sleigh Ride", path: "/films/sleigh-ride", kind: "world" },
  "badger-star": { title: "The Badgers' Star", path: "/cards/badger-star", kind: "card" },
  "skating-pond": { title: "The Skating Pond", path: "/cards/skating-pond", kind: "card" },
  starwatch: { title: "Starwatch", path: "/cards/starwatch", kind: "card" },
  "tinsel-kittens": { title: "Tinsel Kittens", path: "/cards/tinsel-kittens", kind: "card" },
  "carol-singers": { title: "The Carol Singers", path: "/films/carol-singers", kind: "world" },
  "runaway-letter": { title: "The Runaway Letter", path: "/films/runaway-letter", kind: "world" },
  lighthouse: { title: "The Lighthouse Keeper's Christmas", path: "/films/lighthouse", kind: "world" },
  "gingerbread-mice": { title: "The Gingerbread Mice", path: "/films/gingerbread-mice", kind: "world" },
  "mistletoe-mice": { title: "Under the Mistletoe", path: "/cards/mistletoe-mice", kind: "card" },
  "stable-star": { title: "The Stable Star", path: "/cards/stable-star", kind: "card" },
  "snow-squirrel": { title: "A Hat for the Snowman", path: "/cards/snow-squirrel", kind: "card" },
  "frozen-lake": { title: "The Star Over the Lake", path: "/films/frozen-lake", kind: "world" },
  "snow-friend": { title: "The Snow Friend", path: "/films/snow-friend", kind: "world" },
  "pub-crawl": { title: "The Christmas Pub Crawl", path: "/films/pub-crawl", kind: "world", hidden: true },
  "wren-wreath": { title: "The Wren and the Wreath", path: "/cards/wren-wreath", kind: "card" },
  "village-lights": { title: "Lights in the Snow", path: "/cards/village-lights", kind: "card" },
  "home-station": { title: "Home for Christmas", path: "/cards/home-station", kind: "card" },
  "birthday-gift": { title: "The Birthday Present", path: "/birthday-gift", kind: "world", occasion: "birthday" },
  "wishing-cake": { title: "The Wishing Cake", path: "/wishing-cake", kind: "world", occasion: "birthday" },
  "birthday-cake": { title: "The Birthday Cake", path: "/cards/birthday-cake", kind: "card", occasion: "birthday" },
  "birthday-balloons": { title: "Up, Up and Away", path: "/cards/birthday-balloons", kind: "card", occasion: "birthday" },
  "birthday-wish": { title: "Make a Wish", path: "/cards/birthday-wish", kind: "card", occasion: "birthday" },
  "birthday-present": { title: "The Present", path: "/cards/birthday-present", kind: "card", occasion: "birthday" },
};

/** Picture used for link previews and thumbnails, in /public/previews. */
export function previewImage(format: FormatId, config: Pick<GreetingConfig, "globe">) {
  if (format === "snow-globe" && config.globe && config.globe !== "village") return `/previews/snow-globe-${config.globe}.jpg`;
  return FORMATS[format].kind === "card" ? `/previews/card-${format}.jpg` : `/previews/${format}.jpg`;
}

/** The words that travel with the link. */
export function shareTitle(config: GreetingConfig, occasion: Occasion = "christmas") {
  return `A ${OCCASIONS[occasion].gift} for ${config.recipientName}`;
}

export function shareText(config: GreetingConfig, occasion: Occasion = "christmas") {
  return `${config.recipientName}, ${config.senderName} sent you a little ${OCCASIONS[occasion].gift} ✨ Open it with your sound on:`;
}
