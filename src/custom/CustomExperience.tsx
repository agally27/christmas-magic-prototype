"use client";

import { useEffect, useMemo, useState } from "react";
import { backFor, frontFor } from "@/cards/PaintedCards";
import CardExperience from "@/cards/CardExperience";
import type { CardDesign, CardId } from "@/cards/designs";
import type { CustomScene } from "@/config/greeting";
import { loadGreeting } from "@/config/loadGreeting";
import FilmExperience from "@/films/FilmExperience";
import { buildCustomCard, buildCustomFilm } from "@/films/custom";

/**
 * Plays a card or film the sender described themselves. The pictures were
 * painted for them by /api/create; the link carries their addresses, and
 * this builds the animation from them and hands it to the usual players.
 */
export default function CustomExperience() {
  const [scene, setScene] = useState<CustomScene | null | undefined>(undefined);

  useEffect(() => {
    loadGreeting(window.location.search).then((c) => setScene(c.custom ?? null));
  }, []);

  const film = useMemo(() => (scene?.kind === "film" ? buildCustomFilm(scene) : null), [scene]);
  const design = useMemo<CardDesign | null>(() => {
    if (scene?.kind !== "card") return null;
    const card = buildCustomCard(scene);
    return {
      id: "custom" as CardId,
      title: scene.title,
      tagline: "",
      path: "/yours",
      aspect: 2 / 3,
      backdrop: "radial-gradient(ellipse at 50% 45%, #2a2030 0%, #0c0a10 100%)",
      envelope: { paper: "#f6f1e6", liner: "#a8303a", ink: "#4a2a1c" },
      Front: frontFor(card),
      Back: backFor(card),
      score: scene.score ? { src: scene.score, title: scene.title } : undefined,
      painted: true,
    };
  }, [scene]);

  if (scene === undefined) return <main className="fixed inset-0 bg-[#1a120e]" />;
  if (film) return <FilmExperience film={film} />;
  if (design) return <CardExperience design={design} />;
  return (
    <main className="fixed inset-0 flex flex-col items-center justify-center gap-6 bg-[#1a120e] px-6 text-center">
      <p className="max-w-sm font-serif text-xl text-[#f6e6c4]/85 italic">This link doesn&apos;t have a painted scene in it. It may have been copied only in part.</p>
      <a href="/" className="font-sans text-[11px] tracking-[0.3em] text-[#f6e6c4]/60 uppercase hover:text-white">
        ‹ Make your own
      </a>
    </main>
  );
}
