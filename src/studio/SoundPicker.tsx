"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { MusicEngine } from "@/audio/MusicEngine";
import { TRACKS } from "@/audio/tracks";
import type { TrackId } from "@/config/greeting";
import { startRecording, type Recording } from "./recorder";
import { NARRATOR, narrationScript, type NarrationInput } from "@/audio/narration";
import { SONG_STYLES, type SongStyle } from "@/audio/songbook";
import { FORMATS, type FormatId } from "@/config/formats";
import type { Occasion } from "@/config/occasions";

/**
 * Built-in soundtrack picker. Tapping a song chooses it and plays a preview;
 * tapping the playing song again stops it.
 */
/** Tunes that suit any occasion; the rest are Christmas carols. */
const ANY_OCCASION: TrackId[] = ["story-song", "story-music", "light-up-the-night", "none"];

export function TrackPicker({ value, onChange, occasion = "christmas" }: { value: TrackId; onChange: (id: TrackId) => void; occasion?: Occasion }) {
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
    // The story options depend on the format, so there is nothing single to preview.
    if (id === "none" || TRACKS[id].kind === "story" || (previewing === id && playing)) {
      engine.pause();
      setPreviewing(null);
      return;
    }
    engine.unlock();
    engine.setTrack(id);
    void engine.play(id);
    setPreviewing(id);
  };

  const story = TRACKS[value].kind === "story";
  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        {(Object.keys(TRACKS) as TrackId[]).filter((id) => occasion === "christmas" || ANY_OCCASION.includes(id)).map((id) => {
          const selected = value === id;
          const live = previewing === id && playing;
          return (
            <button
              key={id}
              type="button"
              onClick={() => pick(id)}
              aria-pressed={selected}
              aria-label={id === "none" || TRACKS[id].kind === "story" ? TRACKS[id].title : `${TRACKS[id].title}: ${live ? "stop preview" : "choose and play a preview"}`}
              className={`flex min-h-12 items-center gap-2 rounded-xl border px-2.5 py-2 text-left font-serif text-[15px] leading-tight italic transition ${
                selected ? "border-gold-300/70 bg-gold-200/15 text-gold-100" : "border-white/10 text-gold-100/60 hover:border-white/25"
              }`}
            >
              {TRACKS[id].kind === "story" && (
                <span aria-hidden className="flex h-6 w-6 shrink-0 items-center justify-center text-[13px] not-italic">
                  {id === "story-song" ? "♪" : "♫"}
                </span>
              )}
              {id !== "none" && TRACKS[id].kind !== "story" && (
                <span aria-hidden className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-current/40 text-[9px] not-italic">
                  {live ? <Bars /> : "▶"}
                </span>
              )}
              <span>{TRACKS[id].title}</span>
            </button>
          );
        })}
      </div>
      {story && (
        <p className="mt-2 font-sans text-[12px] leading-relaxed font-light text-gold-100/55">
          {occasion === "birthday"
            ? value === "story-song"
              ? "Each birthday card plays the song written for it."
              : "Each birthday card plays its own music, without words."
            : value === "story-song"
              ? "Each painted story plays the song written for it. Other formats play Starlight Waltz."
              : "Each painted story plays its own orchestral music. Other formats play Starlight Waltz."}{" "}
          A song you make or upload below plays instead.
        </p>
      )}
    </>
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

/* ------------------------------------------------------------------------ */
/*  Voice message and the sender's own song                                  */
/* ------------------------------------------------------------------------ */

const MAX_VOICE_SECONDS = 60;
const MAX_SONG_MB = 20;

type Progress = (percent: number) => void;

/** Which kind of Blob store the server reported, so uploads use the matching method. */
let storageModeSeen: "token" | "oidc" | null = null;

/** Uploads to Vercel Blob through /api/upload and returns the public URL. */
export async function uploadAudio(folder: "voice" | "song" | "memories", file: Blob, filename: string, onProgress: Progress) {
  const { upload, uploadPresigned } = await import("@vercel/blob/client");
  const safe = filename.toLowerCase().replace(/[^a-z0-9.]+/g, "-").replace(/^-+|-+$/g, "").slice(-60) || "audio";
  // Newer stores sign in with OIDC and hand out presigned upload URLs.
  const send = storageModeSeen === "oidc" ? uploadPresigned : upload;
  const result = await send(`${folder}/${safe}`, file, {
    access: "public",
    handleUploadUrl: "/api/upload",
    contentType: file.type || guessType(filename),
    onUploadProgress: ({ percentage }) => onProgress(percentage),
  });
  return result.url;
}

