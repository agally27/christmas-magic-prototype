"use client";

import { useEffect, useMemo, useRef } from "react";
import { seeded } from "@/cards/shared";
import { SnowCanvas } from "@/cards/SnowCanvas";
import type { Actor, Cam, Glow, Key, Shot, Sparkle } from "./types";

type Spec = { kf: Keyframe[]; timing: KeyframeAnimationOptions };

/** When each shot starts: the next one begins as this one's crossfade into it starts. */
export function shotStarts(shots: Shot[]) {
  const starts: number[] = [];
  let t = 0;
  shots.forEach((s, i) => {
    starts.push(t);
    t += s.dur - (shots[i + 1]?.fade ?? 0);
  });
  return starts;
}

export function filmLength(shots: Shot[]) {
  const starts = shotStarts(shots);
  return starts[starts.length - 1] + shots[shots.length - 1].dur;
}

const EASE = "cubic-bezier(0.45, 0, 0.55, 1)";
const ms = (s: number) => Math.round(s * 1000);

/** Keyframes for a path of keys, carrying missing values forward. */
function track<T extends { t: number; ease?: string }>(keys: T[], at: number, frame: (k: T) => Keyframe): Spec {
  const t0 = keys[0].t;
  const span = Math.max(keys[keys.length - 1].t - t0, 0.001);
  const kf = keys.map((k, i) => ({
    ...frame(k),
    offset: keys.length === 1 ? undefined : (k.t - t0) / span,
    easing: keys[i + 1]?.ease ?? EASE,
  }));
  if (kf.length === 1) kf.push({ ...kf[0] });
  return { kf, timing: { delay: ms(at + t0), duration: ms(span), fill: "both" } };
}

function resolveKeys(keys: Key[]) {
  let last = { x: 50, y: 100, s: 1, r: 0, o: 1, f: 1 };
  return keys.map((k) => {
    last = { x: k.x ?? last.x, y: k.y ?? last.y, s: k.s ?? last.s, r: k.r ?? last.r, o: k.o ?? last.o, f: k.f ?? last.f };
    return { t: k.t, ease: k.ease, ...last };
  });
}

/** The camera as a transform of the painting inside the frame. */
function camFrame(c: Cam, kw: number): Keyframe {
  const tx = Math.min(0, Math.max(100 * kw - 100 * c.s, 50 * kw - c.x * c.s));
  const ty = Math.min(0, Math.max(100 - 100 * c.s, 50 - c.y * c.s));
  return { transform: `translate(${tx.toFixed(3)}%, ${ty.toFixed(3)}%) scale(${c.s})` };
}

const smooth = (u: number) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));

/** A value along keys at time t, eased roughly as the animation eases it. */
function along<T extends { t: number; ease?: string }>(keys: T[], t: number, get: (k: T) => number | undefined) {
  const ks = keys.filter((k) => get(k) !== undefined);
  if (!ks.length) return undefined;
  if (t <= ks[0].t) return get(ks[0])!;
  for (let n = 1; n < ks.length; n++) {
    const a = ks[n - 1];
    const b = ks[n];
    if (t <= b.t) {
      const u = (t - a.t) / Math.max(b.t - a.t, 1e-6);
      const e = b.ease === "linear" ? u : smooth(u);
      return get(a)! + (get(b)! - get(a)!) * e;
    }
  }
  return get(ks[ks.length - 1])!;
}

/**
 * On a narrow screen only a slice of the painting fits, so the camera is
 * nudged to keep the lead character in view. Where the painted camera
 * already shows them it is left alone, so wide screens see the shot as
 * composed.
 */
function followCam(shot: Shot, kw: number): Cam[] {
  const actors = shot.actors ?? [];
  if (!actors.length || kw >= 0.95) return shot.cam;
  let leads: { t: number; i: number }[];
  if (Array.isArray(shot.lead)) leads = shot.lead;
  else if (typeof shot.lead === "number") leads = [{ t: 0, i: shot.lead }];
  else {
    const travel = actors.map((a) => {
      const xs = a.keys.map((k) => k.x).filter((x): x is number => x !== undefined);
      return xs.length ? Math.max(...xs) - Math.min(...xs) : 0;
    });
    leads = [{ t: 0, i: travel.indexOf(Math.max(...travel)) }];
  }
  const xOf = (i: number, t: number) => along(actors[i].keys, t, (k) => k.x) ?? 50;
  const BLEND = 1.6;
  const times = new Set<number>();
  for (let t = 0; t < shot.dur; t += 0.25) times.add(Math.round(t * 100) / 100);
  shot.cam.forEach((c) => times.add(c.t));
  times.add(shot.dur);
  return [...times]
    .sort((a, b) => a - b)
    .map((t) => {
      const c = { x: along(shot.cam, t, (k) => k.x)!, y: along(shot.cam, t, (k) => k.y)!, s: along(shot.cam, t, (k) => k.s)! };
      let n = 0;
      while (n + 1 < leads.length && leads[n + 1].t <= t) n++;
      let ax = xOf(leads[n].i, t);
      if (n > 0 && t - leads[n].t < BLEND) {
        const from = xOf(leads[n - 1].i, t);
        ax = from + (ax - from) * smooth((t - leads[n].t) / BLEND);
      }
      // Keep the lead within the middle half of what is visible.
      const lim = ((50 * kw) / c.s) * 0.5;
      return { t, y: c.y, s: c.s, x: Math.min(ax + lim, Math.max(ax - lim, c.x)), ease: "linear" };
    });
}

