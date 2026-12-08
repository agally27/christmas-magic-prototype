import type { ComponentType } from "react";
import { PineBack, PineFront } from "./PineCard";
import { PostcardBack, PostcardFront } from "./PostcardCard";
import type { EnvelopeTheme } from "./Envelope";
import type { FaceProps } from "./shared";
import { WreathBack, WreathFront } from "./WreathCard";
import { RobinBack, RobinFront } from "./RobinCard";
import { CandleBack, CandleFront } from "./CandleCard";
import { ReindeerBack, ReindeerFront } from "./ReindeerCard";
import { BaubleBack, BaubleFront } from "./BaubleCard";
import { AuroraBack, AuroraFront } from "./AuroraCard";
import { SnowflakeBack, SnowflakeFront } from "./SnowflakeCard";
import { OwlsBack, OwlsFront } from "./OwlsCard";
import { MouseBack, MouseFront } from "./MouseCard";
import { FoxBack, FoxFront } from "./FoxCard";
import { HedgehogBack, HedgehogFront } from "./HedgehogCard";

export type CardId = "wreath" | "pine" | "postcard" | "robin" | "candles" | "reindeer" | "bauble" | "aurora" | "snowflakes" | "owls" | "mouse" | "fox" | "hedgehog";

export interface CardDesign {
  id: CardId;
  title: string;
  tagline: string;
  path: string;
  /** Width / height of the card. */
  aspect: number;
  /** Page background behind the card. */
  backdrop: string;
  envelope: EnvelopeTheme;
  Front: ComponentType<FaceProps>;
  Back: ComponentType<FaceProps>;
}

