"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MusicEngine } from "@/audio/MusicEngine";
import { AudioDebug } from "@/audio/AudioDebug";
import { MusicPlayer } from "@/audio/MusicPlayer";
import { VoiceButton } from "@/audio/VoiceButton";
import { soundtrack } from "@/audio/soundtrack";
import { EXAMPLE_GREETING, type GreetingConfig } from "@/config/greeting";
import { loadGreeting } from "@/config/loadGreeting";
import { OCCASIONS, withExampleFor } from "@/config/occasions";
import { Timeline } from "@/engine";
import { Editor } from "./Editor";
import { Memories } from "./Memories";
import { Captions, GREETING_DELAY, GreetingReveal, IntroGate, Letterbox } from "./Overlays";
import { useChapter } from "./useChapter";
import { WORLDS, type WorldId } from "./worlds";

/**
 * Orchestrates one greeting: loads the personalisation, owns the timeline
 * and the music, and layers the overlays on top of the world. The world
 * itself never sees the greeting.
 */
export default function Experience({ world: worldId = "village" }: { world?: WorldId }) {
  const world = WORLDS[worldId];
  const World = world.Component;
  const occasion = world.occasion ?? "christmas";
  // Worlds that follow their song wait to learn its length, then plan to it.
  const [songLength, setSongLength] = useState<{ resolved: boolean; seconds?: number }>({ resolved: !world.plan });
  const plan = useMemo(() => (world.plan && songLength.resolved ? world.plan(songLength.seconds) : null), [world, songLength]);
  const timeline = useMemo(() => new Timeline(plan ? plan.chapters : world.chapters), [world, plan]);
  const music = useMemo(() => new MusicEngine(), []);
  const chapter = useChapter(timeline);

  const [config, setConfig] = useState<GreetingConfig>(() => withExampleFor(EXAMPLE_GREETING, WORLDS[worldId].occasion ?? "christmas"));
  const [configLoaded, setConfigLoaded] = useState(false);
  const [worldReady, setWorldReady] = useState(false);
  const [started, setStarted] = useState(false);
  const [curtain, setCurtain] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [audioDebug, setAudioDebug] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setEditMode(params.has("edit"));
    setAudioDebug(params.get("debug") === "audio");
    let cancelled = false;
    loadGreeting(window.location.search).then((c) => {
      if (cancelled) return;
      setConfig(withExampleFor(c, occasion));
      music.trackId = c.music;
      setConfigLoaded(true);
    });
    return () => {
      cancelled = true;
      music.dispose();
    };
  }, [music, occasion]);

  useEffect(() => {
    if (!songLength.resolved) return;
    // `?at=30` previews a moment of the sequence (music waits for a tap).
    const at = new URLSearchParams(window.location.search).get("at");
    if (at !== null && !Number.isNaN(Number(at))) {
      timeline.seek(Number(at));
      setStarted(true);
    }
    if (process.env.NODE_ENV !== "production") {
      (window as unknown as { __timeline: Timeline }).__timeline = timeline;
    }
  }, [timeline, songLength.resolved]);

  // Live edits to the music choice switch tracks without a reload.
  useEffect(() => {
    music.setTrack(config.music);
  }, [config.music, music]);

  // The sender's own song and voice message, if they added them; otherwise
  // a world with its own song plays it by default.
  const [songSrc, songTitle] = soundtrack(config, world.song);
  useEffect(() => {
    music.setCustomSong(songSrc, songTitle);
    music.setVoice(config.voice);
  }, [songSrc, songTitle, config.voice, music]);

  // How long the song is, for worlds that stretch to fit it.
  useEffect(() => {
    if (!world.plan || !configLoaded) return;
    if (!songSrc) {
      setSongLength({ resolved: true });
      return;
    }
    let done = false;
    const audio = new Audio();
    const finish = (seconds?: number) => {
      if (done) return;
      done = true;
      setSongLength({ resolved: true, seconds: seconds && Number.isFinite(seconds) ? seconds : undefined });
    };
    audio.preload = "metadata";
    audio.onloadedmetadata = () => finish(audio.duration);
    audio.onerror = () => finish();
    audio.src = songSrc;
    const id = setTimeout(() => finish(), 8000);
    return () => {
      done = true;
      clearTimeout(id);
      audio.src = "";
    };
  }, [world, configLoaded, songSrc]);

  const begin = useCallback(() => {
    // This runs inside the click: the only moment audio is allowed to start.
    music.unlock();
    music.primeVoice();
    void music.play(config.music);
    timeline.start();
    setStarted(true);
  }, [music, timeline, config.music]);

  const replay = useCallback(() => {
    setCurtain(true);
    setTimeout(() => {
      timeline.start();
      setStarted(true);
      setCurtain(false);
    }, 900);
  }, [timeline]);

  const skip = useCallback(() => {
    if (!started) {
      music.unlock();
      music.primeVoice();
      void music.play(config.music);
      setStarted(true);
    }
    timeline.skipToFinale();
  }, [timeline, started, music, config.music]);

  // The voice message plays once, as the greeting is revealed.
  const voicePlayed = useRef(false);
  useEffect(() => {
    if (chapter === "finale" && started && !voicePlayed.current && config.voice) {
      voicePlayed.current = true;
      // Start as "Dear …" appears.
      const id = setTimeout(() => music.playVoice(), (GREETING_DELAY + 0.6) * 1000);
      return () => clearTimeout(id);
    }
    if (chapter !== "finale" && chapter !== "epilogue") voicePlayed.current = false;
  }, [chapter, started, config.voice, music]);

  const inJourney = started && chapter !== "finale" && chapter !== "epilogue" && chapter !== "prelude";
  const showGreeting = chapter === "finale" || chapter === "epilogue";

  return (
    <main className="fixed inset-0 overflow-hidden bg-night-950 select-none">
      <World timeline={timeline} variant={config.globe} length={plan?.length} onReady={() => setWorldReady(true)} />

      <Letterbox active={inJourney} />
      {(plan ?? world).memories && <Memories timeline={timeline} span={(plan ?? world).memories!} src={config.memories} parts={config.memoryParts} />}
      {/* Long songs end among the stars: the scene fades back behind the message. */}
      {plan?.fadeOut && (
        <div
          className={`pointer-events-none absolute inset-0 z-[15] bg-[#05030d] transition-opacity duration-[7000ms] ${showGreeting ? "opacity-55" : "opacity-0"}`}
        />
      )}
      <Captions chapter={chapter} chapters={timeline.chapters} config={config} defaults={world.narration} />
      <GreetingReveal
        config={config}
        visible={showGreeting}
        extra={config.voice ? <VoiceButton engine={music} senderName={config.senderName} visible /> : undefined}
      />

      <IntroGate kicker={OCCASIONS[occasion].worldFor} config={config} ready={worldReady && configLoaded && songLength.resolved} visible={!started} onBegin={begin} />

      {/* Top-right controls: music and a quiet skip / replay. */}
      <div className="pointer-events-none absolute top-0 right-0 z-40 flex items-center gap-3 p-[max(1rem,env(safe-area-inset-top))] sm:p-6">
        <MusicPlayer engine={music} visible={started} />
        {started && (
          <button
            type="button"
            data-ui
            onClick={chapter === "epilogue" ? replay : skip}
            className="pointer-events-auto rounded-full px-3 py-2 font-sans text-[11px] tracking-[0.3em] text-gold-100/60 uppercase transition hover:text-gold-100"
          >
            {chapter === "epilogue" ? "Replay ↺" : chapter === "finale" ? "" : "Skip ›"}
          </button>
        )}
      </div>

      {/* Quiet hint once the journey is over, and a way back to the studio. */}
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 z-30 flex items-end justify-between gap-4 p-[max(1rem,env(safe-area-inset-bottom))] transition-opacity duration-[2000ms] sm:p-6 ${
          chapter === "epilogue" ? "opacity-100 delay-[4000ms]" : "opacity-0"
        }`}
      >
        <a
          href={occasion === "christmas" ? "/" : `/${occasion}`}
          data-ui
          className={`font-sans text-[11px] tracking-[0.3em] text-gold-100/50 uppercase transition hover:text-gold-100 ${
            chapter === "epilogue" ? "pointer-events-auto" : ""
          }`}
        >
          ‹ Make your own
        </a>
        {world.hint && (
          <p className="font-sans text-[11px] tracking-[0.3em] text-gold-100/40 uppercase max-sm:hidden">{world.hint}</p>
        )}
      </div>

      {audioDebug && <AudioDebug engine={music} />}
      {editMode && <Editor config={config} onChange={setConfig} onReplay={replay} onFinale={skip} />}

      <div
        className={`pointer-events-none absolute inset-0 z-50 bg-black transition-opacity duration-700 ${curtain ? "opacity-100" : "opacity-0"}`}
      />
    </main>
  );
}