/** The pose shown at each moment, as a list of changes. */
function poseChanges(actor: Actor) {
  const out: { t: number; i: number }[] = [{ t: 0, i: 0 }];
  for (const p of actor.poses ?? []) {
    if ("cycle" in p) {
      const step = 1 / p.fps;
      let n = 0;
      for (let t = p.t; t < p.until - 1e-6; t += step, n++) out.push({ t, i: p.cycle[n % p.cycle.length] });
    } else out.push(p);
  }
  out.sort((a, b) => a.t - b.t);
  // A later change at the same moment replaces an earlier one (e.g. a film that opens on pose 3).
  const merged = out.filter((c, n) => n === out.length - 1 || out[n + 1].t - c.t > 1e-6);
  // Always end on a keyframe at offset 1, so a single change still holds.
  if (merged.length === 1) merged.push({ t: merged[0].t + 0.001, i: merged[0].i });
  return merged;
}

/**
 * Plays painted shots inside a frame of the given aspect. Everything runs
 * on the compositor through the Web Animations API, started together so
 * the shots, characters and lights stay in step with each other.
 */
export function Scene({ shots, aspect, delay = 0, paper = true }: { shots: Shot[]; aspect: number; delay?: number; paper?: boolean }) {
  const specs = useRef(new Map<HTMLElement, Spec[]>());
  const starts = useMemo(() => shotStarts(shots), [shots]);

  const reg = (...list: Spec[]) => (el: HTMLElement | null) => {
    if (el) specs.current.set(el, list);
  };

  // When the frame changes shape (a phone turned sideways), the camera
  // keyframes are rebuilt and picked up where the film had got to.
  const startedAt = useRef<number | null>(null);
  useEffect(() => {
    const now = performance.now();
    startedAt.current ??= now;
    const elapsed = now - startedAt.current;
    const anims: Animation[] = [];
    for (const [el, list] of specs.current) {
      if (!el.isConnected) {
        specs.current.delete(el);
        continue;
      }
      for (const s of list) {
        const a = el.animate(s.kf, { ...s.timing, delay: (Number(s.timing.delay) || 0) + ms(delay) });
        if (elapsed > 0) a.currentTime = elapsed;
        anims.push(a);
      }
    }
    return () => anims.forEach((a) => a.cancel());
  }, [delay, aspect]);

  return (
    <div className="absolute inset-0 overflow-clip bg-black" style={{ containerType: "inline-size" }}>
      {shots.map((shot, si) => {
        const at = starts[si];
        const imgAspect = shot.aspect ?? 16 / 9;
        const kw = aspect / imgAspect;
        const fade = shot.fade ?? (si === 0 ? 1.2 : 0);
        const last = si === shots.length - 1;
        const vis: Spec = {
          kf: last
            ? [{ opacity: 0 }, { opacity: 1 }]
            : [{ opacity: 0 }, { opacity: 1, offset: fade / shot.dur }, { opacity: 1, offset: 0.9999 }, { opacity: 0 }],
          timing: { delay: ms(at), duration: ms(last ? Math.max(fade, 0.001) : shot.dur), fill: "both", easing: "linear" },
        };
        const cam = shot.cam.length ? followCam(shot, kw) : [{ t: 0, x: 50, y: 50, s: 1 }];
        return (
          <div key={si} ref={reg(vis)} className="absolute inset-0 overflow-clip" style={{ opacity: 0, zIndex: si }}>
            <div
              ref={reg(track(cam, at, (c) => camFrame(c, kw)))}
              className="absolute top-0 left-0 h-full will-change-transform"
              style={{ width: `${(100 / kw).toFixed(4)}%`, transformOrigin: "0 0" }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={shot.bg} alt="" draggable={false} className="absolute inset-0 h-full w-full object-cover" />
              {shot.swaps?.map((sw, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={i}
                  ref={reg({ kf: [{ opacity: 0 }, { opacity: 1 }], timing: { delay: ms(at + sw.at), duration: ms(sw.fade ?? 1.2), fill: "both" } })}
                  src={sw.src}
                  alt=""
                  draggable={false}
                  className="absolute inset-0 h-full w-full object-cover"
                  style={{ opacity: 0 }}
                />
              ))}
              {shot.rays ? <Rays strength={shot.rays} /> : null}
              {shot.glows?.map((g, i) => <GlowSpot key={i} glow={g} at={at} reg={reg} seed={si * 100 + i} />)}
              {shot.actors?.map((a, i) => <ActorView key={i} actor={a} at={at} reg={reg} z={a.z ?? i + 1} />)}
              {shot.sparkles?.map((s, i) => <Sparkles key={i} sparkle={s} at={at} reg={reg} seed={si * 100 + i} />)}
            </div>
            {shot.tint && <div className="pointer-events-none absolute inset-0" style={{ background: shot.tint }} />}
            {shot.snow ? <SnowCanvas className="pointer-events-none absolute inset-0" density={shot.snow} /> : null}
          </div>
        );
      })}
      {/* Inside a 3D-transformed card the multiply blend falls back to normal and washes the painting out, so cards turn it off. */}
      {paper && (
        <div
          className="pointer-events-none absolute inset-0 mix-blend-multiply"
          style={{ zIndex: 50, backgroundImage: "url(/textures/paper.png)", backgroundSize: "cover", opacity: 0.32 }}
        />
      )}
      {(
        <>
          <div
            className="pointer-events-none absolute inset-0"
            style={{ zIndex: 51, background: "radial-gradient(ellipse 80% 75% at 50% 50%, transparent 55%, rgba(30,14,6,0.38) 100%)" }}
          />
        </>
      )}
    </div>
  );
}

type Reg = (...list: Spec[]) => (el: HTMLElement | null) => void;

function ActorView({ actor, at, reg, z }: { actor: Actor; at: number; reg: Reg; z: number }) {
  const keys = resolveKeys(actor.keys);
  const srcs = Array.isArray(actor.src) ? actor.src : [actor.src];
  const changes = srcs.length > 1 ? poseChanges(actor) : [];
  const origin = actor.origin ?? "50% 100%";

  const place = track(keys, at, (k) => ({ transform: `translate(${k.x}%, ${k.y}%)`, opacity: k.o }));
  const turn = track(keys, at, (k) => ({ transform: `rotate(${k.r}deg) scale(${k.s * k.f}, ${k.s})` }));

  const poseSpecs = srcs.map((_, p) => {
    if (!changes.length) return null;
    const t0 = changes[0].t;
    const span = Math.max(changes[changes.length - 1].t - t0, 0.001);
    const kf: Keyframe[] = changes.map((c) => ({ opacity: c.i === p ? 1 : 0, offset: (c.t - t0) / span, easing: "step-end" }));
    return { kf, timing: { delay: ms(at + t0), duration: ms(span), fill: "both" as const } };
  });

  const bobs: Spec[] = (actor.bob ?? []).map(([amp, period, from, until]) => ({
    kf: [{ transform: "translateY(0)" }, { transform: `translateY(-${amp}%)` }, { transform: "translateY(0)" }],
    timing: { delay: ms(at + from), duration: ms(period), iterations: Math.max(1, Math.round((until - from) / period)), easing: "ease-in-out" },
  }));
  const sway = actor.sway
    ? {
        kf: [{ transform: `rotate(${-actor.sway[0]}deg)` }, { transform: `rotate(${actor.sway[0]}deg)` }],
        timing: { duration: ms(actor.sway[1]), iterations: Infinity, direction: "alternate" as const, easing: "ease-in-out" },
      }
    : null;

  return (
    <div ref={reg(place)} className="pointer-events-none absolute inset-0 will-change-transform" style={{ zIndex: z, opacity: 0 }}>
      <div className="absolute top-0 left-0" style={{ width: `${actor.w}%`, transform: "translate(-50%, -100%)" }}>
        {actor.shadow && (
          <div
            className="absolute left-[18%] h-[7%] w-[64%] rounded-[50%]"
            style={{ bottom: "-3%", background: "radial-gradient(closest-side, rgba(40,30,50,0.38), transparent)" }}
          />
        )}
        <div ref={reg(turn)} style={{ transformOrigin: origin }}>
          <div ref={bobs.length ? reg(...bobs) : undefined}>
            <div ref={sway ? reg(sway) : undefined} style={{ transformOrigin: origin }}>
              <div className="relative" style={{ filter: actor.filter }}>
                {srcs.map((src, p) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={p}
                    ref={poseSpecs[p] ? reg(poseSpecs[p]!) : undefined}
                    src={src}
                    alt=""
                    draggable={false}
                    className={p === 0 ? "block w-full" : "absolute inset-0 h-full w-full"}
                    style={{ opacity: p === 0 ? 1 : 0 }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function GlowSpot({ glow, at, reg, seed }: { glow: Glow; at: number; reg: Reg; seed: number }) {
  const o = glow.o ?? 0.8;
  const rng = seeded(seed + 7);
  const appear: Spec = { kf: [{ opacity: 0 }, { opacity: 1 }], timing: { delay: ms(at + (glow.at ?? 0)), duration: ms(glow.fade ?? (glow.at ? 1.2 : 0.001)), fill: "both" } };
  let loop: Spec | null = null;
  if (glow.mode === "flicker") {
    const kf = Array.from({ length: 9 }, (_, i) => ({ opacity: i === 0 || i === 8 ? o : o * (0.7 + rng() * 0.3), transform: `scale(${(0.96 + rng() * 0.08).toFixed(3)})` }));
    loop = { kf, timing: { duration: 1400 + rng() * 600, iterations: Infinity, easing: "ease-in-out" } };
  } else if (glow.mode === "twinkle") {
    loop = { kf: [{ opacity: o }, { opacity: o * 0.25 }, { opacity: o }], timing: { duration: 900 + rng() * 1400, delay: rng() * 1500, iterations: Infinity, easing: "ease-in-out" } };
  } else if (glow.mode === "pulse") {
    loop = { kf: [{ opacity: o * 0.7 }, { opacity: o }, { opacity: o * 0.7 }], timing: { duration: 3200 + rng() * 1000, iterations: Infinity, easing: "ease-in-out" } };
  }
  return (
    <div
      ref={reg(appear)}
      className="pointer-events-none absolute mix-blend-screen"
      style={{ left: `${glow.x}%`, top: `${glow.y}%`, width: `${glow.r * 2}%`, aspectRatio: "1", transform: "translate(-50%, -50%)", opacity: 0, zIndex: 90 }}
    >
      <div
        ref={loop ? reg(loop) : undefined}
        className="h-full w-full rounded-full"
        style={{ opacity: o, background: `radial-gradient(closest-side, ${glow.color}, transparent)` }}
      />
    </div>
  );
}

function Sparkles({ sparkle, at, reg, seed }: { sparkle: Sparkle; at: number; reg: Reg; seed: number }) {
  const rng = seeded(seed + 31);
  const n = sparkle.count ?? 16;
  const spread = sparkle.spread ?? 6;
  const color = sparkle.color ?? "#fff1b8";
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const a = rng() * Math.PI * 2;
        const d = spread * (0.3 + rng() * 0.7);
        const size = 0.35 + rng() * 0.5;
        const t = at + sparkle.at + rng() * 0.8;
        const dx = Math.cos(a) * d * 6;
        const dy = Math.sin(a) * d * 6 - 120;
        const spec: Spec = {
          kf: [
            { opacity: 0, transform: "translate(-50%, -50%) scale(0)" },
            { opacity: 1, transform: `translate(${(-50 + dx * 0.4).toFixed(1)}%, ${(-50 + dy * 0.4).toFixed(1)}%) scale(1)`, offset: 0.25 },
            { opacity: 0, transform: `translate(${(-50 + dx).toFixed(1)}%, ${(-50 + dy).toFixed(1)}%) scale(0.3)` },
          ],
          timing: { delay: ms(t), duration: ms(1.6 + rng()), fill: "both", easing: "ease-out" },
        };
        return (
          <div
            key={i}
            ref={reg(spec)}
            className="pointer-events-none absolute rounded-full mix-blend-screen"
            style={{
              left: `${sparkle.x}%`,
              top: `${sparkle.y}%`,
              width: `${size}%`,
              aspectRatio: "1",
              opacity: 0,
              zIndex: 95,
              background: `radial-gradient(closest-side, #fff, ${color} 45%, transparent)`,
              boxShadow: `0 0 6px 2px ${color}`,
            }}
          />
        );
      })}
    </>
  );
}

/** Soft beams of light from the upper left, slowly breathing. */
function Rays({ strength }: { strength: number }) {
  return (
    <div
      className="ray-breathe pointer-events-none absolute inset-0 mix-blend-screen"
      style={{
        zIndex: 80,
        opacity: strength,
        background:
          "linear-gradient(115deg, transparent 8%, rgba(255,232,180,0.32) 12%, transparent 17%, transparent 24%, rgba(255,232,180,0.22) 27%, transparent 33%, transparent 40%, rgba(255,232,180,0.28) 44%, transparent 50%)",
        maskImage: "linear-gradient(to bottom, black 0%, rgba(0,0,0,0.6) 60%, transparent 100%)",
        WebkitMaskImage: "linear-gradient(to bottom, black 0%, rgba(0,0,0,0.6) 60%, transparent 100%)",
      }}
    />
  );
}
