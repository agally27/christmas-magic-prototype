"use client";

import { useEffect, useState } from "react";
import { cleanCustomScene, type CustomScene } from "@/config/greeting";
import { OwnMusic, useUploadsEnabled } from "./SoundPicker";
import type { Occasion } from "@/config/occasions";

export interface Creation {
  description: string;
  kind: "card" | "film";
  /** Play the sender's own song instead of the score written for the scene. */
  ownMusic: boolean;
  scene?: CustomScene;
}

export const EMPTY_CREATION: Creation = { description: "", kind: "card", ownMusic: false };

const IDEAS: Record<Occasion, string[]> = {
  christmas: [
    "Our little dog Biscuit in a red knitted jumper, waiting by the fire on Christmas Eve",
    "A grandmother and her granddaughter building a snowman in a snowy cottage garden",
    "A fox carrying a lantern through a moonlit forest to a party at a little tree house",
  ],
  birthday: [
    "Our cat Pickle in a tiny party hat, sitting beside a big birthday cake in a sunny kitchen",
    "A little boy in a red cape flying a kite shaped like a dragon over the hills on his birthday",
    "A family of hedgehogs having a birthday picnic under a blossom tree, with bunting and lemonade",
  ],
};


const STAGES = ["Reading your idea…", "Sketching the scene…", "Mixing the paints…", "Painting the background…", "Painting the characters…", "Adding the snow and the light…", "Composing the music…", "Nearly there…"];

/**
 * "Create your own": the sender describes a scene in their own words and it
 * is painted for them in the same style as the hand-made cards and films,
 * then plays through the same engine.
 */
