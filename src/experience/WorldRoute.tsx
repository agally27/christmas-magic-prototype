"use client";

import dynamic from "next/dynamic";
import type { WorldId } from "./worlds";

// WebGL and Web Audio are browser-only; render the experience on the client.
const Experience = dynamic(() => import("./Experience"), {
  ssr: false,
  loading: () => (
    <main className="fixed inset-0 grid place-items-center bg-night-950">
      <p className="loading-shimmer font-serif text-lg italic tracking-wide">Lighting the lanterns…</p>
    </main>
  ),
});

export function WorldRoute({ world }: { world: WorldId }) {
  return <Experience world={world} />;
}
