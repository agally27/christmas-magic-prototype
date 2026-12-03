"use client";

import dynamic from "next/dynamic";
import type { CardId } from "./designs";

// Audio is browser-only, and the card reads its greeting from the URL.
const CardExperience = dynamic(() => import("./CardExperience"), {
  ssr: false,
  loading: () => <main className="fixed inset-0 bg-night-950" />,
});

export function CardRoute({ design }: { design: CardId }) {
  return <CardExperience design={design} />;
}
