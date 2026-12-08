"use client";

import dynamic from "next/dynamic";
import type { FilmId } from "./films";

// Audio is browser-only, and the film reads its greeting from the URL.
const FilmExperience = dynamic(() => import("./FilmExperience"), {
  ssr: false,
  loading: () => <main className="fixed inset-0 bg-[#1a120e]" />,
});

export function FilmRoute({ film }: { film: FilmId }) {
  return <FilmExperience film={film} />;
}