export const CARDS: Record<CardId, CardDesign> = {
  wreath: {
    id: "wreath",
    title: "Gilded Wreath",
    tagline: "A gold-leaf wreath draws itself, berries glint and gold dust rises.",
    path: "/cards/wreath",
    aspect: 5 / 7,
    backdrop: "radial-gradient(ellipse at 50% 45%, #1b2a3a 0%, #0b1220 60%, #05070f 100%)",
    envelope: { paper: "#efe4cb", liner: "#1c4a37", ink: "#23402f" },
    Front: WreathFront,
    Back: WreathBack,
  },
  pine: {
    id: "pine",
    title: "Starlit Pine",
    tagline: "A snowy fir with chasing lights, a pulsing star and shooting stars.",
    path: "/cards/pine",
    aspect: 5 / 7,
    backdrop: "radial-gradient(ellipse at 50% 40%, #1a2b5c 0%, #0a1230 60%, #04071a 100%)",
    envelope: { paper: "#e9eef9", liner: "#16285a", ink: "#1d2f5e" },
    Front: PineFront,
    Back: PineBack,
  },
  postcard: {
    id: "postcard",
    title: "Winter Postcard",
    tagline: "Red ink on cream: a village sketch with smoking chimneys and a postmark.",
    path: "/cards/postcard",
    aspect: 7 / 5,
    backdrop: "radial-gradient(ellipse at 50% 40%, #3a1f24 0%, #1d0f14 60%, #0c0609 100%)",
    envelope: { paper: "#f4ecd9", liner: "#ad2230", ink: "#ad2230" },
    Front: PostcardFront,
    Back: PostcardBack,
  },  robin: {
    id: "robin",
    title: "Robin & Holly",
    tagline: "A robin hops and tilts its head on a snowy branch as holly berries pop in.",
    path: "/cards/robin",
    aspect: 5 / 7,
    backdrop: "radial-gradient(ellipse at 50% 40%, #2c3b4a 0%, #18222d 60%, #0b1016 100%)",
    envelope: { paper: "#f4efe6", liner: "#8e1f2b", ink: "#6e1620" },
    Front: RobinFront,
    Back: RobinBack,
  },
  candles: {
    id: "candles",
    title: "Candlelight",
    tagline: "Three candles flicker on a pine garland, their warm glow breathing on the card.",
    path: "/cards/candles",
    aspect: 5 / 7,
    backdrop: "radial-gradient(ellipse at 50% 40%, #3a1218 0%, #1f080d 60%, #0d0306 100%)",
    envelope: { paper: "#f6ecd8", liner: "#5a1420", ink: "#5a1420" },
    Front: CandleFront,
    Back: CandleBack,
  },
  reindeer: {
    id: "reindeer",
    title: "Reindeer Moon",
    tagline: "Santa's sleigh and reindeer fly across a huge full moon above a sleeping forest.",
    path: "/cards/reindeer",
    aspect: 5 / 7,
    backdrop: "radial-gradient(ellipse at 50% 40%, #1a2b5c 0%, #0a1230 60%, #04071a 100%)",
    envelope: { paper: "#eef1f9", liner: "#142456", ink: "#142456" },
    Front: ReindeerFront,
    Back: ReindeerBack,
  },
  bauble: {
    id: "bauble",
    title: "Glass Bauble",
    tagline: "A red glass bauble swings on its ribbon as gold bands and snowflakes draw on.",
    path: "/cards/bauble",
    aspect: 5 / 7,
    backdrop: "radial-gradient(ellipse at 50% 40%, #23324f 0%, #101829 60%, #060912 100%)",
    envelope: { paper: "#f5ede0", liner: "#a01b2a", ink: "#7a1420" },
    Front: BaubleFront,
    Back: BaubleBack,
  },
  aurora: {
    id: "aurora",
    title: "Northern Lights",
    tagline: "Green and violet aurora ripple over snowy peaks and a glowing red cabin.",
    path: "/cards/aurora",
    aspect: 5 / 7,
    backdrop: "radial-gradient(ellipse at 50% 40%, #12324a 0%, #081a2c 60%, #030a14 100%)",
    envelope: { paper: "#eef6f4", liner: "#0b1d36", ink: "#12304a" },
    Front: AuroraFront,
    Back: AuroraBack,
  },
  snowflakes: {
    id: "snowflakes",
    title: "Paper Snowflakes",
    tagline: "Hand-cut paper snowflakes unfold and turn slowly on Scandinavian red.",
    path: "/cards/snowflakes",
    aspect: 5 / 7,
    backdrop: "radial-gradient(ellipse at 50% 40%, #4a1420 0%, #2a0a12 60%, #120408 100%)",
    envelope: { paper: "#fbf3ea", liner: "#b01f2c", ink: "#b01f2c" },
    Front: SnowflakeFront,
    Back: SnowflakeBack,
  },
  hedgehog: {
    id: "hedgehog",
    title: "Hedgehog's Gift",
    tagline: "A hedgehog in a red scarf pushes a present through the snow; a rabbit hops over and the tree lights up.",
    path: "/cards/hedgehog",
    aspect: 5 / 7,
    backdrop: "radial-gradient(ellipse at 50% 40%, #4a3f72 0%, #241d40 60%, #0f0b1e 100%)",
    envelope: { paper: "#fbf3e6", liner: "#a8303a", ink: "#6b2a24" },
    Front: HedgehogFront,
    Back: HedgehogBack,
  },
  fox: {
    id: "fox",
    title: "Little Fox's First Snow",
    tagline: "A sleeping fox cub is woken by the first snowflake, then pounces into a snowdrift.",
    path: "/cards/fox",
    aspect: 5 / 7,
    backdrop: "radial-gradient(ellipse at 50% 40%, #2a3c6c 0%, #131d3c 60%, #070b1a 100%)",
    envelope: { paper: "#f7f2ea", liner: "#c0541f", ink: "#7a3412" },
    Front: FoxFront,
    Back: FoxBack,
  },
  mouse: {
    id: "mouse",
    title: "The Mouse's Christmas Eve",
    tagline: "By a crackling fire, a little mouse hangs up its tiny sock, falls asleep, and a present appears.",
    path: "/cards/mouse",
    aspect: 5 / 7,
    backdrop: "radial-gradient(ellipse at 50% 40%, #4a1c18 0%, #26100c 60%, #120604 100%)",
    envelope: { paper: "#fbf1e2", liner: "#2f6b4a", ink: "#6b2a1e" },
    Front: MouseFront,
    Back: MouseBack,
  },
  owls: {
    id: "owls",
    title: "The Owls' Carol",
    tagline: "A family of owls sings a carol under the winter moon.",
    path: "/cards/owls",
    aspect: 5 / 7,
    backdrop: "#1a2350",
    envelope: { paper: "#f4f2ec", liner: "#1c2448", ink: "#1c2448" },
    Front: OwlsFront,
    Back: OwlsBack,
  },
};
