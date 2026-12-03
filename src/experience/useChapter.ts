"use client";

import { useSyncExternalStore } from "react";
import type { ChapterId, Timeline } from "@/engine";

export function useChapter(timeline: Timeline): ChapterId {
  return useSyncExternalStore(timeline.subscribe, timeline.getChapter, () => "prelude");
}
