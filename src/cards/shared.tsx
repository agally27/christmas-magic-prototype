import { Fragment } from "react";
import type { GreetingConfig } from "@/config/greeting";

export interface FaceProps {
  config: GreetingConfig;
}

/** Small deterministic random, so card art is identical on every render. */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Script names shrink gracefully as they get longer. */
export function nameSize(name: string, base: number, fit = 8) {
  const n = Math.max(fit, name.length);
  return `${Math.max(base * 0.42, (base * fit) / n)}cqw`;
}

/** Message text with the sender's line breaks kept. */
export function Lines({ text }: { text: string }) {
  return (
    <>
      {text.split("\n").map((line, i, all) => (
        <Fragment key={i}>
          {line}
          {i < all.length - 1 && <br />}
        </Fragment>
      ))}
    </>
  );
}

export interface BackTheme {
  paper: string;
  ink: string;
  accent: string;
  border: string;
}

/** The inside of a folded card: the personal message. */
export function CardBack({
  config,
  theme,
  motif,
}: FaceProps & { theme: BackTheme; motif?: React.ReactNode }) {
  return (
    <div
      className="card-face"
      style={{ background: theme.paper, color: theme.ink }}
    >
      <div
        className="pointer-events-none absolute inset-[3.5cqw] rounded-[1.5cqw] border"
        style={{ borderColor: theme.border }}
      />
      <div
        className="pointer-events-none absolute inset-[4.6cqw] rounded-[1cqw] border"
        style={{ borderColor: theme.border, opacity: 0.5 }}
      />
      {/* Padding lives on this inner box: cqw units measure the face's content box. */}
      <div className="absolute inset-0 flex flex-col items-center justify-center px-[10cqw] text-center">
        <p
          className="font-script leading-none"
          style={{
            fontSize: nameSize(`Dear ${config.recipientName},`, 10, 13),
            color: theme.accent,
          }}
        >
          Dear {config.recipientName},
        </p>
        <p className="mt-[6cqw] font-serif text-[5.6cqw] leading-[1.45] italic">
          <Lines text={config.message} />
        </p>
        <p className="mt-[7cqw] font-sans text-[2.4cqw] tracking-[0.4em] uppercase opacity-70">
          With love from
        </p>
        <p
          className="mt-[1.5cqw] font-script leading-tight"
          style={{
            fontSize: nameSize(config.senderName, 9, 14),
            color: theme.accent,
          }}
        >
          {config.senderName}
        </p>
        {motif && <div className="mt-[6cqw] w-[22cqw]">{motif}</div>}
      </div>
    </div>
  );
}
