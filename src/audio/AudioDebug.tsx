"use client";

import { useEffect, useState } from "react";
import type { MusicEngine } from "./MusicEngine";

/**
 * `?debug=audio`: live audio diagnostics for device testing. Shows what the
 * browser is really doing with the sound, plus a raw test tone.
 */
export function AudioDebug({ engine }: { engine: MusicEngine }) {
  const [info, setInfo] = useState(() => engine.diagnostics());
  useEffect(() => {
    const id = setInterval(() => setInfo(engine.diagnostics()), 400);
    return () => clearInterval(id);
  }, [engine]);

  const build = process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "local";
  return (
    <div
      data-ui
      className="pointer-events-auto absolute bottom-4 left-4 z-50 max-w-[calc(100vw-2rem)] rounded-xl bg-black/80 p-3 font-mono text-[11px] leading-relaxed text-green-200"
    >
      <div>build: {build}</div>
      {Object.entries(info).map(([k, v]) => (
        <div key={k}>
          {k}: {String(v)}
        </div>
      ))}
      <div className="mt-2 flex gap-2">
        <button type="button" className="rounded bg-white/15 px-2 py-1" onClick={() => engine.testTone()}>
          Test tone
        </button>
        <button type="button" className="rounded bg-white/15 px-2 py-1" onClick={() => engine.unlock()}>
          Unlock / resume
        </button>
      </div>
    </div>
  );
}
