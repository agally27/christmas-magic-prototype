"use client";

import { Fragment } from "react";
import { narrationFor, type GreetingConfig, type Narration } from "@/config/greeting";
import type { ChapterId, ChapterSpan } from "@/engine";

/** The invitation shown over the hovering sky before the journey begins. */
export function IntroGate({
  config,
  ready,
  visible,
  onBegin,
  kicker = "A gift of Christmas magic for",
}: {
  config: GreetingConfig;
  kicker?: string;
  ready: boolean;
  visible: boolean;
  onBegin: () => void;
}) {
  return (
    <div
      className={`absolute inset-0 z-30 flex flex-col items-center justify-center px-6 text-center transition-all duration-[1800ms] ease-out ${
        visible ? "opacity-100" : "pointer-events-none opacity-0 blur-sm"
      }`}
      style={{
        background:
          "radial-gradient(ellipse at 50% 55%, rgba(5,7,26,0.15) 0%, rgba(5,7,26,0.55) 55%, rgba(5,7,26,0.9) 100%)",
      }}
    >
      <p className="reveal font-sans text-[11px] font-light tracking-[0.5em] text-gold-200/80 uppercase" style={{ animationDelay: "0.3s" }}>
        {kicker}
      </p>
      <div className="reveal mt-4" style={{ animationDelay: "0.8s" }}>
        <h1 className="text-gilded max-w-[92vw] px-4 py-2 font-script text-[clamp(3.6rem,13vw,8.5rem)] leading-[1.1]">
          {config.recipientName}
        </h1>
      </div>
      <div className="reveal mt-3 h-px w-40 bg-gradient-to-r from-transparent via-gold-300/70 to-transparent" style={{ animationDelay: "1.3s" }} />
      <p className="reveal mt-4 font-serif text-lg text-gold-100/80 italic" style={{ animationDelay: "1.6s" }}>
        with love from {config.senderName}
      </p>

      <div className="mt-12 h-16">
        {ready ? (
          <div className="reveal" style={{ animationDelay: "0.2s" }}>
            <button
              type="button"
              onClick={onBegin}
              className="btn-gift group rounded-full bg-gold-200/[0.07] px-9 py-4 font-serif text-xl tracking-[0.08em] text-gold-100 backdrop-blur-sm transition hover:bg-gold-200/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-200"
            >
              <span className="mr-3 inline-block transition group-hover:rotate-12" aria-hidden>
                ✦
              </span>
              Open your gift
            </button>
          </div>
        ) : (
          <p className="loading-shimmer font-serif text-lg italic tracking-wide">Lighting the lanterns…</p>
        )}
      </div>
      <p className="reveal mt-8 flex items-center gap-2 font-sans text-[11px] font-light tracking-[0.25em] text-gold-100/50 uppercase" style={{ animationDelay: "1.8s" }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path d="M4 9v6h4l5 4V5L8 9H4Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        Best with sound on
      </p>
    </div>
  );
}

/** Cinematic letterbox bars that frame the journey and lift for the finale. */
export function Letterbox({ active }: { active: boolean }) {
  const bar = "absolute left-0 right-0 z-10 h-[6vh] bg-black transition-transform duration-[2400ms] ease-in-out max-sm:h-[4vh]";
  return (
    <>
      <div className={`${bar} top-0 ${active ? "translate-y-0" : "-translate-y-full"}`} />
      <div className={`${bar} bottom-0 ${active ? "translate-y-0" : "translate-y-full"}`} />
    </>
  );
}

/** One line of narration per chapter, timed to the chapter's length. */
export function Captions({
  chapter,
  chapters,
  config,
  defaults,
}: {
  chapter: ChapterId;
  chapters: ChapterSpan[];
  config: GreetingConfig;
  defaults?: Required<Narration>;
}) {
  const narration = narrationFor(config, defaults);
  const text =
    chapter === "opening" ? narration.opening : chapter === "discovery" ? narration.discovery : chapter === "exploration" ? narration.exploration : null;
  const span = chapters.find((c) => c.id === chapter);
  if (!text || !span) return null;
  const duration = span.end - span.start - 2.5;
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-[13vh] z-20 flex justify-center px-8">
      <p
        key={chapter}
        className="caption text-glow max-w-2xl text-center font-serif text-[clamp(1.35rem,3.4vw,2.2rem)] font-light italic tracking-wide text-gold-100"
        style={{ ["--caption-duration" as string]: `${duration}s`, ["--caption-delay" as string]: "1.4s" }}
      >
        {text}
      </p>
    </div>
  );
}

