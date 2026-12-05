import type { ComponentType } from "react";
import { PineBack, PineFront } from "./PineCard";
import { PostcardBack, PostcardFront } from "./PostcardCard";
import type { EnvelopeTheme } from "./Envelope";
import type { FaceProps } from "./shared";
import { WreathBack, WreathFront } from "./WreathCard";

export type CardId = "wreath" | "pine" | "postcard";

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
  },
};
