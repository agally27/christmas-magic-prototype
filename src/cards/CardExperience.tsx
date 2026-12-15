"use client";

import { soundtrack } from "@/audio/soundtrack";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MusicEngine } from "@/audio/MusicEngine";
import { MusicPlayer } from "@/audio/MusicPlayer";
import { VoiceButton } from "@/audio/VoiceButton";
import type { GreetingConfig } from "@/config/greeting";
import { loadGreeting } from "@/config/loadGreeting";
import { withExampleFor } from "@/config/occasions";
import { CARDS, type CardDesign, type CardId } from "./designs";
import { Envelope } from "./Envelope";
import { SnowCanvas } from "./SnowCanvas";
import { ConfettiCanvas } from "./ConfettiCanvas";

/**
 * Plays a flat animated card: it glides in, tilts toward the pointer and
 * turns over on a tap to show the message. The first tap also starts the
 * music, since browsers only allow sound after a gesture.
 */
export default function CardExperience({ design: which }: { design: CardId | CardDesign }) {
  const design = typeof which === "string" ? CARDS[which] : which;
  const { Front, Back } = design;
  const music = useMemo(() => new MusicEngine(), []);
  const [config, setConfig] = useState<GreetingConfig | null>(null);
  const [started, setStarted] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [envelope, setEnvelope] = useState<"sealed" | "opening" | "gone">("sealed");
  const tilt = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    loadGreeting(window.location.search).then((loaded) => {
      if (cancelled) return;
      const c = withExampleFor(loaded, design.occasion ?? "christmas");
      setConfig(c);
      music.trackId = c.music;
      music.setCustomSong(...soundtrack(c, design.song, design.score));
      music.setVoice(c.voice);
    });
    return () => {
      cancelled = true;
      music.dispose();
    };
  }, [music, design]);

  // Pointer tilt and a foil sheen that follows it; no React re-renders.
  useEffect(() => {
    const move = (e: PointerEvent) => {
      const el = tilt.current;
      if (!el || e.pointerType === "touch") return;
      const x = e.clientX / window.innerWidth - 0.5;
      const y = e.clientY / window.innerHeight - 0.5;
      el.style.setProperty("--rx", `${(-y * 10).toFixed(2)}deg`);
      el.style.setProperty("--ry", `${(x * 14).toFixed(2)}deg`);
      el.style.setProperty("--sx", `${((x + 0.5) * 100).toFixed(1)}%`);
      el.style.setProperty("--sy", `${((y + 0.5) * 100).toFixed(1)}%`);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);

  // The voice message plays the first time the card is turned to the message.
  const voicePlayed = useRef(false);

  const tap = useCallback(() => {
    if (!config) return;
    if (!started) {
      music.unlock();
      music.primeVoice();
      void music.play(config.music);
      setStarted(true);
    }
    if (!flipped && config.voice && !voicePlayed.current) {
      voicePlayed.current = true;
      // Let the card finish turning first.
      setTimeout(() => music.playVoice(), 1300);
    }
    setFlipped((f) => !f);
  }, [config, started, flipped, music]);

  const openEnvelope = useCallback(() => {
    if (!config) return;
    // This tap is the gesture that allows sound.
    music.unlock();
    music.primeVoice();
    void music.play(config.music);
    setStarted(true);
    setEnvelope("opening");
    setTimeout(() => setEnvelope("gone"), 1900);
  }, [config, music]);

  const width =
    design.aspect < 1
      ? `min(94vw, calc(84svh * ${design.aspect.toFixed(4)}), 640px)`
      : `min(96vw, calc(78svh * ${design.aspect.toFixed(4)}), 1100px)`;

  return (
    <main className="fixed inset-0 overflow-hidden select-none" style={{ background: design.backdrop }}>
      {design.occasion === "birthday" ? <ConfettiCanvas className="absolute inset-0" density={0.5} /> : <SnowCanvas className="absolute inset-0" density={0.9} />}

      {config && <Envelope config={config} theme={design.envelope} phase={envelope} onOpen={openEnvelope} />}

      {config && envelope !== "sealed" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-[3svh] px-3">
          <div className="card-enter">
            <div className="card-float" style={{ perspective: "1800px" }}>
              <div
                ref={tilt}
                className="transition-transform duration-500 ease-out"
                style={{ transform: "rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg))", transformStyle: "preserve-3d" }}
              >
                <button
                  type="button"
                  data-ui
                  onClick={tap}
                  aria-label={flipped ? "Turn the card over to the front" : "Open the card and read the message"}
                  className="relative block cursor-pointer rounded-[10px] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-200"
                  style={{
                    width,
                    aspectRatio: String(design.aspect),
                    transformStyle: "preserve-3d",
                    transition: "transform 1.2s cubic-bezier(0.3, 0.1, 0.2, 1)",
                    transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)",
                  }}
                >
                  <div className="absolute inset-0 overflow-hidden rounded-[10px] shadow-[0_30px_80px_rgba(0,0,0,0.55),0_8px_24px_rgba(0,0,0,0.35)]" style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" }}>
                    <Front config={config} />
                    {/* Foil sheen that follows the pointer. */}
                    <div
                      className="pointer-events-none absolute inset-0 mix-blend-soft-light"
                      style={{ background: "radial-gradient(circle at var(--sx, 30%) var(--sy, 20%), rgba(255,255,255,0.45), transparent 50%)" }}
                    />
                  </div>
                  <div
                    className="absolute inset-0 overflow-hidden rounded-[10px] shadow-[0_30px_80px_rgba(0,0,0,0.55),0_8px_24px_rgba(0,0,0,0.35)]"
                    style={{ transform: "rotateY(180deg)", backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" }}
                  >
                    <Back config={config} />
                  </div>
                </button>
              </div>
            </div>
          </div>

          <p className="reveal font-sans text-[11px] tracking-[0.4em] text-gold-100/60 uppercase" style={{ animationDelay: "3.5s" }}>
            {!flipped && !started ? "Tap the card to open it" : flipped ? "Tap to turn it back over" : "Tap to read the message"}
          </p>
          {config.voice && <VoiceButton engine={music} senderName={config.senderName} visible={voicePlayed.current || flipped} />}
        </div>
      )}

      <div className="pointer-events-none absolute top-0 right-0 z-40 flex items-center gap-3 p-[max(1rem,env(safe-area-inset-top))] sm:p-6">
        <MusicPlayer engine={music} visible={started} />
      </div>
      <a
        href="/"
        data-ui
        className="absolute bottom-0 left-0 z-40 p-[max(1rem,env(safe-area-inset-bottom))] font-sans text-[11px] tracking-[0.3em] text-gold-100/40 uppercase transition hover:text-gold-100 sm:p-6"
      >
        ‹ Make your own
      </a>
    </main>
  );
}