/**
 * The personalised greeting. Landscape: a column on the left while the tree
 * stands to the right. Portrait: beneath the tree.
 */
/** Seconds into the finale before the greeting starts to appear. */
export const GREETING_DELAY = 6.5;

export function GreetingReveal({ config, visible, extra }: { config: GreetingConfig; visible: boolean; extra?: React.ReactNode }) {
  if (!visible) return null;
  const lines = config.message.split("\n");
  const base = GREETING_DELAY;
  return (
    <div
      className="pointer-events-none absolute inset-0 z-20 flex items-end justify-center px-6 pb-[9vh] landscape:items-center landscape:justify-start landscape:pb-0 landscape:pl-[7vw] max-lg:landscape:pl-[5vw]"
    >
      <div
        className="absolute inset-0 portrait:bg-[linear-gradient(to_top,rgba(5,7,26,0.85)_0%,rgba(5,7,26,0.4)_35%,transparent_60%)] landscape:bg-[linear-gradient(to_right,rgba(5,7,26,0.75)_0%,rgba(5,7,26,0.35)_38%,transparent_60%)] reveal"
        style={{ animationDelay: `${base - 1}s`, animationDuration: "3s" }}
      />
      <div className="relative max-w-[34rem] text-center landscape:text-left">
        <p className="reveal font-serif text-xl text-gold-300/90" style={{ animationDelay: `${base}s` }} aria-hidden>
          ✦
        </p>
        <div className="reveal mt-2" style={{ animationDelay: `${base + 0.6}s` }}>
          <h2 className="text-gilded py-1 font-script text-[clamp(3rem,8vw,5.6rem)] leading-[1.15]">
            Dear {config.recipientName},
          </h2>
        </div>
        <p className="mt-4 font-serif text-[clamp(1.15rem,2.3vw,1.6rem)] leading-relaxed font-light text-gold-100 text-glow">
          {lines.map((line, i) => (
            <Fragment key={i}>
              <span className="reveal inline-block" style={{ animationDelay: `${base + 1.6 + i * 0.9}s` }}>
                {line}
              </span>
              {i < lines.length - 1 && <br />}
            </Fragment>
          ))}
        </p>
        <div
          className="reveal mx-auto mt-6 h-px w-32 bg-gradient-to-r from-transparent via-gold-300/70 to-transparent landscape:mx-0 landscape:from-gold-300/70"
          style={{ animationDelay: `${base + 2.2 + lines.length * 0.9}s` }}
        />
        <p className="reveal mt-5 font-serif text-lg italic text-gold-200/90" style={{ animationDelay: `${base + 2.6 + lines.length * 0.9}s` }}>
          With love,
          <span className="text-gilded ml-3 font-script text-[clamp(1.9rem,4vw,2.6rem)] not-italic">{config.senderName}</span>
        </p>
        {config.subtitle && (
          <p
            className="reveal mt-6 font-sans text-[11px] font-light tracking-[0.35em] text-gold-100/70 uppercase"
            style={{ animationDelay: `${base + 3.4 + lines.length * 0.9}s` }}
          >
            {config.subtitle}
          </p>
        )}
        {extra && (
          <div className="reveal pointer-events-auto mt-6" style={{ animationDelay: `${base + 0.6}s` }}>
            {extra}
          </div>
        )}
      </div>
    </div>
  );
}
