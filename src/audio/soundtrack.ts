import type { GreetingConfig } from "@/config/greeting";

type Audio = { src: string; title: string };

/**
 * What a painted story plays, as arguments for `MusicEngine.setCustomSong`:
 * the sender's own song if they made or uploaded one; otherwise the story's
 * own song (the default) or its instrumental score. A built-in tune or "No
 * music" chosen by the sender returns nothing, so the engine plays that.
 */
export function soundtrack(c: GreetingConfig, song?: Audio, score?: Audio): [string | undefined, string?] {
  if (c.song) return [c.song, c.songTitle];
  if (c.music === "story-song" && song) return [song.src, song.title];
  if (c.music === "story-music" && score) return [score.src, score.title];
  // A story with only one of the two plays that one.
  if (c.music === "story-song" || c.music === "story-music") {
    const any = song ?? score;
    if (any) return [any.src, any.title];
  }
  return [undefined];
}
