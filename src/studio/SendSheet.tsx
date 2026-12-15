"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";
import type { GreetingConfig } from "@/config/greeting";
import { shareText, shareTitle } from "@/config/formats";
import type { Occasion } from "@/config/occasions";

/**
 * Every way to send a greeting: the phone's own share sheet first (it lists
 * WhatsApp, Messages, Mail and the rest), then direct buttons for when
 * that isn't available, a link to copy and a QR code for printed cards.
 */
export function SendSheet({
  formatTitle,
  path,
  config,
  occasion = "christmas",
  onClose,
}: {
  formatTitle: string;
  path: string;
  config: GreetingConfig;
  occasion?: Occasion;
  onClose: () => void;
}) {
  // Greeting links are long (everything is packed into them), so ask for a
  // short one; until it arrives, or if short links aren't available, use the long one.
  const [short, setShort] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    fetch("/api/short", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ path }) })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { path?: string } | null) => {
        if (!cancelled && j?.path) setShort(j.path);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [path]);
  const url = `${window.location.origin}${short ?? path}`;
  const title = shareTitle(config, occasion);
  const text = shareText(config, occasion);
  const [qr, setQr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  useEffect(() => {
    QRCode.toDataURL(url, { margin: 2, width: 560, errorCorrectionLevel: "M", color: { dark: "#0b1030", light: "#fbf6ea" } })
      .then(setQr)
      .catch(() => setQr(null));
  }, [url]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose]);

  const share = async () => {
    try {
      await navigator.share({ title, text, url });
    } catch {
      // Cancelled.
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt("Copy this link", url);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const message = `${text}\n${url}`;
  const options = [
    { label: "WhatsApp", href: `https://wa.me/?text=${encodeURIComponent(message)}`, icon: "💬" },
    { label: "Messages", href: `sms:?&body=${encodeURIComponent(message)}`, icon: "✉️" },
    {
      label: "Email",
      href: `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`${text}\n\n${url}\n\nWith love,\n${config.senderName}`)}`,
      icon: "📧",
    },
  ];

  const btn =
    "flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-3 font-sans text-sm text-gold-100 transition hover:border-gold-300/50 hover:bg-white/[0.08]";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center" onClick={onClose} role="dialog" aria-modal aria-label={`Send ${formatTitle}`}>
      <div
        className="max-h-[92svh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-white/10 bg-[#0b1030] p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-sans text-[10px] tracking-[0.3em] text-gold-200/60 uppercase">Send {formatTitle}</p>
            <h2 className="mt-1 font-serif text-2xl text-gold-100">To {config.recipientName}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-2 text-gold-100/60 transition hover:text-gold-100">
            ✕
          </button>
        </div>

        <p className="mt-4 rounded-xl bg-white/[0.04] p-3 font-sans text-[13px] leading-relaxed text-gold-100/70">
          {text} <span className="break-all text-gold-200/80">{url.length > 70 ? `${url.slice(0, 64)}…` : url}</span>
        </p>

        {canShare && (
          <button type="button" onClick={share} className="mt-4 w-full rounded-xl bg-gold-200/20 px-4 py-3.5 font-sans text-sm font-medium tracking-wide text-gold-100 ring-1 ring-gold-300/50 transition hover:bg-gold-200/30">
            Share… <span className="font-light text-gold-100/60">(WhatsApp, Messages, Mail…)</span>
          </button>
        )}

        <div className="mt-3 grid grid-cols-3 gap-2">
          {options.map((o) => (
            <a key={o.label} href={o.href} target={o.label === "WhatsApp" ? "_blank" : undefined} rel="noreferrer" className={btn}>
              <span aria-hidden>{o.icon}</span>
              {o.label}
            </a>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button type="button" onClick={copy} className={btn}>
            {copied ? "Copied ✓" : "Copy link"}
          </button>
          <a href={path} target="_blank" rel="noreferrer" className={btn}>
            Open preview ↗
          </a>
        </div>

        <div className="mt-5 flex items-center gap-4 rounded-2xl bg-white/[0.03] p-4">
          {qr ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={qr} alt={`QR code that opens the greeting for ${config.recipientName}`} className="h-28 w-28 shrink-0 rounded-lg" />
          ) : (
            <div className="h-28 w-28 shrink-0 rounded-lg bg-white/5" />
          )}
          <div className="min-w-0">
            <p className="font-serif text-lg text-gold-100">QR code</p>
            <p className="mt-1 font-sans text-[12px] leading-relaxed text-gold-100/60">Print it inside a paper card. Scanning it opens the greeting.</p>
            {qr && (
              <a href={qr} download={`christmas-gift-for-${config.recipientName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`} className="mt-2 inline-block font-sans text-[11px] tracking-[0.2em] text-gold-200 uppercase underline-offset-4 hover:underline">
                Download QR
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