function guessType(name: string) {
  const ext = name.split(".").pop()?.toLowerCase();
  if (ext === "mov") return "video/quicktime";
  if (ext === "webm") return "video/webm";
  return ext === "mp3" ? "audio/mpeg" : ext === "wav" ? "audio/wav" : ext === "m4a" || ext === "mp4" ? "audio/mp4" : ext === "ogg" ? "audio/ogg" : "audio/mpeg";
}

function friendly(error: unknown) {
  const msg = error instanceof Error ? error.message : String(error);
  if (/client token|switched on|503/i.test(msg)) return "Audio uploads aren't switched on yet. Please try again later.";
  if (/content type|allowed/i.test(msg)) return "That file type isn't supported. Try an MP3, M4A or WAV.";
  if (/size|large/i.test(msg)) return "That file is too big.";
  return "The upload didn't work. Please check your connection and try again.";
}

/**
 * Whether the server has storage set up (until it does, uploads are hidden)
 * and whether it can read messages aloud.
 */
export function useUploadsEnabled() {
  const [status, setStatus] = useState<{ enabled: boolean; narration: boolean; songs: boolean; create: boolean } | null>(null);
  useEffect(() => {
    fetch("/api/upload")
      .then((r) => r.json())
      .then((j: { enabled?: boolean; mode?: "token" | "oidc" | null; narration?: boolean; songs?: boolean; create?: boolean }) => {
        storageModeSeen = j.mode ?? null;
        setStatus({ enabled: !!j.enabled, narration: !!j.narration, songs: !!j.songs, create: !!j.create });
      })
      .catch(() => setStatus({ enabled: false, narration: false, songs: false, create: false }));
  }, []);
  return status;
}