export function CreateYourOwn({
  creation,
  onChange,
  occasion,
  song,
  songTitle,
  recipientName,
  onSong,
  href,
  onSend,
}: {
  creation: Creation;
  onChange: (c: Creation, forOccasion?: Occasion) => void;
  occasion: Occasion;
  song?: string;
  songTitle?: string;
  recipientName: string;
  onSong: (patch: { song?: string; songTitle?: string }) => void;
  /** Link to the finished creation, once there is one. */
  href: string | null;
  onSend: () => void;
}) {
  const status = useUploadsEnabled();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!busy) return;
    const started = Date.now();
    const id = setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => clearInterval(id);
  }, [busy]);

  const set = (patch: Partial<Creation>) => onChange({ ...creation, ...patch });
  const available = status?.create ?? false;
  const tooShort = creation.description.trim().length < 8;

  const paint = async () => {
    const startedFor = occasion;
    setError(null);
    setElapsed(0);
    setBusy(true);
    try {
      const res = await fetch("/api/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: creation.description, kind: creation.kind, music: creation.ownMusic ? "custom" : "default", occasion: startedFor }),
      });
      const json = (await res.json().catch(() => ({}))) as { scene?: unknown; error?: string };
      const scene = cleanCustomScene(json.scene);
      if (!res.ok || !scene) throw new Error(json.error || "Your scene couldn't be painted just now. Please try again.");
      onChange({ ...creation, scene }, startedFor);
    } catch (e) {
      setError(e instanceof Error && e.message !== "Failed to fetch" ? e.message : "The connection dropped while painting. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const noun = creation.kind === "film" ? "film" : "card";
  const made = creation.scene;
  // The finished one still matches the type chosen?
  const stale = made && made.kind !== creation.kind;

  return (
    <section aria-labelledby="create-heading" className="relative overflow-hidden rounded-2xl border border-gold-300/25 bg-[linear-gradient(135deg,rgba(255,220,150,0.08),rgba(255,255,255,0.02))] p-5 backdrop-blur-md sm:p-7">
      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div>
          <p className="font-sans text-[10px] tracking-[0.4em] text-gold-200/70 uppercase">New ✦ Create your own</p>
          <h2 id="create-heading" className="mt-2 font-serif text-3xl text-gold-100">
            Describe it, and we&apos;ll paint it
          </h2>
          <p className="mt-1 max-w-xl font-sans text-sm font-light text-gold-100/60">
            Tell us the scene you&apos;d love to send, in your own words. It&apos;s painted for you in the same hand-painted style as the cards below, and brought to life with {occasion === "birthday" ? "confetti, sparkle" : "snow, light"} and music.
          </p>

          <label className="mt-5 block">
            <span className="mb-1.5 block font-sans text-[10px] tracking-[0.28em] text-gold-200/70 uppercase">Your scene</span>
            <textarea
              className="studio-field min-h-28 resize-y leading-relaxed"
              value={creation.description}
              maxLength={500}
              disabled={busy}
              placeholder={`For example: ${IDEAS[occasion][0]}`}
              onChange={(e) => set({ description: e.target.value })}
            />
          </label>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {IDEAS[occasion].slice(1).map((idea) => (
              <button
                key={idea}
                type="button"
                disabled={busy}
                onClick={() => set({ description: idea })}
                className="rounded-full border border-white/10 px-3 py-1 text-left font-serif text-[13px] text-gold-100/55 italic transition hover:border-white/25 hover:text-gold-100"
              >
                {idea}
              </button>
            ))}
          </div>

          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div role="radiogroup" aria-label="Type of greeting">
              <span className="mb-1.5 block font-sans text-[10px] tracking-[0.28em] text-gold-200/70 uppercase">Type</span>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ["card", "Painted card", "Comes out of an envelope; turn it over for your message."],
                    ["film", "Animated film", "A short film in two scenes, ending on your letter."],
                  ] as const
                ).map(([id, label, hint]) => (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={creation.kind === id}
                    disabled={busy}
                    onClick={() => set({ kind: id })}
                    className={`rounded-xl border px-3 py-2.5 text-left transition ${creation.kind === id ? "border-gold-300/60 bg-gold-200/10" : "border-white/10 hover:border-white/25"}`}
                  >
                    <span className="block font-serif text-[17px] text-gold-100">{label}</span>
                    <span className="block font-sans text-[11px] leading-snug text-gold-100/50">{hint}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="mb-1.5 block font-sans text-[10px] tracking-[0.28em] text-gold-200/70 uppercase">Music</span>
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 px-3 py-2.5 transition hover:border-white/25">
                <input
                  type="checkbox"
                  className="mt-1 h-4 w-4 accent-[#e8c77a]"
                  checked={creation.ownMusic}
                  disabled={busy}
                  onChange={(e) => set({ ownMusic: e.target.checked })}
                />
                <span>
                  <span className="block font-serif text-[17px] text-gold-100">Add my own music</span>
                  <span className="block font-sans text-[11px] leading-snug text-gold-100/50">
                    {creation.ownMusic ? "Upload a song, or have one written with their name in it." : "Unticked: music is composed to suit your scene."}
                  </span>
                </span>
              </label>
            </div>
          </div>

          {creation.ownMusic && (
            <div className="mt-3">
              <OwnMusic song={song} songTitle={songTitle} recipientName={recipientName} onChange={onSong} occasion={occasion} />
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={paint}
              disabled={busy || tooShort || !available}
              className="rounded-full bg-gold-200/90 px-6 py-3 font-sans text-[12px] font-medium tracking-[0.2em] text-[#3a2410] uppercase shadow-[0_8px_24px_rgba(0,0,0,0.35)] transition hover:bg-gold-100 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {busy ? "Painting…" : made ? `✦ Paint a new ${noun}` : `✦ Paint my ${noun}`}
            </button>
            {busy ? (
              <p className="font-serif text-[16px] text-gold-100/75 italic" aria-live="polite">
                {STAGES[Math.min(STAGES.length - 1, Math.floor(elapsed / 14))]} <span className="font-sans text-[12px] not-italic text-gold-100/45">{elapsed}s · usually 1 to 3 minutes</span>
              </p>
            ) : status && !available ? (
              <p className="font-serif text-[15px] text-gold-100/45 italic">Painting your own is coming soon.</p>
            ) : (
              <p className="font-sans text-[12px] text-gold-100/45">Takes 1 to 3 minutes. Your names and message come from &ldquo;Your greeting&rdquo;.</p>
            )}
          </div>
          {error && (
            <p role="alert" className="mt-3 font-sans text-[13px] text-[#f3a7a0]">
              {error}
            </p>
          )}
        </div>

        {/* The finished creation. */}
        <div className="flex flex-col self-start overflow-hidden rounded-2xl border border-white/10 bg-black/15">
          {made ? (
            <a href={href ?? undefined} className={`group relative block overflow-hidden ${made.kind === "card" ? "mx-auto aspect-[2/3] w-full max-w-[260px] lg:max-w-none" : "aspect-video"}`} aria-label={`Preview ${made.title}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={made.bg[0]} alt="" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
              {made.sprite && (
                // Roughly where the character ends up in the animation.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={made.sprite}
                  alt=""
                  className="absolute left-1/2 w-auto -translate-x-1/2 drop-shadow-[0_4px_8px_rgba(0,0,0,0.35)]"
                  style={made.motion === "fly" ? { top: "26%", height: made.kind === "card" ? "26%" : "30%" } : { bottom: made.kind === "card" ? "9%" : "10%", height: made.kind === "card" ? "38%" : "44%" }}
                />
              )}
              <span className="absolute right-3 bottom-3 rounded-full bg-black/45 px-3 py-1 font-sans text-[10px] tracking-[0.25em] text-gold-100 uppercase opacity-0 backdrop-blur transition group-hover:opacity-100">
                Preview
              </span>
            </a>
          ) : (
            <div className="grid min-h-56 flex-1 place-items-center">
              <p className="max-w-[14rem] px-4 text-center font-serif text-[16px] text-gold-100/40 italic">{busy ? "Your painting will appear here." : "Your creation will appear here."}</p>
            </div>
          )}
          {made && (
            <div className="mt-auto p-4">
              <h3 className="font-serif text-xl text-gold-100">{made.title}</h3>
              <p className="mt-0.5 font-sans text-[12px] text-gold-100/50">
                Your own {made.kind === "film" ? "animated film" : "painted card"} · {creation.ownMusic ? (song ? `with “${songTitle ?? "your song"}”` : "add your song to play it") : made.score ? "with its own music" : "with Starlight Waltz"}
              </p>
              {stale && <p className="mt-1 font-sans text-[12px] text-gold-200/70">Paint again to make it a {noun}.</p>}
              <div className="mt-4 flex gap-2">
                <a
                  href={href ?? undefined}
                  className="flex-1 rounded-full bg-gold-200/15 px-3 py-2 text-center font-sans text-[11px] tracking-[0.16em] whitespace-nowrap text-gold-100 uppercase ring-1 ring-gold-300/40 transition hover:bg-gold-200/25"
                >
                  Preview ›
                </a>
                <button
                  type="button"
                  onClick={onSend}
                  className="flex-1 rounded-full px-3 py-2 font-sans text-[11px] tracking-[0.16em] whitespace-nowrap text-gold-100/70 uppercase ring-1 ring-white/15 transition hover:text-gold-100 hover:ring-white/30"
                >
                  Send ✦
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
