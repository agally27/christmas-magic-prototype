/**
 * The engine's only input contract: a clock that advances through named
 * chapters. The world reads `time` every frame (no React re-renders); UI
 * subscribes to chapter changes, which happen a handful of times.
 */

export type ChapterId = "prelude" | "opening" | "discovery" | "exploration" | "finale" | "epilogue";

export interface ChapterSpan {
  id: Exclude<ChapterId, "prelude" | "epilogue">;
  start: number;
  end: number;
}

export const CHAPTERS: ChapterSpan[] = [
  { id: "opening", start: 0, end: 13 },
  { id: "discovery", start: 13, end: 26 },
  { id: "exploration", start: 26, end: 42 },
  { id: "finale", start: 42, end: 52 },
];

export const SEQUENCE_END = CHAPTERS[CHAPTERS.length - 1].end;

type Listener = () => void;

export class Timeline {
  /** Seconds since the sequence started (0 while in the prelude). */
  time = 0;
  /** Wall-clock seconds since the world mounted; drives ambient animation. */
  elapsed = 0;
  playing = false;
  private chapter: ChapterId = "prelude";
  private listeners = new Set<Listener>();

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
    const finale = CHAPTERS.find((c) => c.id === "finale")!;
    this.time = Math.max(this.time, finale.start);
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
    const span = CHAPTERS.find((c) => this.time >= c.start && this.time < c.end);
    this.setChapter(span ? span.id : this.time >= SEQUENCE_END ? "epilogue" : "prelude");
  }

  private setChapter(id: ChapterId) {
    if (id === this.chapter) return;
    this.chapter = id;
    this.listeners.forEach((fn) => fn());
  }
}
