/**
 * The engine's only input contract: a clock that advances through named
 * chapters. The world reads `time` every frame (no React re-renders); UI
 * subscribes to chapter changes, which happen a handful of times.
 *
 * Every world uses the same four chapter names, each with its own timing,
 * so captions, the greeting reveal and the music work identically for all.
 */

/** `interlude` is an optional quiet stretch between the exploration and the finale (no caption). */
export type ChapterId = "prelude" | "opening" | "discovery" | "exploration" | "interlude" | "finale" | "epilogue";

export interface ChapterSpan {
  id: Exclude<ChapterId, "prelude" | "epilogue">;
  start: number;
  end: number;
}

type Listener = () => void;

export class Timeline {
  /** Seconds since the sequence started (0 while in the prelude). */
  time = 0;
  /** Wall-clock seconds since the world mounted; drives ambient animation. */
  elapsed = 0;
  playing = false;
  readonly chapters: ChapterSpan[];
  private chapter: ChapterId = "prelude";
  private listeners = new Set<Listener>();

  constructor(chapters: ChapterSpan[]) {
    this.chapters = chapters;
  }

  /** Seconds at which the sequence ends and the epilogue begins. */
  get end() {
    return this.chapters[this.chapters.length - 1].end;
  }

  span(id: ChapterSpan["id"]) {
    return this.chapters.find((c) => c.id === id)!;
  }

  start() {
    this.time = 0;
    this.playing = true;
    this.setChapter("opening");
  }

  /** Jump to any moment (used for previews and design review). */
  seek(seconds: number) {
    this.time = Math.max(0, seconds);
    this.playing = true;
    this.update();
  }

  /** Jump straight to the greeting. */
  skipToFinale() {
    this.time = Math.max(this.time, this.span("finale").start);
    this.playing = true;
    this.update();
  }

  tick(dt: number) {
    this.elapsed += dt;
    if (!this.playing) return;
    this.time += dt;
    this.update();
  }

  getChapter = (): ChapterId => this.chapter;

  subscribe = (fn: Listener) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };

  private update() {
    const span = this.chapters.find((c) => this.time >= c.start && this.time < c.end);
    this.setChapter(span ? span.id : this.time >= this.end ? "epilogue" : "prelude");
  }

  private setChapter(id: ChapterId) {
    if (id === this.chapter) return;
    this.chapter = id;
    this.listeners.forEach((fn) => fn());
  }
}
