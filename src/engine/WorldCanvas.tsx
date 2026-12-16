"use client";

import * as THREE from "three";

import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { Bloom, EffectComposer, Noise, SMAA, ToneMapping, Vignette } from "@react-three/postprocessing";
import { BlendFunction, ToneMappingMode } from "postprocessing";
import { Suspense, useMemo, useRef, useState, type ReactNode } from "react";
import { CameraDirector } from "./camera/CameraDirector";
import type { ShotList } from "./camera/shots";
import { detectQuality, type QualitySettings } from "./quality";
import "./utils/smoothShadows";
import type { Timeline } from "./timeline";

export interface WorldProps {
  timeline: Timeline;
  /** Force a tier; detected from the device when omitted. */
  quality?: QualitySettings;
  /** Called once the world has rendered its first frames. */
  onReady?: () => void;
  /** World-specific scene choice, e.g. what is inside the snow globe. */
  variant?: string;
  /** Seconds the sequence should last, for worlds that follow their song. */
  length?: number;
}

interface WorldCanvasProps extends WorldProps {
  shots: ShotList;
  background: string;
  fogDensity: number;
  /** Reflection environment; defaults to a cool sky with warm practicals. */
  environment?: ReactNode;
  environmentIntensity?: number;
  bloom?: { intensity: number; threshold: number };
  children: (quality: QualitySettings) => ReactNode;
}

/**
 * Everything every world shares: the renderer, adaptive resolution, the
 * reflection environment, the camera director and the film look.
 */
export function WorldCanvas({
  timeline,
  quality: forced,
  onReady,
  shots,
  background,
  fogDensity,
  environment,
  environmentIntensity = 0.45,
  bloom = { intensity: 0.85, threshold: 0.85 },
  children,
}: WorldCanvasProps) {
  const quality = useMemo(() => forced ?? detectQuality(), [forced]);
  const [dpr, setDpr] = useState(quality.dpr[1]);
  const first = shots.keyframes[0];

  return (
    <Canvas
      flat
      shadows="percentage"
      dpr={dpr}
      gl={{ antialias: false, powerPreference: "high-performance", stencil: false }}
      camera={{ fov: first.fov, near: 0.05, far: 1500, position: first.pos }}
      style={{ position: "absolute", inset: 0 }}
    >
      <color attach="background" args={[background]} />
      <fogExp2 attach="fog" args={[background, fogDensity]} />
      {/* Only ever step the resolution down: every change resizes the canvas
          and its effect buffers, which shows as a flicker, so it must not
          bounce up and down while the sequence plays. */}
      <PerformanceMonitor onDecline={() => setDpr((d) => Math.max(quality.dpr[0], d - 0.25))} />

      <Suspense fallback={null}>
        <Environment resolution={64} frames={1} environmentIntensity={environmentIntensity}>
          {environment ?? (
            <>
              <color attach="background" args={["#161a3a"]} />
              <Lightformer form="rect" intensity={1.2} color="#7e8fd6" position={[0, 8, 0]} rotation-x={Math.PI / 2} scale={[20, 20, 1]} />
              <Lightformer form="circle" intensity={6} color="#ffb060" position={[0, 2, 6]} scale={3} />
              <Lightformer form="circle" intensity={3} color="#ff9a48" position={[-6, 1, -4]} scale={2} />
              <Lightformer form="circle" intensity={3} color="#ffd08a" position={[6, 2, -3]} scale={1.5} />
            </>
          )}
        </Environment>
      </Suspense>

      {children(quality)}

      <CameraDirector timeline={timeline} shots={shots} />
      <ReadySignal onReady={onReady} />

      <EffectComposer multisampling={quality.multisampling} enableNormalPass={false}>
        <Bloom mipmapBlur intensity={bloom.intensity} luminanceThreshold={bloom.threshold} luminanceSmoothing={0.3} radius={0.72} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        <Vignette offset={0.28} darkness={0.62} />
        <Noise opacity={0.035} blendFunction={BlendFunction.SOFT_LIGHT} premultiply />
        {/* Phones skip MSAA for speed; SMAA smooths edges for a fraction of the cost. */}
        {quality.multisampling === 0 ? <SMAA /> : <></>}
      </EffectComposer>
    </Canvas>
  );
}

function ReadySignal({ onReady }: { onReady?: () => void }) {
  const frames = useRef(0);
  const done = useRef(false);
  useFrame(({ gl, scene, camera }) => {
    if (done.current) return;
    if (process.env.NODE_ENV !== "production") (window as unknown as { __gl: unknown }).__gl = gl;
    frames.current++;
    if (frames.current === 2) {
      // Compile the shaders of things that only appear later (hidden until
      // their moment), so they don't stall a frame mid-sequence.
      const hidden: THREE.Object3D[] = [];
      scene.traverse((o) => {
        if (!o.visible) {
          hidden.push(o);
          o.visible = true;
        }
      });
      try {
        gl.compile(scene, camera);
      } finally {
        hidden.forEach((o) => (o.visible = false));
      }
    }
    if (frames.current > 3) {
      done.current = true;
      onReady?.();
    }
  });
  return null;
}
