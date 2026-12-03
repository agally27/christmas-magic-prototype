"use client";

import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { Bloom, EffectComposer, Noise, ToneMapping, Vignette } from "@react-three/postprocessing";
import { BlendFunction, ToneMappingMode } from "postprocessing";
import { Suspense, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { CameraDirector } from "./camera/CameraDirector";
import { KEYFRAMES } from "./camera/shots";
import { PALETTE } from "./palette";
import { ChristmasTree } from "./props/ChristmasTree";
import { FrozenLake } from "./props/FrozenLake";
import { Lamps } from "./props/Lamps";
import { Market } from "./props/Market";
import { PineForest } from "./props/PineForest";
import { Skaters } from "./props/Skaters";
import { Village } from "./props/Village";
import { detectQuality, type QualitySettings } from "./quality";
import { Mist, Mountains } from "./scene/Atmosphere";
import { Lighting } from "./scene/Lighting";
import { Sky } from "./scene/Sky";
import { Snowfall } from "./scene/Snowfall";
import { Terrain } from "./scene/Terrain";
import type { Timeline } from "./timeline";

export interface ChristmasWorldProps {
  timeline: Timeline;
  /** Force a tier; detected from the device when omitted. */
  quality?: QualitySettings;
  /** Called once the world has rendered its first frames. */
  onReady?: () => void;
}

/**
 * The reusable world. It knows nothing about greetings or UI: give it a
 * Timeline and it renders the village and performs the camera sequence.
 */
export function ChristmasWorld({ timeline, quality: forced, onReady }: ChristmasWorldProps) {
  const quality = useMemo(() => forced ?? detectQuality(), [forced]);
  const [dpr, setDpr] = useState(quality.dpr[1]);
  const first = KEYFRAMES[0];

  return (
    <Canvas
      flat
      shadows="percentage"
      dpr={dpr}
      gl={{ antialias: false, powerPreference: "high-performance", stencil: false }}
      camera={{ fov: first.fov, near: 0.1, far: 1500, position: first.pos }}
      style={{ position: "absolute", inset: 0 }}
    >
      <color attach="background" args={[PALETTE.fog]} />
      <fogExp2 attach="fog" args={[PALETTE.fog, 0.0078]} />
      <PerformanceMonitor
        onDecline={() => setDpr((d) => Math.max(quality.dpr[0], d - 0.25))}
        onIncline={() => setDpr((d) => Math.min(quality.dpr[1], d + 0.25))}
      />

      <Suspense fallback={null}>
        <Environment resolution={64} frames={1} environmentIntensity={0.45}>
          <color attach="background" args={["#161a3a"]} />
          <Lightformer form="rect" intensity={1.2} color="#7e8fd6" position={[0, 8, 0]} rotation-x={Math.PI / 2} scale={[20, 20, 1]} />
          <Lightformer form="circle" intensity={6} color="#ffb060" position={[0, 2, 6]} scale={3} />
          <Lightformer form="circle" intensity={3} color="#ff9a48" position={[-6, 1, -4]} scale={2} />
          <Lightformer form="circle" intensity={3} color="#ffd08a" position={[6, 2, -3]} scale={1.5} />
        </Environment>
      </Suspense>

      <Sky />
      <Mountains />
      <Lighting quality={quality} />
      <Terrain segments={quality.terrainSegments} />
      <ChristmasTree />
      <Village />
      <Market />
      <Lamps />
      <FrozenLake quality={quality} />
      <Skaters count={quality.skaters} />
      <PineForest count={quality.pineCount} />
      <Snowfall count={quality.snowCount} />
      <Mist count={quality.mist} />

      <CameraDirector timeline={timeline} />
      <ReadySignal onReady={onReady} />

      <EffectComposer multisampling={quality.multisampling} enableNormalPass={false}>
        <Bloom mipmapBlur intensity={0.85} luminanceThreshold={0.85} luminanceSmoothing={0.3} radius={0.72} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        <Vignette offset={0.28} darkness={0.62} />
        <Noise opacity={0.035} blendFunction={BlendFunction.SOFT_LIGHT} premultiply />
      </EffectComposer>
    </Canvas>
  );
}

function ReadySignal({ onReady }: { onReady?: () => void }) {
  const frames = useRef(0);
  const done = useRef(false);
  useFrame(({ gl }) => {
    if (done.current) return;
    if (process.env.NODE_ENV !== "production") (window as unknown as { __gl: unknown }).__gl = gl;
    frames.current++;
    if (frames.current > 3) {
      done.current = true;
      onReady?.();
    }
  });
  return null;
}

export type { QualitySettings };
