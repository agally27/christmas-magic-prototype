"use client";

import { useEffect, useMemo, useState } from "react";
import { CARDS, type CardDesign } from "@/cards/designs";
import { SnowCanvas } from "@/cards/SnowCanvas";
import { CreateYourOwn, EMPTY_CREATION, type Creation } from "./CreateYourOwn";
import { SendSheet } from "./SendSheet";
import { CustomAudio, TrackPicker } from "./SoundPicker";
import { EXAMPLE_GREETING, GLOBE_SCENES, cleanCustomScene, normaliseGreeting, type GlobeSceneId, type GreetingConfig } from "@/config/greeting";
import { encodeConfig } from "@/config/loadGreeting";
import { FILMS } from "@/films/films";
import { FORMATS, type FormatId } from "@/config/formats";

const STORAGE_KEY = "christmas-magic:studio";
const CREATION_KEY = "christmas-magic:creation";
const TAB_KEY = "christmas-magic:tab";

interface Format {
  id: string;
  title: string;
  tagline: string;
  path: string;
  kind: "world" | "card";
  card?: CardDesign;
}

// Titles mirror src/experience/worlds.ts; kept here so the menu doesn't
// pull the 3D engine into its bundle.
const WORLD_FORMATS: Format[] = [
  {
    id: "village",
    title: "Winter Village",
    tagline: "Snowfall, a glowing tree, a market and skaters on the frozen lake.",
    path: "/village",
    kind: "world",
  },
  {
    id: "lanterns",
    title: "Lantern Night",
    tagline: "Northern lights, and a whole village releasing paper lanterns.",
    path: "/lanterns",
    kind: "world",
  },
  {
    id: "snow-globe",
    title: "Snow Globe",
    tagline: "A candlelit keepsake. Choose what's inside, then tap to shake it.",
    path: "/snow-globe",
    kind: "world",
  },
  {
    id: "ice-palace",
    title: "Ice Palace",
    tagline: "An avenue of snowy firs, and a frosted palace that lights up to its spires.",
    path: "/ice-palace",
    kind: "world",
  },
  {
    id: "forest",
    title: "Firefly Forest",
    tagline: "A snowy path through towering firs at dusk, fireflies and a great glowing tree.",
    path: "/forest",
    kind: "world",
  },
  {
    id: "cabin",
    title: "Cosy Cabin",
    tagline: "A log cabin in the snowy woods, icicle lights, and a door that opens just for them.",
    path: "/cabin",
    kind: "world",
  },
  {
    id: "gift",
    title: "The Gift",
    tagline: "A present in the snow unties itself and opens in a fountain of golden light.",
    path: "/gift",
    kind: "world",
  },
];

const cardFormat = (c: CardDesign): Format => ({
  id: c.id,
  title: c.title,
  tagline: c.tagline,
  path: c.path,
  kind: "card",
  card: c,
});

// Hand-painted films and cards, in the style of a traditional e-card.
const FILM_FORMATS: Format[] = Object.values(FILMS)
  .filter((f) => !FORMATS[f.id as FormatId].hidden)
  .map((f) => ({ id: f.id, title: f.title, tagline: f.tagline, path: `/films/${f.id}`, kind: "world" as const }));
const PAINTED_CARD_FORMATS: Format[] = Object.values(CARDS).filter((c) => c.painted).map(cardFormat);

const CARD_FORMATS: Format[] = Object.values(CARDS).filter((c) => !c.painted).map(cardFormat);

/** The studio's tabs, one for each kind of greeting. */
const TABS = [
  {
    id: "films",
    label: "Painted films",
    title: "Painted films",
    subtitle: "Hand-painted stories where the characters come to life, with a song written for each. They end on a letter with your message.",
    formats: FILM_FORMATS,
  },
  {
    id: "painted-cards",
    label: "Painted cards",
    title: "Painted cards",
    subtitle: "One hand-painted scene that acts out a little story as it comes out of its envelope. Turn it over to read your message.",
    formats: PAINTED_CARD_FORMATS,
  },
  {
    id: "worlds",
    label: "3D worlds",
    title: "Cinematic worlds",
    subtitle: "A short film in 3D with music, ending on your message. Best with sound on.",
    formats: WORLD_FORMATS,
  },
  {
    id: "cards",
    label: "Animated cards",
    title: "Animated cards",
    subtitle: "A flat card with little animations. Tap it to turn it over and read the message.",
    formats: CARD_FORMATS,
  },
] as const;
type TabId = (typeof TABS)[number]["id"];