/** Asks the server to read the greeting aloud; returns the MP3's URL. */
async function narrate(input: NarrationInput) {
  const res = await fetch("/api/narrate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const json = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!res.ok || !json.url) throw new Error(json.error || "The narrator couldn't read that just now. Please try again.");
  return json.url;
}

/** Asks the server to write a song for the recipient; returns its URL and title. */
async function writeSong(input: { format: FormatId; style: SongStyle; recipientName: string }) {
  const res = await fetch("/api/compose", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const json = (await res.json().catch(() => ({}))) as { url?: string; title?: string; error?: string };
  if (!res.ok || !json.url) throw new Error(json.error || "The song couldn't be written just now. Please try again.");
  return { url: json.url, title: json.title || "A song for you" };
}

const pill =
  "inline-flex items-center gap-2 rounded-full border px-3.5 py-2 font-sans text-[12px] tracking-[0.12em] uppercase transition disabled:opacity-40";
const pillGold = `${pill} border-gold-300/50 bg-gold-200/10 text-gold-100 hover:bg-gold-200/20`;
const pillQuiet = `${pill} border-white/10 text-gold-100/60 hover:border-white/25 hover:text-gold-100`;

export function CustomAudio({
  voice,
  song,
  songTitle,
  greeting,
  onChange,
  occasion = "christmas",
}: {
  voice?: string;
  song?: string;
  songTitle?: string;
  /** The words the narrator would read. */
  greeting: NarrationInput;
  occasion?: Occasion;
  onChange: (patch: { voice?: string; song?: string; songTitle?: string }) => void;
}) {
  const status = useUploadsEnabled();
  if (status === null) return null;
  if (!status.enabled) {
    return <p className="font-serif text-[15px] leading-snug text-gold-100/45 italic">Voice messages and your own songs are coming soon.</p>;
  }
  return (
    <div className="space-y-4">
      <VoiceMessage value={voice} greeting={status.narration ? greeting : undefined} onChange={(v) => onChange({ voice: v })} />
      <OwnSong
        value={song}
        title={songTitle}
        recipientName={status.songs ? greeting.recipientName : undefined}
        occasion={occasion}
        onChange={(s, t) => onChange({ song: s, songTitle: t })}
      />
    </div>
  );
}

/** Just the "your own song" controls: upload one, or have one written. */
export function OwnMusic({
  song,
  songTitle,
  recipientName,
  onChange,
  occasion = "christmas",
}: {
  song?: string;
  songTitle?: string;
  recipientName: string;
  onChange: (patch: { song?: string; songTitle?: string }) => void;
  occasion?: Occasion;
}) {
  const status = useUploadsEnabled();
  if (status === null) return null;
  if (!status.enabled) {
    return <p className="font-serif text-[15px] leading-snug text-gold-100/45 italic">Adding your own music is coming soon.</p>;
  }
  return <OwnSong value={song} title={songTitle} recipientName={status.songs ? recipientName : undefined} occasion={occasion} onChange={(s, t) => onChange({ song: s, songTitle: t })} />;
}

function VoiceMessage({
  value,
  greeting,
  onChange,
}: {
  value?: string;
  /** Set when the server can read the message aloud. */
  greeting?: NarrationInput;
  onChange: (url: string | undefined) => void;
}) {
  type State =
    | { step: "idle" }
    | { step: "recording"; started: number }
    | { step: "review"; blob: Blob; url: string }
    | { step: "uploading"; percent: number }
    | { step: "narrating" };
  const [state, setState] = useState<State>({ step: "idle" });
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(0);
  const [level, setLevel] = useState(0);
  const rec = useRef<Recording | null>(null);
  // The words the current voice message was read from, if the narrator read it.
  const [readFrom, setReadFrom] = useState<string | null>(null);
  const script = greeting ? narrationScript(greeting) : null;
  const narrated = !!value && readFrom !== null;
  const stale = narrated && script !== readFrom;

  const readAloud = async () => {
    if (!greeting || !script) return;
    setError(null);
    setState({ step: "narrating" });
    try {
      const url = await narrate(greeting);
      setReadFrom(script);
      onChange(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setState({ step: "idle" });
    }
  };

  // Clock and level meter while recording; stop automatically at the limit.
  useEffect(() => {
    if (state.step !== "recording") return;
    const id = setInterval(() => {
      const t = (Date.now() - state.started) / 1000;
      setNow(t);
      setLevel(rec.current?.level() ?? 0);
      if (t >= MAX_VOICE_SECONDS) void stop();
    }, 100);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  useEffect(() => () => rec.current?.cancel(), []);
  useEffect(() => {
    if (state.step === "review") return () => URL.revokeObjectURL(state.url);
  }, [state]);

  const start = async () => {
    setError(null);
    try {
      rec.current = await startRecording();
      setNow(0);
      setState({ step: "recording", started: Date.now() });
    } catch (e) {
      const name = e instanceof DOMException ? e.name : "";
      setError(
        name === "NotAllowedError"
          ? "Microphone access was blocked. Allow it for this site in your browser settings, then try again."
          : name === "NotFoundError"
            ? "No microphone was found."
            : "Recording isn't available in this browser.",
      );
    }
  };

  const stop = async () => {
    const r = rec.current;
    rec.current = null;
    if (!r) return;
    const blob = await r.stop();
    setState({ step: "review", blob, url: URL.createObjectURL(blob) });
  };

  const save = async (blob: Blob) => {
    setError(null);
    setState({ step: "uploading", percent: 0 });
    try {
      const url = await uploadAudio("voice", blob, "message.wav", (percent) => setState({ step: "uploading", percent }));
      setReadFrom(null);
      onChange(url);
      setState({ step: "idle" });
    } catch (e) {
      setError(friendly(e));
      setState({ step: "review", blob, url: URL.createObjectURL(blob) });
    }
  };

  const secs = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
      <p className="font-serif text-[17px] text-gold-100">Voice message</p>
      <p className="mt-0.5 font-sans text-[12px] leading-snug text-gold-100/50">
        Plays when they reach your message. Record up to a minute{greeting ? `, or have ${NARRATOR.name} read your message aloud` : ""}.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {value && state.step === "idle" && (
          <>
            {narrated && (
              <p className="w-full font-serif text-[15px] text-gold-100/85 italic">
                Read by {NARRATOR.name}
                {stale && <span className="ml-1 font-sans text-[12px] text-[#ffd9a0] not-italic">· your words have changed since</span>}
              </p>
            )}
            <audio key={value} src={value} controls preload="none" className="h-9 w-full" />
            {greeting && (
              <button type="button" className={stale ? pillGold : pillQuiet} onClick={readAloud}>
                {narrated ? "Read again" : `${NARRATOR.name} reads it`}
              </button>
            )}
            <button type="button" className={pillQuiet} onClick={start}>
              {narrated ? "Record instead" : "Re-record"}
            </button>
            <button
              type="button"
              className={pillQuiet}
              onClick={() => {
                setReadFrom(null);
                onChange(undefined);
              }}
            >
              Remove
            </button>
          </>
        )}
        {!value && state.step === "idle" && (
          <>
            <button type="button" className={pillGold} onClick={start}>
              <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-[#ff5a64]" />
              Record
            </button>
            {greeting && (
              <button type="button" className={pillGold} onClick={readAloud}>
                <span aria-hidden>✦</span>
                Have {NARRATOR.name} read it
              </button>
            )}
          </>
        )}
        {state.step === "narrating" && (
          <p role="status" className="flex items-center gap-2 font-sans text-[13px] text-gold-100/80">
            <span aria-hidden className="h-2 w-2 animate-pulse rounded-full bg-gold-300" />
            {NARRATOR.name} is reading your message…
          </p>
        )}
        {state.step === "recording" && (
          <>
            <button type="button" className={pillGold} onClick={stop}>
              <span aria-hidden className="h-2.5 w-2.5 rounded-[2px] bg-gold-100" />
              Stop
            </button>
            <span className="flex items-center gap-2 font-sans text-[13px] tabular-nums text-gold-100/80">
              <span aria-hidden className="h-2 w-2 animate-pulse rounded-full bg-[#ff5a64]" />
              {secs(now)} / {secs(MAX_VOICE_SECONDS)}
            </span>
            <span aria-hidden className="h-1.5 w-16 overflow-hidden rounded-full bg-white/10">
              <span className="block h-full bg-gold-300 transition-[width] duration-100" style={{ width: `${Math.min(100, level * 140)}%` }} />
            </span>
          </>
        )}
        {state.step === "review" && (
          <>
            <audio src={state.url} controls className="h-9 w-full" />
            <button type="button" className={pillGold} onClick={() => save(state.blob)}>
              Use this
            </button>
            <button type="button" className={pillQuiet} onClick={start}>
              Try again
            </button>
            <button type="button" className={pillQuiet} onClick={() => setState({ step: "idle" })}>
              Cancel
            </button>
          </>
        )}
        {state.step === "uploading" && <UploadBar percent={state.percent} label="Saving your message…" />}
      </div>
      {error && <p className="mt-2 font-sans text-[12px] leading-snug text-[#ffb3a8]">{error}</p>}
    </div>
  );
}

/** Scenes to write a song for. */
const SONG_SCENES = (Object.keys(FORMATS) as FormatId[])
  .filter((id) => !FORMATS[id].hidden)
  .map((id) => ({ id, title: FORMATS[id].title, kind: FORMATS[id].kind, occasion: FORMATS[id].occasion ?? "christmas" }));

function OwnSong({
  value,
  title,
  recipientName,
  onChange,
  occasion,
}: {
  value?: string;
  title?: string;
  /** Set when the server can write songs. */
  recipientName?: string;
  occasion: Occasion;
  onChange: (url: string | undefined, title?: string) => void;
}) {
  const [percent, setPercent] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const [writing, setWriting] = useState(false);
  const [composer, setComposer] = useState(false);
  const scenes = SONG_SCENES.filter((s) => s.occasion === occasion);
  const [scene, setScene] = useState<FormatId>(scenes[0]?.id ?? "village");
  // Switching occasion picks a scene from the new one.
  useEffect(() => {
    if (!scenes.some((s) => s.id === scene)) setScene(scenes[0]?.id ?? "village");
  }, [occasion]); // eslint-disable-line react-hooks/exhaustive-deps
  const [style, setStyle] = useState<SongStyle>("magical");
  // Which scene the current song was written for, if it was written here.
  const [writtenFor, setWrittenFor] = useState<FormatId | null>(null);
  const name = recipientName?.trim() || "them";

  const write = async () => {
    setError(null);
    setWriting(true);
    try {
      const song = await writeSong({ format: scene, style, recipientName: recipientName ?? "" });
      setWrittenFor(scene);
      setComposer(false);
      onChange(song.url, song.title);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setWriting(false);
    }
  };

  const pickFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (file.size > MAX_SONG_MB * 1024 * 1024) {
      setError(`That file is over ${MAX_SONG_MB} MB. Try a shorter song or an MP3.`);
      return;
    }
    if (file.type && !file.type.startsWith("audio/")) {
      setError("That doesn't look like an audio file. Try an MP3, M4A or WAV.");
      return;
    }
    setPercent(0);
    setComposer(false);
    try {
      const url = await uploadAudio("song", file, file.name, setPercent);
      setWrittenFor(null);
      const name = file.name.replace(/\.[a-z0-9]+$/i, "").replace(/[_-]+/g, " ").trim().slice(0, 80);
      onChange(url, name || "A song for you");
    } catch (e) {
      setError(friendly(e));
    } finally {
      setPercent(null);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
      <p className="font-serif text-[17px] text-gold-100">{recipientName ? `A song for ${name}` : "Your own song"}</p>
      <p className="mt-0.5 font-sans text-[12px] leading-snug text-gold-100/50">
        Plays instead of the music above.{" "}
        {recipientName
          ? `Have one written and sung with ${name}'s name in it, inspired by your scene, or upload your own.`
          : `MP3, M4A or WAV, up to ${MAX_SONG_MB} MB.`}
      </p>
      <input ref={input} type="file" accept="audio/*,.mp3,.m4a,.wav" className="hidden" onChange={(e) => pickFile(e.target.files?.[0])} />

      {composer && !writing && (
        <div className="mt-3 space-y-3 rounded-lg border border-gold-300/15 bg-black/10 p-3">
          <label className="block">
            <span className="font-sans text-[11px] tracking-[0.14em] text-gold-100/60 uppercase">Inspired by</span>
            <select className="studio-field mt-1 w-full" value={scene} onChange={(e) => setScene(e.target.value as FormatId)}>
              {scenes.some((s) => s.kind === "world") && (
              <optgroup label="Cinematic worlds (timed to the animation)">
                {scenes.filter((s) => s.kind === "world").map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </optgroup>
              )}
              <optgroup label="Animated cards">
                {scenes.filter((s) => s.kind === "card").map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </optgroup>
            </select>
          </label>
          <div role="radiogroup" aria-label="Style" className="grid grid-cols-3 gap-2">
            {(Object.keys(SONG_STYLES) as SongStyle[]).map((id) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={style === id}
                onClick={() => setStyle(id)}
                className={`rounded-lg border px-2 py-2 text-left transition ${
                  style === id ? "border-gold-300/60 bg-gold-200/10" : "border-white/10 hover:border-white/25"
                }`}
              >
                <span className="block font-serif text-[15px] text-gold-100">{SONG_STYLES[id].label}</span>
                <span className="block font-sans text-[10.5px] leading-snug text-gold-100/50">{SONG_STYLES[id].hint}</span>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={pillGold} onClick={write}>
              <span aria-hidden>✦</span>
              Write {name}&apos;s song
            </button>
            <button type="button" className={pillQuiet} onClick={() => setComposer(false)}>
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {writing ? (
          <p role="status" className="flex items-center gap-2 font-sans text-[13px] text-gold-100/80">
            <span aria-hidden className="h-2 w-2 animate-pulse rounded-full bg-gold-300" />
            Writing {name}&apos;s song… this can take up to a minute.
          </p>
        ) : percent !== null ? (
          <UploadBar percent={percent} label="Uploading your song…" />
        ) : value ? (
          <>
            <p className="w-full truncate font-serif text-[15px] text-gold-100/85 italic">♪ {title || "A song for you"}</p>
            {writtenFor && (
              <p className="-mt-1 w-full font-sans text-[12px] leading-snug text-gold-100/50">
                Written for {FORMATS[writtenFor].title}
                {FORMATS[writtenFor].kind === "world" ? ", timed to its animation." : "."}
              </p>
            )}
            <audio key={value} src={value} controls preload="none" className="h-9 w-full" />
            {recipientName && !composer && (
              <button type="button" className={pillQuiet} onClick={() => setComposer(true)}>
                Write another
              </button>
            )}
            <button type="button" className={pillQuiet} onClick={() => input.current?.click()}>
              {recipientName ? "Upload instead" : "Replace"}
            </button>
            <button
              type="button"
              className={pillQuiet}
              onClick={() => {
                setWrittenFor(null);
                onChange(undefined, undefined);
              }}
            >
              Remove
            </button>
          </>
        ) : (
          !composer && (
            <>
              {recipientName && (
                <button type="button" className={pillGold} onClick={() => setComposer(true)}>
                  <span aria-hidden>✦</span>
                  Write a song
                </button>
              )}
              <button type="button" className={recipientName ? pillQuiet : pillGold} onClick={() => input.current?.click()}>
                <span aria-hidden>♪</span>
                {recipientName ? "Upload a song" : "Choose a song"}
              </button>
            </>
          )
        )}
      </div>
      {error && <p className="mt-2 font-sans text-[12px] leading-snug text-[#ffb3a8]">{error}</p>}
    </div>
  );
}

function UploadBar({ percent, label }: { percent: number; label: string }) {
  return (
    <div className="w-full" role="status">
      <p className="font-sans text-[12px] text-gold-100/70">{label}</p>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
        <div className="h-full bg-gold-300 transition-[width] duration-200" style={{ width: `${Math.max(4, percent)}%` }} />
      </div>
    </div>
  );
}

const MAX_MEMORIES_MB = 60;

/**
 * A short video of special memories, for worlds with a memories moment
 * (The Birthday Present). Each of the four bubbles plays a different part.
 */
export function MemoriesVideo({ value, onChange }: { value?: string; onChange: (url: string | undefined) => void }) {
  const uploads = useUploadsEnabled();
  const input = useRef<HTMLInputElement>(null);
  const [percent, setPercent] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (!uploads?.enabled) return null;

  const pickFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (file.size > MAX_MEMORIES_MB * 1024 * 1024) {
      setError(`That video is over ${MAX_MEMORIES_MB} MB. Try a shorter clip.`);
      return;
    }
    if (file.type && !file.type.startsWith("video/")) {
      setError("That doesn't look like a video. Try an MP4 or MOV.");
      return;
    }
    setPercent(0);
    try {
      onChange(await uploadAudio("memories", file, file.name, setPercent));
    } catch (e) {
      const msg = friendly(e);
      setError(/MP3/.test(msg) ? "That video type isn't supported. Try an MP4 or MOV." : msg);
    } finally {
      setPercent(null);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
      <p className="font-serif text-[17px] text-gold-100">Special memories</p>
      <p className="mt-0.5 font-sans text-[12px] leading-snug text-gold-100/50">
        A short video (up to a minute) that floats among the stars in The Birthday Present. Four bubbles each play a different part of it, with your music.
      </p>
      <input ref={input} type="file" accept="video/mp4,video/quicktime,video/webm,.mp4,.mov" className="hidden" onChange={(e) => pickFile(e.target.files?.[0])} />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {percent !== null ? (
          <UploadBar percent={percent} label="Uploading your video…" />
        ) : value ? (
          <>
            <video src={value} muted playsInline preload="metadata" className="h-14 w-14 rounded-full object-cover ring-1 ring-gold-300/50" />
            <button type="button" className={pillQuiet} onClick={() => input.current?.click()}>
              Change video
            </button>
            <button type="button" className={pillQuiet} onClick={() => onChange(undefined)}>
              Remove
            </button>
          </>
        ) : (
          <button type="button" className={pillGold} onClick={() => input.current?.click()}>
            <span aria-hidden>✦</span>
            Add a video
          </button>
        )}
      </div>
      {error && <p className="mt-2 font-sans text-[12px] text-rose-300">{error}</p>}
    </div>
  );
}
