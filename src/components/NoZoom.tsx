"use client";

import { useEffect } from "react";

/**
 * Keeps the page at its natural size. Safari ignores `user-scalable=no` for
 * pinching, so its gesture events are cancelled here; the CSS
 * `touch-action` in globals.css covers double-tap zoom and other browsers.
 */
export function NoZoom() {
  useEffect(() => {
    const stop = (e: Event) => e.preventDefault();
    const events = ["gesturestart", "gesturechange", "gestureend"];
    events.forEach((name) => document.addEventListener(name, stop, { passive: false }));
    return () => events.forEach((name) => document.removeEventListener(name, stop));
  }, []);
  return null;
}
