"use client";

import type { GreetingConfig } from "@/config/greeting";
import { nameSize } from "./shared";

export interface EnvelopeTheme {
  paper: string;
  liner: string;
  ink: string;
}

/**
 * The card arrives sealed. Tapping the wax seal is the gesture that lets the
 * music start; the flap lifts and the envelope drops away to reveal the card.
 */
export function Envelope({
  config,
  theme,
  phase,
  onOpen,
}: {
  config: GreetingConfig;
  theme: EnvelopeTheme;
  phase: "sealed" | "opening" | "gone";
  onOpen: () => void;
}) {
  if (phase === "gone") return null;
  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-[4svh] px-4">
      <div
        className={`envelope card-enter ${phase === "opening" ? "open away" : ""}`}
        style={{ width: "min(86vw, 520px)", aspectRatio: "1.45", animationDelay: phase === "opening" ? "0.7s" : undefined }}
      >
        <div className="absolute inset-0 rounded-[8px] shadow-[0_30px_80px_rgba(0,0,0,0.55)]" style={{ background: theme.liner }} />
        {/* Front pocket. */}
        <div
          className="absolute inset-0 z-[2] rounded-[8px]"
          style={{ background: theme.paper, clipPath: "polygon(0 0, 50% 56%, 100% 0, 100% 100%, 0 100%)" }}
        />
        <div className="absolute inset-x-0 bottom-[6%] z-[4] flex flex-col items-center text-center" style={{ color: theme.ink, containerType: "inline-size" }}>
          <p className="font-sans text-[2.4cqw] tracking-[0.4em] uppercase opacity-70">For</p>
          <p className="font-script leading-[1.15]" style={{ fontSize: nameSize(config.recipientName, 8, 8) }}>
            {config.recipientName}
          </p>
          <p className="font-serif text-[3.2cqw] italic opacity-80">from {config.senderName}</p>
        </div>
        {/* Flap: paper outside, liner inside. */}
        <div className="envelope-flap">
          <div style={{ background: theme.paper, filter: "brightness(0.96)" }} />
          <div style={{ background: theme.liner, transform: "rotateX(180deg)" }} />
        </div>
        <button
          type="button"
          data-ui
          onClick={onOpen}
          disabled={phase !== "sealed"}
          aria-label={`Open the envelope from ${config.senderName}`}
          className={`seal absolute top-[56%] left-1/2 z-[5] grid h-[17%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-[#f6d9a0] transition-opacity duration-300 ${
            phase === "sealed" ? "cursor-pointer" : "opacity-0"
          }`}
          style={{ aspectRatio: "1", background: "radial-gradient(circle at 35% 30%, #c8303c, #8a1420 70%)" }}
        >
          <span className="text-[min(5vw,26px)]">✦</span>
        </button>
      </div>
      <p
        className={`font-sans text-[11px] tracking-[0.4em] text-gold-100/60 uppercase ${phase === "sealed" ? "reveal" : "invisible"}`}
        style={{ animationDelay: "1.8s" }}
      >
        Tap the seal to open · sound on
      </p>
    </div>
  );
}
