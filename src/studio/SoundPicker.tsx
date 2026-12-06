"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { MusicEngine } from "@/audio/MusicEngine";
import { TRACKS } from "@/audio/tracks";
import type { TrackId } from "@/config/greeting";

/**
 * Built-in soundtrack picker. Tapping a song chooses it and plays a preview;
 * tapping the playing song again stops it.
 */
export function TrackPicker({ value, onChange }: { value: TrackId; onChange: (id: TrackId) => void }) {
  const engine = useMemo(() => new MusicEngine(), []);
  const [previewing, setPreviewing] = useState<TrackId | null>(null);
  const playing = useSyncExternalStore(
    engine.subscribe,
    () => engine.playing,
    () => false,
  );

  useEffect(() => () => engine.dispose(), [engine]);

  // Stop previews when the page is hidden (another tab, or opening a format).
  useEffect(() => {
    const hide = () => {
      if (document.visibilityState === "hidden") engine.pause();
    };
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, [engine]);

  const pick = (id: TrackId) => {
    onChange(id);
    if (id === "none" || (previewing === id && playing)) {
      engine.pause();
      setPreviewing(null);
      return;
    }
    engine.unlock();
    engine.setTrack(id);
    void engine.play(id);
    setPreviewing(id);
  };

  return (
    <div className="grid grid-cols-2 gap-2">
      {(Object.keys(TRACKS) as TrackId[]).map((id) => {
        const selected = value === id;
        const live = previewing === id && playing;
        return (
          <button
            key={id}
            type="button"
            onClick={() => pick(id)}
            aria-pressed={selected}
            aria-label={id === "none" ? "No music" : `${TRACKS[id].title}: ${live ? "stop preview" : "choose and play a preview"}`}
            className={`flex min-h-12 items-center gap-2 rounded-xl border px-2.5 py-2 text-left font-serif text-[15px] leading-tight italic transition ${
              selected ? "border-gold-300/70 bg-gold-200/15 text-gold-100" : "border-white/10 text-gold-100/60 hover:border-white/25"
            }`}
          >
            {id !== "none" && (
              <span aria-hidden className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-current/40 text-[9px] not-italic">
                {live ? <Bars /> : "▶"}
              </span>
            )}
            <span>{TRACKS[id].title}</span>
          </button>
        );
      })}
    </div>
  );
}

function Bars() {
  return (
    <span className="flex h-2.5 items-end gap-[2px]">
      {[0, 1, 2].map((i) => (
        <span key={i} className="eq-bar w-[2px] rounded-full bg-current" style={{ animationDelay: `${i * 0.15}s` }} />
      ))}
    </span>
  );
}
