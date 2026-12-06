"use client";

import { useSyncExternalStore } from "react";
import type { MusicEngine } from "./MusicEngine";

/** Plays (or stops) the sender's voice message. Hidden when there isn't one. */
export function VoiceButton({ engine, senderName, visible }: { engine: MusicEngine; senderName: string; visible: boolean }) {
  const playing = useSyncExternalStore(
    engine.subscribe,
    () => engine.voicePlaying,
    () => false,
  );
  if (!engine.voiceUrl) return null;
  return (
    <button
      type="button"
      data-ui
      onClick={(e) => {
        e.stopPropagation();
        if (playing) engine.stopVoice();
        else engine.playVoice();
      }}
      className={`pointer-events-auto inline-flex items-center gap-3 rounded-full border border-gold-300/40 bg-white/[0.07] py-2 pr-5 pl-2 text-gold-100 shadow-[0_8px_40px_rgba(0,0,0,0.35)] backdrop-blur-md transition-all duration-1000 hover:bg-gold-200/15 ${
        visible ? "opacity-100" : "pointer-events-none opacity-0"
      }`}
      aria-label={playing ? "Stop the voice message" : `Play the voice message from ${senderName}`}
    >
      <span className="grid h-8 w-8 place-items-center rounded-full bg-gold-200/15 ring-1 ring-gold-300/40">
        {playing ? (
          <span className="flex h-3 items-end gap-[2px]" aria-hidden>
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="eq-bar block h-full w-[2px] rounded-full bg-gold-200" style={{ animationDelay: `${i * 0.17}s` }} />
            ))}
          </span>
        ) : (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
            <rect x="9" y="3" width="6" height="11" rx="3" stroke="currentColor" strokeWidth="1.6" />
            <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        )}
      </span>
      <span className="font-serif text-[16px] italic tracking-wide whitespace-nowrap">
        {playing ? "Playing their message…" : "Hear their message"}
      </span>
    </button>
  );
}
