"use client";

import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { MusicEngine } from "@/audio/MusicEngine";
import { MusicPlayer } from "@/audio/MusicPlayer";
import { VoiceButton } from "@/audio/VoiceButton";
import type { GreetingConfig } from "@/config/greeting";
import { loadGreeting } from "@/config/loadGreeting";
import { nameSize } from "@/cards/shared";
import { FILMS, type FilmId } from "./films";
import { Scene, filmLength } from "./Scene";
import type { Shot } from "./types";

/** Every image a film uses, so it can be loaded before it plays. */
function imagesOf(shots: Shot[]) {
  const set = new Set<string>();
  for (const s of shots) {
    set.add(s.bg);
    s.swaps?.forEach((w) => set.add(w.src));
    s.actors?.forEach((a) => (Array.isArray(a.src) ? a.src : [a.src]).forEach((x) => set.add(x)));
  }
  return [...set];
}

/**
 * Plays a painted film: a short animated story in several hand-painted
 * scenes with its own orchestral score, ending on a letter to the
 * recipient laid over the last painting.
 */
export default function FilmExperience({ film: filmId }: { film: FilmId }) {
  const film = FILMS[filmId];
  const music = useMemo(() => new MusicEngine(), []);
  const [config, setConfig] = useState<GreetingConfig | null>(null);
  const [loaded, setLoaded] = useState(0);
  const [run, setRun] = useState(0);
  const [ended, setEnded] = useState(false);
  const images = useMemo(() => imagesOf(film.shots), [film]);
  const length = useMemo(() => filmLength(film.shots), [film]);

  useEffect(() => {
    let cancelled = false;
    loadGreeting(window.location.search).then((c) => {
      if (cancelled) return;
      setConfig(c);
      music.trackId = c.music;
      // The film's own score plays unless the sender chose their own song or no music.
      if (c.song) music.setCustomSong(c.song, c.songTitle);
      else if (c.music !== "none") music.setCustomSong(film.score, film.scoreTitle);
      music.setVoice(c.voice);
    });
    return () => {
      cancelled = true;
      music.dispose();
    };
  }, [music, film]);

  // Load and decode every painting first, so nothing pops in mid-scene.
  useEffect(() => {
    let done = 0;
    for (const src of images) {
      const img = new Image();
      img.src = src;
      img
        .decode()
        .catch(() => {})
        .finally(() => setLoaded(++done));
    }
  }, [images]);
  const ready = loaded >= images.length;

  const begin = useCallback(() => {
    if (!config) return;
    music.unlock();
    music.primeVoice();
    void music.play();
    setEnded(false);
    setRun((r) => r + 1);
  }, [config, music]);

  // The letter appears near the end; a voice message plays with it.
  useEffect(() => {
    if (!run) return;
    const t = setTimeout(() => {
      setEnded(true);
      if (config?.voice) setTimeout(() => music.playVoice(), 2500);
    }, (length - film.greetingLead) * 1000);
    return () => clearTimeout(t);
  }, [run, length, film, config, music]);

  return (
    <main className="fixed inset-0 overflow-clip select-none" style={{ background: film.backdrop }}>
      {/* A blurred wash of the first painting fills screens of other shapes. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={film.shots[0].bg} alt="" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-2xl" />

      <div className="absolute inset-0 flex items-center justify-center">
        <div className="relative w-full overflow-clip shadow-[0_20px_80px_rgba(0,0,0,0.6)] sm:rounded-md" style={{ maxWidth: "calc(100svh * 16 / 9)", aspectRatio: "16 / 9" }}>
          {run > 0 ? (
            <Scene key={run} shots={film.shots} aspect={16 / 9} />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={film.shots[0].bg} alt="" className="absolute inset-0 h-full w-full object-cover" />
          )}
          {config && ended && <Letter config={config} />}
        </div>
      </div>

      {config && run === 0 && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[radial-gradient(ellipse_at_50%_50%,rgba(20,10,5,0.25),rgba(10,6,3,0.75))] px-6 text-center">
          <p className="reveal font-sans text-[11px] font-light tracking-[0.5em] text-[#f6e6c4]/85 uppercase">A Christmas story for</p>
          <h1 className="reveal mt-3 max-w-[92vw] px-4 py-1 font-script text-[clamp(3.4rem,12vw,7.5rem)] leading-[1.1] text-[#fff6e4] [text-shadow:0_4px_24px_rgba(0,0,0,0.6)]" style={{ animationDelay: "0.5s" }}>
            {config.recipientName}
          </h1>
          <p className="reveal mt-2 font-serif text-xl text-[#f6e6c4]/90 italic [text-shadow:0_2px_12px_rgba(0,0,0,0.7)]" style={{ animationDelay: "1s" }}>
            {film.title}
          </p>
          <div className="mt-10 h-16">
            {ready ? (
              <button
                type="button"
                onClick={begin}
                className="reveal rounded-full bg-[#fff6e4]/90 px-9 py-4 font-serif text-xl tracking-[0.06em] text-[#6b2a1e] shadow-[0_10px_30px_rgba(0,0,0,0.4)] transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                ▶&nbsp; Play your card
              </button>
            ) : (
              <p className="font-serif text-lg text-[#f6e6c4]/80 italic">Mixing the paints… {Math.round((loaded / images.length) * 100)}%</p>
            )}
          </div>
          <p className="reveal mt-6 font-sans text-[11px] font-light tracking-[0.25em] text-[#f6e6c4]/60 uppercase" style={{ animationDelay: "1.5s" }}>
            Best with sound on
          </p>
        </div>
      )}

      {config && ended && (
        <div className="absolute inset-x-0 bottom-0 z-40 flex justify-center gap-3 p-[max(1rem,env(safe-area-inset-bottom))]">
          <button type="button" onClick={begin} className="reveal rounded-full bg-black/40 px-5 py-2 font-sans text-[11px] tracking-[0.25em] text-[#f6e6c4] uppercase backdrop-blur transition hover:bg-black/60" style={{ animationDelay: "4s" }}>
            ↺ Watch again
          </button>
          {config.voice && <VoiceButton engine={music} senderName={config.senderName} visible />}
        </div>
      )}

      <div className="pointer-events-none absolute top-0 right-0 z-40 flex items-center gap-3 p-[max(1rem,env(safe-area-inset-top))] sm:p-6">
        <MusicPlayer engine={music} visible={run > 0} />
      </div>
      <a
        href="/"
        data-ui
        className="absolute top-0 left-0 z-40 p-[max(1rem,env(safe-area-inset-top))] font-sans text-[11px] tracking-[0.3em] text-[#f6e6c4]/60 uppercase transition hover:text-white sm:p-6"
      >
        ‹ Make your own
      </a>
    </main>
  );
}

/** The message, on a cream card laid over the final painting. */
function Letter({ config }: { config: GreetingConfig }) {
  const lines = config.message.split("\n");
  return (
    <div className="absolute inset-0 z-[60] flex items-center justify-center p-[3%]" style={{ containerType: "inline-size" }}>
      <div className="letter-in relative w-[min(62cqw,100%)] rounded-[0.6cqw] bg-[#fbf5e8] px-[5cqw] py-[3.2cqw] text-center text-[#4a2a1c] shadow-[0_2cqw_6cqw_rgba(30,15,5,0.55)]">
        <div className="pointer-events-none absolute inset-[1cqw] rounded-[0.4cqw] border border-[#b8323a]/35" />
        <p className="font-script leading-none text-[#b8323a]" style={{ fontSize: "5.4cqw" }}>
          Merry Christmas
        </p>
        <p className="mt-[1.6cqw] font-script leading-tight text-[#6b2a1e]" style={{ fontSize: nameSize(`Dear ${config.recipientName},`, 3.6, 22) }}>
          Dear {config.recipientName},
        </p>
        <p className="mt-[1.2cqw] font-serif text-[2.2cqw] leading-[1.5] italic">
          {lines.map((l, i) => (
            <Fragment key={i}>
              {l}
              {i < lines.length - 1 && <br />}
            </Fragment>
          ))}
        </p>
        <p className="mt-[1.6cqw] font-serif text-[1.9cqw] italic text-[#6b4a3a]">
          With love, <span className="font-script text-[3.2cqw] not-italic text-[#b8323a]">{config.senderName}</span>
        </p>
        {config.subtitle && <p className="mt-[1.2cqw] font-sans text-[1.15cqw] tracking-[0.3em] text-[#8a6a5a] uppercase">{config.subtitle}</p>}
      </div>
    </div>
  );
}
