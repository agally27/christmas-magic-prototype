import type { TrackId } from "@/config/greeting";
import type { Score } from "./scores";
import { TRACKS, type Track } from "./tracks";

/**
 * A small Web Audio music engine.
 *
 * - Nothing is created until `unlock()` runs inside a user gesture, so the
 *   browser's autoplay policy is always respected.
 * - Procedural tracks are performed with a lookahead scheduler: music box
 *   (additive bell partials), a warm analogue-style pad, soft bass, sparse
 *   high "sleigh bell" twinkles, all through a generated hall reverb.
 * - File tracks stream through an <audio> element into the same chain.
 */

type Listener = () => void;

interface ScheduledEvent {
  beat: number;
  play: (time: number, secPerBeat: number) => void;
}

const midiToHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

export class MusicEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private input!: GainNode;
  private bus: GainNode | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private fileEl: HTMLAudioElement | null = null;
  private listeners = new Set<Listener>();

  private score: Score | null = null;
  private events: ScheduledEvent[] = [];
  private eventIndex = 0;
  private loopStart = 0;
  private loopIndex = 0;
  private seed = 1;

  playing = false;
  volume = 0.7;
  trackId: TrackId = "starlight-waltz";

  /** The sender's own song, when they uploaded one. It replaces the built-in track. */
  private custom: Track | null = null;

  get track(): Track {
    const t = this.custom ?? TRACKS[this.trackId];
    // A painted story passes its own song in with setCustomSong; elsewhere "story" means the default waltz.
    return t.kind === "story" ? TRACKS["starlight-waltz"] : t;
  }

  setCustomSong(src: string | undefined, title = "A song for you") {
    const next: Track | null = src ? { kind: "file", title, src } : null;
    if (next?.kind === "file" && this.custom?.kind === "file" && next.src === this.custom.src) return;
    this.custom = next;
    if (this.ctx && this.playing) {
      this.load(this.trackId);
      if (this.fileEl) void this.fileEl.play();
    }
    this.emit();
  }

  /* ---------------------------------------------------------------------- */
  /*  Voice message                                                         */
  /* ---------------------------------------------------------------------- */

  private voiceEl: HTMLAudioElement | null = null;
  private ducked = false;
  voicePlaying = false;
  voiceUrl: string | null = null;

  setVoice(src: string | undefined) {
    if ((src ?? null) === this.voiceUrl) return;
    this.stopVoice();
    this.voiceUrl = src ?? null;
    this.voiceEl = null;
    this.emit();
  }

  /**
   * Call inside a tap. iPhones only let an <audio> element play later if it
   * was first started from a gesture, so start it silently and stop it.
   */
  primeVoice() {
    if (!this.voiceUrl) return;
    const el = this.voiceElement();
    el.muted = true;
    void el
      .play()
      .then(() => {
        if (!this.voicePlaying) {
          el.pause();
          el.currentTime = 0;
        }
        el.muted = false;
      })
      .catch(() => {
        el.muted = false;
      });
  }

  /** Plays the voice message, dipping the music underneath it. */
  playVoice() {
    if (!this.voiceUrl) return;
    const el = this.voiceElement();
    el.muted = false;
    el.currentTime = 0;
    this.voicePlaying = true;
    this.duck(true);
    void el.play().catch(() => {
      this.voicePlaying = false;
      this.duck(false);
      this.emit();
    });
    this.emit();
  }

  stopVoice() {
    if (!this.voiceEl || !this.voicePlaying) return;
    this.voiceEl.pause();
    this.voicePlaying = false;
    this.duck(false);
    this.emit();
  }

  private voiceElement() {
    if (!this.voiceEl) {
      // Played directly rather than through Web Audio: it works whatever the
      // file host's CORS headers, and iPhones play it even on silent.
      const el = new Audio(this.voiceUrl!);
      el.preload = "auto";
      el.setAttribute("playsinline", "");
      el.addEventListener("ended", () => {
        this.voicePlaying = false;
        this.duck(false);
        this.emit();
      });
      this.voiceEl = el;
    }
    return this.voiceEl;
  }

  private duck(on: boolean) {
    this.ducked = on;
    if (this.ctx && this.playing) this.fadeTo(this.volume, on ? 0.6 : 1.5);
  }

  subscribe = (fn: Listener) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };

  private emit() {
    this.listeners.forEach((fn) => fn());
  }

  /**
   * Must be called from a user gesture (click / tap / key). Safe to call on
   * every tap: it re-asserts the iOS audio session each time.
   */
  unlock() {
    this.enterPlaybackSession();
    if (this.ctx) {
      void this.ctx.resume();
      this.primeOutput();
      return;
    }
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctor();
    this.ctx = ctx;
    // Resume synchronously inside the gesture: iOS creates contexts suspended.
    void ctx.resume();
    this.primeOutput();

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.ratio.value = 3;
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(compressor).connect(ctx.destination);

    this.input = ctx.createGain();
    const dry = ctx.createGain();
    dry.gain.value = 0.75;
    const reverb = ctx.createConvolver();
    reverb.buffer = this.impulse(3.4);
    const wet = ctx.createGain();
    wet.gain.value = 0.5;
    this.input.connect(dry).connect(this.master);
    this.input.connect(reverb).connect(wet).connect(this.master);

    // iOS suspends ("interrupted") on calls, Siri or locking: pick up again.
    const revive = () => {
      if (this.playing && this.ctx && this.ctx.state !== "running" && document.visibilityState === "visible") {
        void this.ctx.resume();
        void this.keepAlive?.play().catch(() => {});
      }
    };
    ctx.addEventListener("statechange", () => {
      revive();
      this.emit();
    });
    document.addEventListener("visibilitychange", revive);
  }

  private keepAlive: HTMLAudioElement | null = null;

  /**
   * iPhones mute Web Audio when the Ring/Silent switch is on silent, unless
   * the page's audio session is "playback" (like a video). Safari 17+ lets us
   * ask for that directly; older iOS switches category when an <audio>
   * element plays, so a silent looping clip keeps us in "playback".
   */
  private enterPlaybackSession() {
    const nav = navigator as Navigator & { audioSession?: { type: string } };
    if (nav.audioSession) {
      // Modern Safari: ask for the playback category directly. Don't also
      // play the <audio> fallback: starting it can interrupt Web Audio.
      try {
        nav.audioSession.type = "playback";
        return;
      } catch {
        // Fall through to the <audio> technique.
      }
    }
    if (!this.keepAlive) {
      const el = document.createElement("audio");
      el.src = silentWavUrl();
      el.loop = true;
      el.preload = "auto";
      el.setAttribute("playsinline", "");
      el.setAttribute("x-webkit-airplay", "deny");
      this.keepAlive = el;
    }
    void this.keepAlive.play().catch(() => {});
  }

  /** True when the engine wants to play but the browser has paused the audio. */
  get blocked() {
    return this.playing && !!this.ctx && this.ctx.state !== "running";
  }

  /** Snapshot for the `?debug=audio` panel. */
  diagnostics() {
    const nav = navigator as Navigator & { audioSession?: { type: string; state?: string } };
    return {
      contextState: this.ctx?.state ?? "not created",
      currentTime: this.ctx ? this.ctx.currentTime.toFixed(2) : "-",
      sampleRate: this.ctx?.sampleRate ?? "-",
      baseLatency: this.ctx && "baseLatency" in this.ctx ? this.ctx.baseLatency.toFixed(3) : "-",
      masterGain: this.ctx ? this.master.gain.value.toFixed(2) : "-",
      enginePlaying: this.playing,
      track: this.trackId,
      audioSession: nav.audioSession ? `${nav.audioSession.type} / ${nav.audioSession.state ?? "?"}` : "unsupported",
      keepAlive: this.keepAlive ? (this.keepAlive.paused ? "paused" : "playing") : "not used",
    };
  }

  /** A plain 1-second beep straight to the speakers, bypassing the music graph. */
  testTone() {
    this.unlock();
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.frequency.value = 660;
    g.gain.setValueAtTime(0.3, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1);
    osc.connect(g).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 1.05);
  }

  /** Play one silent sample: older WebKit only unlocks output once a source starts in a gesture. */
  private primeOutput() {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = ctx.createBuffer(1, 1, 22050);
    src.connect(ctx.destination);
    src.start(0);
  }

  async play(trackId: TrackId = this.trackId) {
    if (!this.ctx) return;
    await this.ctx.resume();
    if (trackId !== this.trackId || !this.bus) this.load(trackId);
    if (this.fileEl) void this.fileEl.play();
    this.fadeTo(this.track.kind === "none" ? 0 : this.volume, 1.2);
    this.playing = this.track.kind !== "none";
    this.emit();
  }

  pause() {
    if (!this.ctx || !this.playing) return;
    this.playing = false;
    this.fadeTo(0, 0.5);
    const ctx = this.ctx;
    setTimeout(() => {
      if (!this.playing) {
        this.fileEl?.pause();
        this.keepAlive?.pause();
        void ctx.suspend();
      }
    }, 600);
    this.emit();
  }

  toggle() {
    if (this.playing) {
      this.pause();
    } else {
      // We're inside a tap: re-unlock so iOS lets the sound out.
      this.unlock();
      void this.play();
    }
  }

  setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.ctx && this.playing) this.fadeTo(this.volume, 0.1);
    this.emit();
  }

  /** Change track; plays immediately if music is already on. */
  setTrack(trackId: TrackId) {
    if (trackId === this.trackId && this.bus) return;
    this.trackId = trackId;
    if (this.ctx && this.playing) {
      this.load(trackId);
      if (this.fileEl) void this.fileEl.play();
      this.playing = this.track.kind !== "none";
      if (!this.playing) this.fadeTo(0, 0.5);
    }
    this.emit();
  }

  dispose() {
    this.voiceEl?.pause();
    if (this.timer) clearInterval(this.timer);
    this.fileEl?.pause();
    this.keepAlive?.pause();
    void this.ctx?.close();
    this.ctx = null;
  }

  /* ---------------------------------------------------------------------- */

  private fadeTo(value: number, seconds: number) {
    if (!this.ctx) return;
    const g = this.master.gain;
    const now = this.ctx.currentTime;
    const target = value * 0.9 * (this.ducked ? 0.22 : 1);
    g.cancelScheduledValues(now);
    g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(target, now + seconds);
  }

  private load(trackId: TrackId) {
    const ctx = this.ctx!;
    this.trackId = trackId;
    // Fade the previous bus out; its future notes are silenced with it.
    if (this.bus) {
      const old = this.bus;
      old.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
      setTimeout(() => old.disconnect(), 2500);
    }
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.fileEl?.pause();
    this.fileEl = null;

    this.bus = ctx.createGain();
    const track = this.track;
    if (track.kind === "file") {
      // Finished recordings skip the carols' reverb, and are mastered much
      // louder than the built-in scores, so they are turned down to match.
      this.bus.gain.value = 0.5;
      this.bus.connect(this.master);
    } else {
      this.bus.connect(this.input);
    }

    if (track.kind === "procedural") {
      this.score = track.score;
      this.loopIndex = 0;
      this.seed = 7;
      this.events = this.compose(track.score, 0);
      this.eventIndex = 0;
      this.loopStart = ctx.currentTime + 0.15;
      this.timer = setInterval(() => this.schedule(), 40);
      this.schedule();
    } else if (track.kind === "file") {
      const el = new Audio(track.src);
      el.loop = true;
      el.crossOrigin = "anonymous";
      el.setAttribute("playsinline", "");
      ctx.createMediaElementSource(el).connect(this.bus);
      this.fileEl = el;
      // If the host refuses cross-origin access, Web Audio would only get
      // silence: fall back to playing the file directly.
      el.addEventListener(
        "error",
        () => {
          if (this.fileEl !== el) return;
          const direct = new Audio(track.src);
          direct.loop = true;
          direct.setAttribute("playsinline", "");
          this.fileEl = direct;
          if (this.playing) void direct.play().catch(() => {});
        },
        { once: true },
      );
    }
  }

  private schedule() {
    const ctx = this.ctx;
    const score = this.score;
    if (!ctx || !score || !this.bus) return;
    const secPerBeat = 60 / score.bpm;
    const loopBeats = score.bars.length * score.beatsPerBar;
    const horizon = ctx.currentTime + 0.25;
    for (;;) {
      if (this.eventIndex >= this.events.length) {
        this.loopStart += loopBeats * secPerBeat;
        this.loopIndex++;
        this.events = this.compose(score, this.loopIndex);
        this.eventIndex = 0;
      }
      const ev = this.events[this.eventIndex];
      const time = this.loopStart + ev.beat * secPerBeat;
      if (time > horizon) break;
      if (time > ctx.currentTime - 0.05) ev.play(time, secPerBeat);
      this.eventIndex++;
    }
  }

  private rand() {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647;
  }

  /** Turns a score into timed events, varying each repeat a little. */
  private compose(score: Score, loop: number): ScheduledEvent[] {
    const events: ScheduledEvent[] = [];
    const bpb = score.beatsPerBar;
    // Repeats lift the melody an octave and add a gentle counterline.
    const lift = loop % 2 === 1 ? 12 : 0;
    const firstTime = loop === 0;

    score.bars.forEach((bar, bi) => {
      const start = bi * bpb;
      events.push({ beat: start, play: (t, spb) => this.pad(t, bar.chord, bpb * spb * 1.05, firstTime && bi < 2 ? 0.6 : 1) });
      if (score.accompaniment === "stride") {
        // Root on the first beat, fifth halfway through.
        const half = Math.floor(bpb / 2);
        events.push({ beat: start, play: (t, spb) => this.bass(t, bar.bass, half * spb) });
        events.push({ beat: start + half, play: (t, spb) => this.bass(t, bar.bass + 7, (bpb - half) * spb) });
      } else {
        events.push({ beat: start, play: (t, spb) => this.bass(t, bar.bass, bpb * spb) });
      }

      if (score.accompaniment === "stride") {
        // Bright chord stabs on the off beats.
        const upper = bar.chord.slice(1).map((n) => n + 12);
        for (let b = 1; b < bpb; b += 2) {
          events.push({
            beat: start + b,
            play: (t) => upper.forEach((n, k) => this.bell(t + k * 0.008, n, 0.13, 0.7, -0.3 + k * 0.3)),
          });
        }
      } else if (score.accompaniment === "waltz") {
        const upper = bar.chord.slice(1).map((n) => n + 12);
        for (let b = 1; b < bpb; b++) {
          events.push({
            beat: start + b,
            play: (t) => upper.forEach((n, k) => this.bell(t + k * 0.012, n, 0.16, 1.2, -0.3 + k * 0.3)),
          });
        }
      } else {
        const tones = bar.chord.map((n) => n + 12);
        const pattern = [0, 1, 2, 3, 2, 1, 2, 3];
        pattern.forEach((p, k) => {
          events.push({ beat: start + k * (bpb / pattern.length), play: (t) => this.bell(t, tones[p], 0.12, 1.6, (k % 2 ? 0.35 : -0.35)) });
        });
      }

      if (score.jingle) {
        const step = score.jingle === "halves" ? 0.5 : 1;
        for (let b = 0; b < bpb; b += step) {
          const accent = b % 1 === 0 && b % 2 === 1 ? 1 : b % 1 === 0 ? 0.7 : 0.45;
          // Sleigh bells come in on the first repeat of the intro, then stay.
          if (firstTime && bi < 2) continue;
          events.push({ beat: start + b, play: (t) => this.jingle(t, accent) });
        }
      }

      const flute = score.lead === "flute";
      let beat = start;
      for (const [note, dur] of bar.melody) {
        if (note !== null) {
          // The flute stays in its sweet range; the music box lifts on repeats.
          const n = flute ? note + 12 : note + lift;
          const vel = lift ? 0.3 : 0.42;
          if (flute) {
            events.push({ beat, play: (t, spb) => this.flute(t, n, dur * spb, lift ? 0.8 : 1) });
            if (lift) events.push({ beat, play: (t, spb) => this.bell(t, note + 24, 0.08, Math.max(1.2, dur * spb), 0.2) });
          } else {
            events.push({ beat, play: (t, spb) => this.bell(t, n, vel, Math.max(1.4, dur * spb * 1.6), 0.05) });
          }
          // On repeats, a soft lower third doubles the tune.
          if (lift && !flute && this.rand() > 0.35) {
            events.push({ beat, play: (t, spb) => this.bell(t, note - 3, 0.13, Math.max(1.2, dur * spb * 1.2), -0.15) });
          }
        }
        beat += dur;
      }

      // Occasional high twinkles, like distant sleigh bells.
      if (this.rand() > 0.45) {
        const n = bar.chord[1 + Math.floor(this.rand() * 3)] + 36;
        const off = this.rand() * bpb;
        events.push({ beat: start + off, play: (t) => this.bell(t, n, 0.05, 0.8, this.rand() * 1.6 - 0.8) });
      }
    });
    return events.sort((a, b) => a.beat - b.beat);
  }

  /* ---------------------------------------------------------------------- */
  /*  Instruments                                                           */
  /* ---------------------------------------------------------------------- */

  private bell(time: number, midi: number, velocity: number, length: number, pan = 0) {
    const ctx = this.ctx!;
    const f = midiToHz(midi);
    const out = ctx.createGain();
    out.gain.value = velocity * 0.32;
    const panner = ctx.createStereoPanner();
    panner.pan.value = pan;
    out.connect(panner).connect(this.bus!);
    const partials: [number, number, number][] = [
      [1, 1, 1],
      [2, 0.36, 0.55],
      [3, 0.14, 0.35],
      [4.16, 0.09, 0.2],
      [5.43, 0.05, 0.12],
    ];
    for (const [ratio, amp, decay] of partials) {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = f * ratio;
      osc.detune.value = (Math.random() - 0.5) * 6;
      const g = ctx.createGain();
      const end = time + length * decay + 0.05;
      g.gain.setValueAtTime(0, time);
      g.gain.linearRampToValueAtTime(amp, time + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, end);
      osc.connect(g).connect(out);
      osc.start(time);
      osc.stop(end + 0.05);
    }
    setTimeout(() => panner.disconnect(), (time - ctx.currentTime + length + 0.5) * 1000);
  }

  private noise: AudioBuffer | null = null;

  /** Shared white noise for bells and breath, made on first use. */
  private whiteNoise() {
    if (!this.noise) {
      const ctx = this.ctx!;
      const len = Math.floor(ctx.sampleRate * 0.4);
      this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    return this.noise;
  }

  /** One shake of sleigh bells: bright filtered noise plus a couple of tiny chimes. */
  private jingle(time: number, accent: number) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.whiteNoise();
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 6500;
    const peak = ctx.createBiquadFilter();
    peak.type = "peaking";
    peak.frequency.value = 9500;
    peak.gain.value = 8;
    const g = ctx.createGain();
    const level = 0.11 * accent;
    // A shake is a quick flurry of tiny hits, not a single click.
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(level, time + 0.006);
    g.gain.exponentialRampToValueAtTime(level * 0.35, time + 0.05);
    g.gain.linearRampToValueAtTime(level * 0.6, time + 0.07);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.26);
    const pan = ctx.createStereoPanner();
    pan.pan.value = 0.35;
    src.connect(hp).connect(peak).connect(g).connect(pan).connect(this.bus!);
    src.start(time, Math.random() * 0.1);
    src.stop(time + 0.3);
    for (const f of [5200, 6900]) {
      const o = ctx.createOscillator();
      o.frequency.value = f * (1 + (Math.random() - 0.5) * 0.02);
      const og = ctx.createGain();
      og.gain.setValueAtTime(0, time);
      og.gain.linearRampToValueAtTime(0.012 * accent, time + 0.003);
      og.gain.exponentialRampToValueAtTime(0.0001, time + 0.18);
      o.connect(og).connect(pan);
      o.start(time);
      o.stop(time + 0.2);
    }
  }

  /** A soft flute: sine and a touch of triangle, a breathy onset and gentle vibrato. */
  private flute(time: number, midi: number, length: number, level = 1) {
    const ctx = this.ctx!;
    const f = midiToHz(midi);
    const end = time + Math.max(0.25, length * 0.96);
    const g = ctx.createGain();
    const peak = 0.11 * level;
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(peak, time + 0.09);
    g.gain.setValueAtTime(peak, Math.max(time + 0.1, end - 0.15));
    g.gain.linearRampToValueAtTime(0, end + 0.2);
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 2600;
    g.connect(lp).connect(this.bus!);

    // Vibrato eases in after the note starts, as a player would.
    const vib = ctx.createOscillator();
    vib.frequency.value = 5.2;
    const depth = ctx.createGain();
    depth.gain.setValueAtTime(0, time);
    depth.gain.linearRampToValueAtTime(f * 0.006, time + Math.min(0.6, length * 0.5));
    vib.connect(depth);

    const a = ctx.createOscillator();
    a.type = "sine";
    a.frequency.value = f;
    const b = ctx.createOscillator();
    b.type = "triangle";
    b.frequency.value = f * 2;
    const bg = ctx.createGain();
    bg.gain.value = 0.12;
    depth.connect(a.frequency);
    depth.connect(b.frequency);
    a.connect(g);
    b.connect(bg).connect(g);

    // Breath at the start of the note.
    {
      const n = ctx.createBufferSource();
      n.buffer = this.whiteNoise();
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = f * 2;
      bp.Q.value = 1.2;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0, time);
      ng.gain.linearRampToValueAtTime(0.05 * level, time + 0.03);
      ng.gain.exponentialRampToValueAtTime(0.0001, time + 0.25);
      n.connect(bp).connect(ng).connect(g);
      n.start(time);
      n.stop(time + 0.3);
    }
    for (const o of [a, b, vib]) {
      o.start(time);
      o.stop(end + 0.3);
    }
  }

  private pad(time: number, notes: number[], length: number, level = 1) {
    const ctx = this.ctx!;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(500, time);
    filter.frequency.linearRampToValueAtTime(1100, time + length * 0.5);
    filter.frequency.linearRampToValueAtTime(650, time + length + 1.5);
    filter.Q.value = 0.4;
    const g = ctx.createGain();
    const peak = 0.05 * level;
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(peak, time + Math.min(1.4, length * 0.45));
    g.gain.setValueAtTime(peak, time + length);
    g.gain.linearRampToValueAtTime(0, time + length + 1.8);
    filter.connect(g).connect(this.bus!);
    for (const n of notes) {
      for (const detune of [-7, 7]) {
        const osc = ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.value = midiToHz(n);
        osc.detune.value = detune;
        osc.connect(filter);
        osc.start(time);
        osc.stop(time + length + 2);
      }
    }
  }

  private bass(time: number, midi: number, length: number) {
    const ctx = this.ctx!;
    const f = midiToHz(midi);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(0.2, time + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, time + length * 1.1);
    g.connect(this.bus!);
    const a = ctx.createOscillator();
    a.type = "sine";
    a.frequency.value = f;
    const b = ctx.createOscillator();
    b.type = "triangle";
    b.frequency.value = f * 2;
    const bg = ctx.createGain();
    bg.gain.value = 0.18;
    a.connect(g);
    b.connect(bg).connect(g);
    a.start(time);
    b.start(time);
    a.stop(time + length * 1.15);
    b.stop(time + length * 1.15);
  }

  /** Stereo hall impulse response: decaying, slightly darkened noise. */
  private impulse(seconds: number) {
    const ctx = this.ctx!;
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * seconds);
    const buffer = ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let last = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const white = Math.random() * 2 - 1;
        last = last * 0.55 + white * 0.45;
        data[i] = last * Math.pow(1 - t, 2.6) * (i < rate * 0.01 ? i / (rate * 0.01) : 1);
      }
    }
    return buffer;
  }
}

let silentUrl: string | null = null;

/** A tiny silent WAV (0.5 s, 8 kHz, 8-bit mono) as a data URI. */
function silentWavUrl() {
  if (silentUrl) return silentUrl;
  const samples = 4000;
  const buf = new ArrayBuffer(44 + samples);
  const v = new DataView(buf);
  const str = (o: number, t: string) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, "RIFF");
  v.setUint32(4, 36 + samples, true);
  str(8, "WAVE");
  str(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // mono
  v.setUint32(24, 8000, true);
  v.setUint32(28, 8000, true);
  v.setUint16(32, 1, true);
  v.setUint16(34, 8, true);
  str(36, "data");
  v.setUint32(40, samples, true);
  for (let i = 0; i < samples; i++) v.setUint8(44 + i, 128); // 8-bit silence
  let binary = "";
  new Uint8Array(buf).forEach((b) => (binary += String.fromCharCode(b)));
  silentUrl = `data:audio/wav;base64,${btoa(binary)}`;
  return silentUrl;
}
