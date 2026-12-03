"use client";

import { useEffect, useState } from "react";
import { Studio } from "@/studio/Studio";

/** Params that mean "play a greeting", from links made before the studio existed. */
const GREETING_PARAMS = ["g", "greeting", "to", "from", "message", "subtitle", "music", "at", "edit", "debug", "quality"];

export default function Page() {
  const [mode, setMode] = useState<"checking" | "studio">("checking");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (GREETING_PARAMS.some((p) => params.has(p))) {
      window.location.replace(`/village${window.location.search}`);
      return;
    }
    setMode("studio");
  }, []);

  if (mode === "checking") return <main className="fixed inset-0 bg-night-950" />;
  return <Studio />;
}
