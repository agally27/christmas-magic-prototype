"use client";

import { useState, useSyncExternalStore } from "react";
import type { MusicEngine } from "./MusicEngine";

export function useMusic(engine: MusicEngine) {
  // Snapshot as a primitive string so React sees changes cheaply.
  useSyncExternalStore(
    engine.subscribe,
    () => `${engine.playing}|${engine.blocked}|${engine.volume}|${engine.trackId}`,
    () => "",
  );
  return engine;
}

/**
 * A small frosted-glass pill: play/pause, a tiny equaliser, the track title
 * and a volume slider that opens on hover (desktop) or tap (mobile).
 */
export function MusicPlayer({ engine, visible }: { engine: MusicEngine; visible: boolean }) {
  const music = useMusic(engine);
  const [open, setOpen] = useState(false);
  if (music.track.kind === "none") return null;

  return (
    <div
      data-ui
      className={`pointer-events-auto flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.06] py-1.5 pl-1.5 pr-4 text-gold-100 shadow-[0_8px_40px_rgba(0,0,0,0.35)] backdrop-blur-md transition-all duration-1000 ${
        visible ? "opacity-100" : "pointer-events-none opacity-0"
      }`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={() => (music.blocked ? music.unlock() : music.toggle())}
        aria-label={music.blocked ? "Tap to enable sound" : music.playing ? "Pause music" : "Play music"}
        className="grid h-9 w-9 place-items-center rounded-full bg-gold-200/15 ring-1 ring-gold-300/40 transition hover:bg-gold-200/25"
      >
        {music.playing && !music.blocked ? (
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
            <rect x="2" y="1.5" width="2.6" height="9" rx="0.8" fill="currentColor" />
            <rect x="7.4" y="1.5" width="2.6" height="9" rx="0.8" fill="currentColor" />
          </svg>
        ) : (
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
            <path d="M3 1.6v8.8a.6.6 0 0 0 .9.5l7-4.4a.6.6 0 0 0 0-1L3.9 1.1a.6.6 0 0 0-.9.5Z" fill="currentColor" />
          </svg>
        )}
      </button>

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2.5 text-left"
        aria-label="Volume"
        aria-expanded={open}
      >
        <span className="flex h-3.5 items-end gap-[2px]" aria-hidden>
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className="eq-bar block w-[2px] rounded-full bg-gold-300"
              style={{
                height: "100%",
                animationDelay: `${i * 0.17}s`,
                animationPlayState: music.playing && !music.blocked ? "running" : "paused",
                opacity: music.playing && !music.blocked ? 1 : 0.4,
              }}
            />
          ))}
        </span>
        <span className="font-serif text-[15px] italic tracking-wide whitespace-nowrap">
          {music.blocked ? "Tap to enable sound" : music.track.title}
        </span>
      </button>

      <div
        className={`overflow-hidden transition-all duration-500 ${open ? "w-24 opacity-100" : "w-0 opacity-0"}`}
      >
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={music.volume}
          onChange={(e) => music.setVolume(Number(e.target.value))}
          aria-label="Music volume"
          className="volume w-24 cursor-pointer"
          style={{ ["--fill" as string]: `${music.volume * 100}%` }}
        />
      </div>
    </div>
  );
}
