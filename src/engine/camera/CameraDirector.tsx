"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Timeline } from "../timeline";
import { worldUniforms } from "../materials/shared";
import { sampleShot, type ShotList } from "./shots";

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Drives the camera and the world clock from the timeline.
 * Layers, from bottom to top:
 *   shot spline → epilogue orbit → pointer parallax → handheld breathing.
 */
export function CameraDirector({ timeline, shots }: { timeline: Timeline; shots: ShotList }) {
  const { keyframes: KEYFRAMES, orbit: ORBIT } = shots;
  const scale = shots.scale ?? 1;
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);

  const state = useMemo(
    () => ({
      pos: new THREE.Vector3(),
      target: new THREE.Vector3(),
      pointer: new THREE.Vector2(),
      smoothPointer: new THREE.Vector2(),
      drag: 0,
      smoothDrag: 0,
      right: new THREE.Vector3(),
      up: new THREE.Vector3(),
      orbitBlend: 0,
    }),
    [],
  );
  const dragging = useRef<{ x: number; start: number } | null>(null);

  useEffect(() => {
    const move = (e: PointerEvent) => {
      state.pointer.set((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1));
      if (dragging.current) {
        const dx = (e.clientX - dragging.current.x) / window.innerWidth;
        state.drag = THREE.MathUtils.clamp(dragging.current.start - dx * 1.6, -ORBIT.dragLimit, ORBIT.dragLimit);
      }
    };
    const down = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("button, input, select, textarea, a, [data-ui]")) return;
      dragging.current = { x: e.clientX, start: state.drag };
    };
    const up = () => (dragging.current = null);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down, { passive: true });
    window.addEventListener("pointerup", up, { passive: true });
    window.addEventListener("pointercancel", up, { passive: true });
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [state, ORBIT]);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20);
    timeline.tick(dt);
    const t = timeline.time;
    const e = timeline.elapsed;
    worldUniforms.uTime.value = e;
    worldUniforms.uSeq.value = timeline.playing ? t : 0;

    // The village lights come on during the opening.
    const SEQUENCE_END = timeline.end;
    const opening = timeline.span("opening");
    worldUniforms.uLights.value = timeline.playing ? 0.3 + 0.7 * smoothstep(opening.start + 3, opening.end + 2, t) : 0.3;
    const finale = timeline.span("finale");
    worldUniforms.uTreeGlow.value =
      smoothstep(finale.start + 2, finale.start + 7, t) * (0.85 + 0.15 * Math.sin(e * 1.4));

    let fov: number;
    if (!timeline.playing) {
      // Prelude: hover gently at the first frame while the invitation shows.
      const k = KEYFRAMES[0];
      state.pos.set(k.pos[0] + Math.sin(e * 0.13) * 1.5 * scale, k.pos[1] + Math.sin(e * 0.21) * 0.6 * scale, k.pos[2]);
      state.target.set(...k.target);
      fov = k.fov;
    } else if (t < SEQUENCE_END) {
      fov = sampleShot(shots, t, state.pos, state.target);
    } else {
      const te = t - SEQUENCE_END;
      const ease = smoothstep(0, 8, te);
      state.smoothDrag += (state.drag - state.smoothDrag) * Math.min(1, dt * 3);
      const angle = ORBIT.startAngle + Math.sin(te * ORBIT.speed) * ORBIT.swing * ease + state.smoothDrag;
      state.pos.set(
        ORBIT.target.x + Math.sin(angle) * ORBIT.radius,
        ORBIT.height + Math.sin(te * 0.07) * 0.5 * scale * ease,
        ORBIT.target.z + Math.cos(angle) * ORBIT.radius,
      );
      state.target.copy(ORBIT.target);
      fov = KEYFRAMES[KEYFRAMES.length - 1].fov;
    }

    // Pointer parallax: the world shifts subtly as you look around.
    state.smoothPointer.lerp(state.pointer, Math.min(1, dt * 1.8));
    camera.position.copy(state.pos);
    camera.lookAt(state.target);
    state.right.setFromMatrixColumn(camera.matrixWorld, 0);
    state.up.setFromMatrixColumn(camera.matrixWorld, 1);
    const dist = state.pos.distanceTo(state.target);

    // Finale composition: leave room for the greeting. Landscape pushes the
    // tree right of centre (text on the left); portrait lifts it (text below).
    const aspect = size.width / size.height;
    const compose = timeline.playing ? smoothstep(finale.start + 2, SEQUENCE_END, t) : 0;
    if (compose > 0) {
      if (aspect > 1.05) {
        state.target.addScaledVector(state.right, -dist * 0.2 * compose * Math.min(1, (aspect - 1.05) * 2));
      } else {
        // Narrow screens: step back and lift the tree into the upper frame.
        const narrow = THREE.MathUtils.clamp((1.05 - aspect) / 0.5, 0, 1);
        // Step back level with the camera (not along the line of sight, which
        // would drive it into the ground when looking up at something tall).
        const back = 1 + 0.55 * compose * narrow;
        camera.position.x = state.target.x + (camera.position.x - state.target.x) * back;
        camera.position.z = state.target.z + (camera.position.z - state.target.z) * back;
        camera.position.y += 1.5 * scale * compose * narrow;
        state.target.y -= dist * (shots.portraitDrop ?? 0.1) * compose;
      }
      camera.lookAt(state.target);
    }
    const amount = THREE.MathUtils.clamp(dist * 0.03, 0.3 * scale, 1.4 * scale);
    camera.position
      .addScaledVector(state.right, state.smoothPointer.x * amount)
      .addScaledVector(state.up, state.smoothPointer.y * amount * 0.45);

    // Never below the ground.
    if (shots.floor) {
      const min = shots.floor(camera.position.x, camera.position.z) + 1.1 * scale;
      if (camera.position.y < min) camera.position.y = min;
    }

    // Handheld breathing, very slight.
    const breathe = new THREE.Vector3(
      Math.sin(e * 0.53) * 0.04 + Math.sin(e * 1.31) * 0.015,
      Math.sin(e * 0.71) * 0.03,
      0,
    ).multiplyScalar(dist * 0.08);
    camera.lookAt(state.target.x + breathe.x, state.target.y + breathe.y, state.target.z);

    // Portrait screens get a wider lens so the scene still breathes.
    const portrait = THREE.MathUtils.clamp((1.2 - aspect) / 0.7, 0, 1);
    const targetFov = fov * (1 + portrait * 0.45);
    if (Math.abs(camera.fov - targetFov) > 0.01) {
      camera.fov = targetFov;
      camera.updateProjectionMatrix();
    }
  });

  return null;
}
