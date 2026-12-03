"use client";

import dynamic from "next/dynamic";

// WebGL and Web Audio are browser-only; render the experience on the client.
const Experience = dynamic(() => import("@/experience/Experience"), {
  ssr: false,
  loading: () => (
    <main className="fixed inset-0 grid place-items-center bg-night-950">
      <p className="loading-shimmer font-serif text-lg italic tracking-wide">Lighting the lanterns…</p>
    </main>
  ),
});

export default function Page() {
  return <Experience />;
}
