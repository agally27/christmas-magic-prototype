import * as THREE from "three";

/**
 * Three's PCF shadows rotate a 5-tap disk by per-pixel noise. Without TAA that
 * noise shows up as a stippled grain on the snow — worst on phones and under
 * the alpha-tested fir branches. Swap it for a fixed 3x3 grid of hardware-PCF
 * taps: smooth, stable penumbras at a similar cost.
 */
const NOISY = /float phi = interleavedGradientNoise\( gl_FragCoord\.xy \) \* PI2;\s*shadow = \([\s\S]*?\) \* 0\.2;/;

const SMOOTH = `shadow = 0.0;
				for ( int sx = -1; sx <= 1; sx ++ ) {
					for ( int sy = -1; sy <= 1; sy ++ ) {
						shadow += texture( shadowMap, vec3( shadowCoord.xy + vec2( float( sx ), float( sy ) ) * radius * 0.75, shadowCoord.z ) );
					}
				}
				shadow *= ( 1.0 / 9.0 );`;

let patched = false;
export function installSmoothShadows() {
  if (patched) return;
  patched = true;
  const chunk = THREE.ShaderChunk.shadowmap_pars_fragment;
  if (NOISY.test(chunk)) THREE.ShaderChunk.shadowmap_pars_fragment = chunk.replace(NOISY, SMOOTH);
}

installSmoothShadows();
