"use client";

import { useState } from "react";
import { normaliseGreeting, type GreetingConfig, type TrackId } from "@/config/greeting";
import { encodeConfig } from "@/config/loadGreeting";
import { TRACKS } from "@/audio/tracks";

/**
 * Developer/creator panel (enable with `?edit=1`). Edits apply live to the
 * running world — proof that personalisation is pure data, decoupled from
 * the renderer — and can be exported as a shareable link.
 */
export function Editor({
  config,
  onChange,
  onReplay,
  onFinale,
}: {
  config: GreetingConfig;
  onChange: (c: GreetingConfig) => void;
  onReplay: () => void;
  onFinale: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const set = (patch: Partial<GreetingConfig>) => onChange(normaliseGreeting({ ...config, ...patch, subtitle: patch.subtitle ?? config.subtitle ?? "" }, config));

  const share = async () => {
    const url = `${window.location.origin}${window.location.pathname}?g=${encodeConfig(config)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt("Share link", url);
    }
  };

  const field = "mt-1 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 font-sans text-sm text-gold-100 outline-none focus:border-gold-300/60";
  const label = "block font-sans text-[10px] tracking-[0.25em] text-gold-200/70 uppercase";

  return (
    <>
      <button
        type="button"
        data-ui
        onClick={() => setOpen((o) => !o)}
        className="pointer-events-auto absolute bottom-5 left-5 z-40 rounded-full border border-white/10 bg-white/[0.06] px-4 py-2 font-sans text-[11px] tracking-[0.25em] text-gold-100/80 uppercase backdrop-blur-md hover:text-gold-100"
      >
        {open ? "Close" : "Personalise"}
      </button>
      <aside
        data-ui
        className={`pointer-events-auto absolute top-0 bottom-0 left-0 z-30 w-[min(360px,92vw)] overflow-y-auto border-r border-white/10 bg-[#070a22]/85 p-6 pb-20 backdrop-blur-xl transition-transform duration-500 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <h3 className="font-serif text-2xl text-gold-100">Personalise</h3>
        <p className="mt-1 font-sans text-xs text-gold-100/50">Changes apply instantly. The world is never rebuilt.</p>
        <div className="mt-6 space-y-4">
          <label className={label}>
            Recipient
            <input className={field} value={config.recipientName} onChange={(e) => set({ recipientName: e.target.value })} />
          </label>
          <label className={label}>
            From
            <input className={field} value={config.senderName} onChange={(e) => set({ senderName: e.target.value })} />
          </label>
          <label className={label}>
            Message
            <textarea rows={4} className={field} value={config.message} onChange={(e) => set({ message: e.target.value })} />
          </label>
          <label className={label}>
            Subtitle (optional)
            <input className={field} value={config.subtitle ?? ""} onChange={(e) => set({ subtitle: e.target.value })} />
          </label>
          <label className={label}>
            Music
            <select className={field} value={config.music} onChange={(e) => set({ music: e.target.value as TrackId })}>
              {Object.entries(TRACKS).map(([id, t]) => (
                <option key={id} value={id} className="bg-[#070a22]">
                  {t.title}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-2">
          <button type="button" onClick={onFinale} className="rounded-lg border border-white/10 py-2 font-sans text-xs text-gold-100/80 hover:bg-white/5">
            Jump to greeting
          </button>
          <button type="button" onClick={onReplay} className="rounded-lg border border-white/10 py-2 font-sans text-xs text-gold-100/80 hover:bg-white/5">
            Replay journey
          </button>
          <button
            type="button"
            onClick={share}
            className="col-span-2 rounded-lg bg-gold-300/20 py-2.5 font-sans text-xs tracking-wider text-gold-100 ring-1 ring-gold-300/40 hover:bg-gold-300/30"
          >
            {copied ? "Link copied ✓" : "Copy share link"}
          </button>
        </div>
      </aside>
    </>
  );
}
