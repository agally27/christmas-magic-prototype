/**
 * Quality tiers. Detected once from the device; the PerformanceMonitor can
 * additionally lower the pixel ratio at runtime.
 */
export interface QualitySettings {
  tier: "high" | "low";
  dpr: [number, number];
  shadows: boolean;
  shadowMapSize: number;
  snowCount: number;
  pineCount: number;
  terrainSegments: number;
  reflectorResolution: number;
  reflectorBlur: [number, number];
  skaters: number;
  multisampling: number;
  mist: number;
}

export const HIGH: QualitySettings = {
  tier: "high",
  dpr: [1, 1.75],
  shadows: true,
  shadowMapSize: 2048,
  snowCount: 9000,
  pineCount: 720,
  terrainSegments: 220,
  reflectorResolution: 1024,
  reflectorBlur: [380, 120],
  skaters: 9,
  multisampling: 4,
  mist: 26,
};

export const LOW: QualitySettings = {
  tier: "low",
  // Phones render at up to 2x for sharper edges; the PerformanceMonitor steps
  // this down at runtime if the frame rate drops. Revert to 1.5 if too slow.
  dpr: [1, 2],
  shadows: true,
  shadowMapSize: 1024,
  snowCount: 3800,
  pineCount: 380,
  terrainSegments: 130,
  reflectorResolution: 384,
  reflectorBlur: [200, 80],
  skaters: 7,
  multisampling: 0,
  mist: 14,
};

export function detectQuality(): QualitySettings {
  if (typeof window === "undefined") return HIGH;
  const params = new URLSearchParams(window.location.search);
  if (params.get("quality") === "low") return LOW;
  if (params.get("quality") === "high") return HIGH;
  const coarse = window.matchMedia?.("(pointer: coarse)").matches;
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const cores = navigator.hardwareConcurrency ?? 4;
  return coarse || small || cores <= 4 ? LOW : HIGH;
}