/**
 * The studio: write the greeting once, then preview or share it in any of
 * the formats. Nothing is stored on a server; the greeting travels inside
 * the link.
 */
export function Studio() {
  const [config, setConfig] = useState<GreetingConfig>(EXAMPLE_GREETING);
  const [creation, setCreation] = useState<Creation>(EMPTY_CREATION);
  const [tab, setTab] = useState<TabId>("films");

  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(CREATION_KEY) ?? "null");
      if (saved && typeof saved === "object") {
        setCreation({
          description: typeof saved.description === "string" ? saved.description.slice(0, 500) : "",
          kind: saved.kind === "film" ? "film" : "card",
          ownMusic: saved.ownMusic === true,
          scene: cleanCustomScene(saved.scene),
        });
      }
      const savedTab = window.localStorage.getItem(TAB_KEY);
      if (TABS.some((t) => t.id === savedTab)) setTab(savedTab as TabId);
    } catch {
      // Private mode or blocked storage.
    }
  }, []);

  const changeCreation = (c: Creation) => {
    setCreation(c);
    try {
      window.localStorage.setItem(CREATION_KEY, JSON.stringify(c));
    } catch {
      // Not essential.
    }
  };

  const chooseTab = (id: TabId) => {
    setTab(id);
    try {
      window.localStorage.setItem(TAB_KEY, id);
    } catch {
      // Not essential.
    }
  };

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        // Before the stories had their own songs, Starlight Waltz was simply the
        // default, so a saved greeting with it moves to the new default once.
        if (!parsed.musicV2) {
          if (parsed.music === "starlight-waltz") parsed.music = "story-song";
          parsed.musicV2 = true;
        }
        setConfig(normaliseGreeting(parsed));
      }
    } catch {
      // Private mode or blocked storage: start from the example.
    }
  }, []);

  const update = (patch: Partial<GreetingConfig>) => {
    setConfig((c) => {
      // Keep raw text while typing; normalise only for links.
      const next = { ...c, ...patch };
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...next, musicV2: true }));
      } catch {
        // Not essential.
      }
      return next;
    });
  };

  const query = useMemo(() => {
    const clean = normaliseGreeting({ ...config, subtitle: config.subtitle ?? "" });
    return `?g=${encodeConfig({ ...clean, narration: undefined })}`;
  }, [config]);

  // The sender's own creation carries its pictures in the link. Unless they
  // ticked "my own music", it plays the music written for it.
  const customQuery = useMemo(() => {
    if (!creation.scene) return null;
    const clean = normaliseGreeting({ ...config, subtitle: config.subtitle ?? "", ...(creation.ownMusic ? {} : { song: "" }) });
    return `?g=${encodeConfig({ ...clean, narration: undefined, custom: creation.scene })}`;
  }, [config, creation]);
  const customFormat: Format | null = creation.scene
    ? { id: "yours", title: creation.scene.title, tagline: "", path: "/yours", kind: creation.scene.kind === "film" ? "world" : "card" }
    : null;

  const linkFor = (f: Format) => (f.id === "yours" ? `${f.path}${customQuery ?? query}` : `${f.path}${query}`);

  const [sending, setSending] = useState<Format | null>(null);
  const send = (f: Format) => setSending(f);

  const previewConfig = useMemo(() => normaliseGreeting({ ...config, subtitle: config.subtitle ?? "" }), [config]);

  return (
    <main className="fixed inset-0 overflow-x-hidden overflow-y-auto bg-night-950" style={{ background: "radial-gradient(ellipse at 50% -10%, #1d2350 0%, #0b0f2c 45%, #05071a 100%)" }}>
      <SnowCanvas className="fixed inset-0" density={0.35} />

      <div className="relative mx-auto w-full max-w-6xl px-4 pt-[max(2.5rem,env(safe-area-inset-top))] pb-16 sm:px-8 sm:pt-16">
        <header className="text-center">
          <p className="font-sans text-[11px] tracking-[0.5em] text-gold-200/70 uppercase">Christmas Magic</p>
          <h1 className="text-gilded mt-3 font-script text-[clamp(2.8rem,8vw,5rem)] leading-[1.15]">Make a greeting</h1>
          <p className="mx-auto mt-2 max-w-md font-serif text-lg text-gold-100/70 italic">
            Paint your own, or write your greeting once and send it as any of the films, cards and worlds below.
          </p>
        </header>

        <div className="mt-10">
          <CreateYourOwn
            creation={creation}
            onChange={changeCreation}
            song={config.song}
            songTitle={config.songTitle}
            recipientName={config.recipientName}
            onSong={update}
            href={customFormat ? linkFor(customFormat) : null}
            onSend={() => customFormat && send(customFormat)}
          />
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-[340px_1fr] lg:gap-10">
          {/* The greeting. */}
          <section aria-labelledby="greeting-heading" className="h-fit rounded-2xl border border-white/10 bg-white/[0.035] p-5 backdrop-blur-md lg:sticky lg:top-8">
            <h2 id="greeting-heading" className="font-serif text-2xl text-gold-100">
              Your greeting
            </h2>
            <div className="mt-4 space-y-4">
              <Field label="For">
                <input className="studio-field" value={config.recipientName} maxLength={60} onChange={(e) => update({ recipientName: e.target.value })} />
              </Field>
              <Field label="From">
                <input className="studio-field" value={config.senderName} maxLength={60} onChange={(e) => update({ senderName: e.target.value })} />
              </Field>
              <Field label="Message">
                <textarea className="studio-field min-h-28 resize-y leading-relaxed" value={config.message} maxLength={400} onChange={(e) => update({ message: e.target.value })} />
              </Field>
              <Field label="Closing line (optional)">
                <input className="studio-field" value={config.subtitle ?? ""} maxLength={120} onChange={(e) => update({ subtitle: e.target.value })} />
              </Field>
              <Field label="Music" group>
                <TrackPicker value={config.music} onChange={(music) => update({ music })} />
              </Field>
              <Field label="Your voice and songs (optional)" group>
                <CustomAudio
                  voice={config.voice}
                  song={config.song}
                  songTitle={config.songTitle}
                  greeting={{ recipientName: config.recipientName, senderName: config.senderName, message: config.message, subtitle: config.subtitle }}
                  onChange={update}
                />
              </Field>
              <button
                type="button"
                onClick={() => {
                  setConfig(EXAMPLE_GREETING);
                  try {
                    window.localStorage.removeItem(STORAGE_KEY);
                  } catch {}
                }}
                className="font-sans text-[11px] tracking-[0.25em] text-gold-200/50 uppercase transition hover:text-gold-200"
              >
                Reset to example
              </button>
            </div>
          </section>

          <div>
            <div role="tablist" aria-label="Kinds of greeting" className="sticky top-0 z-20 flex gap-1.5 overflow-x-auto py-3 backdrop-blur-md [scrollbar-width:none] sm:flex-wrap sm:overflow-visible sm:rounded-full sm:border sm:border-white/10 sm:bg-white/[0.04] sm:p-1.5 lg:static">
              {TABS.map((t) => {
                const on = t.id === tab;
                return (
                  <button
                    key={t.id}
                    id={`tab-${t.id}`}
                    type="button"
                    role="tab"
                    aria-selected={on}
                    aria-controls={`panel-${t.id}`}
                    onClick={() => chooseTab(t.id)}
                    className={`flex-none rounded-full px-4 py-2 font-sans text-[11px] tracking-[0.18em] whitespace-nowrap uppercase transition sm:flex-1 ${
                      on ? "bg-gold-200/20 text-gold-100 ring-1 ring-gold-300/50" : "text-gold-100/55 hover:bg-white/5 hover:text-gold-100"
                    }`}
                  >
                    {t.label} <span className="ml-1 text-gold-100/40">{t.formats.length}</span>
                  </button>
                );
              })}
            </div>
            {TABS.filter((t) => t.id === tab).map((t) => (
              <div key={t.id} id={`panel-${t.id}`} role="tabpanel" aria-labelledby={`tab-${t.id}`} className="mt-6">
                <FormatGroup
                  title={t.title}
                  subtitle={t.subtitle}
                  formats={t.formats}
                  config={previewConfig}
                  linkFor={linkFor}
                  send={send}
                  onGlobe={(globe) => update({ globe })}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
      {sending && <SendSheet formatTitle={sending.title} path={linkFor(sending)} config={previewConfig} onClose={() => setSending(null)} />}
    </main>
  );
}

function Field({ label, children, group = false }: { label: string; children: React.ReactNode; group?: boolean }) {
  const caption = <span className="mb-1.5 block font-sans text-[10px] tracking-[0.28em] text-gold-200/70 uppercase">{label}</span>;
  // A <label> forwards clicks to its first control, so sets of buttons use a group instead.
  if (group) {
    return (
      <div role="group" aria-label={label}>
        {caption}
        {children}
      </div>
    );
  }
  return (
    <label className="block">
      {caption}
      {children}
    </label>
  );
}

function FormatGroup({
  title,
  subtitle,
  formats,
  config,
  linkFor,
  send,
  onGlobe,
}: {
  title: string;
  subtitle: string;
  formats: Format[];
  config: GreetingConfig;
  linkFor: (f: Format) => string;
  send: (f: Format) => void;
  onGlobe: (g: GlobeSceneId) => void;
}) {
  return (
    <section>
      <h2 className="font-serif text-3xl text-gold-100">{title}</h2>
      <p className="mt-1 font-sans text-sm font-light text-gold-100/55">{subtitle}</p>
      <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {formats.map((f) => (
          <article key={f.id} className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/[0.035] backdrop-blur-md transition hover:border-gold-300/40">
            <a href={linkFor(f)} className="relative block aspect-[4/3] overflow-hidden" aria-label={`Preview ${f.title}`}>
              {f.card?.painted ? (
                // A still, so the menu isn't running four painted scenes at once.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={`/previews/painted-${f.id}.jpg`} alt="" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" loading="lazy" />
              ) : f.kind === "world" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={`/previews/${f.id}${f.id === "snow-globe" && config.globe && config.globe !== "village" ? `-${config.globe}` : ""}.jpg`} alt="" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" loading="lazy" />
              ) : (
                <CardThumb design={f.card!} config={config} />
              )}
              <span className="absolute right-3 bottom-3 rounded-full bg-black/45 px-3 py-1 font-sans text-[10px] tracking-[0.25em] text-gold-100 uppercase opacity-0 backdrop-blur transition group-hover:opacity-100">
                Preview
              </span>
            </a>
            <div className="flex flex-1 flex-col p-4">
              <h3 className="font-serif text-xl text-gold-100">{f.title}</h3>
              <p className="mt-1 flex-1 font-sans text-[13px] leading-relaxed font-light text-gold-100/60">{f.tagline}</p>
              {f.id === "snow-globe" && (
                <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="What's inside the globe">
                  {GLOBE_SCENES.map((g) => {
                    const on = (config.globe ?? "village") === g.id;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => onGlobe(g.id)}
                        className={`flex-auto rounded-full border px-2.5 py-1 font-serif text-[14px] whitespace-nowrap italic transition ${
                          on ? "border-gold-300/70 bg-gold-200/15 text-gold-100" : "border-white/10 text-gold-100/55 hover:border-white/25"
                        }`}
                      >
                        {g.title}
                      </button>
                    );
                  })}
                </div>
              )}
              <div className="mt-4 flex gap-2">
                <a
                  href={linkFor(f)}
                  className="flex-1 rounded-full bg-gold-200/15 px-3 py-2 text-center font-sans text-[11px] tracking-[0.16em] whitespace-nowrap text-gold-100 uppercase ring-1 ring-gold-300/40 transition hover:bg-gold-200/25"
                >
                  Preview ›
                </a>
                <button
                  type="button"
                  onClick={() => send(f)}
                  className="flex-1 rounded-full px-3 py-2 font-sans text-[11px] tracking-[0.16em] whitespace-nowrap text-gold-100/70 uppercase ring-1 ring-white/15 transition hover:text-gold-100 hover:ring-white/30"
                >
                  Send ✦
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

/** A live, scaled-down render of the card's front. */
function CardThumb({ design, config }: { design: CardDesign; config: GreetingConfig }) {
  const { Front } = design;
  const portrait = design.aspect < 1;
  return (
    <div className="grid h-full w-full place-items-center" style={{ background: design.backdrop }}>
      <div
        className="relative overflow-hidden rounded-[6px] shadow-[0_14px_40px_rgba(0,0,0,0.5)] transition duration-700 group-hover:-translate-y-1 group-hover:rotate-[-1deg]"
        style={{ aspectRatio: String(design.aspect), ...(portrait ? { height: "84%" } : { width: "82%" }) }}
      >
        <Front config={config} />
      </div>
    </div>
  );
}
