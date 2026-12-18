import * as THREE from "three";

/**
 * Uniforms shared by every animated material. One object, updated once per
 * frame by <WorldClock/>, drives all flicker, sway and twinkle in the scene.
 */
export const worldUniforms = {
  uTime: { value: 0 },
  /** 0..1, ramps up during the opening so the village "lights up". */
  uLights: { value: 0.35 },
  /** Extra sparkle/brightness on the tree during the finale. */
  uTreeGlow: { value: 0 },
  /** Seconds into the sequence (timeline time), for choreographed effects. */
  uSeq: { value: 0 },
};

const FOG_FRAG = /* glsl */ `
  #include <fog_fragment>
`;

/** Snow surface with view-dependent glitter. */
export function createSnowMaterial(opts: { sparkle?: number; color?: string } = {}) {
  const mat = new THREE.MeshStandardMaterial({
    color: opts.color ?? "#ffffff",
    vertexColors: true,
    roughness: 0.82,
    metalness: 0,
  });
  const sparkle = opts.sparkle ?? 1;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSparkle = { value: sparkle };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vSparklePos;")
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        vec4 sparkleWp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          sparkleWp = instanceMatrix * sparkleWp;
        #endif
        vSparklePos = (modelMatrix * sparkleWp).xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vSparklePos;\nuniform float uSparkle;",
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        {
          vec3 sp = vSparklePos * 7.0;
          vec3 cell = floor(sp);
          float h = fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
          vec3 f = fract(sp) - 0.5;
          float pt = smoothstep(0.16, 0.0, length(f));
          vec3 V = normalize(cameraPosition - vSparklePos);
          float glint = fract(h * 91.7 + dot(V, vec3(3.1, 1.7, 2.3)));
          float dist = length(cameraPosition - vSparklePos);
          float s = step(0.965, h) * smoothstep(0.86, 1.0, glint) * pt * smoothstep(34.0, 6.0, dist);
          totalEmissiveRadiance += vec3(1.6, 1.7, 2.0) * s * uSparkle;
        }`,
      );
  };
  mat.customProgramCacheKey = () => `snow-${sparkle}`;
  return mat;
}

/** Adds gentle wind sway to foliage; the canopy moves, the base stays put. */
export function applyWindSway(mat: THREE.Material, amount: number, refHeight: number) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = worldUniforms.uTime;
    shader.uniforms.uSwayAmount = { value: amount };
    shader.uniforms.uSwayHeight = { value: refHeight };
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform float uTime;\nuniform float uSwayAmount;\nuniform float uSwayHeight;",
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        {
          #ifdef USE_INSTANCING
            vec3 anchor = instanceMatrix[3].xyz;
          #else
            vec3 anchor = modelMatrix[3].xyz;
          #endif
          float k = pow(clamp(position.y / uSwayHeight, 0.0, 1.5), 2.0);
          float t = uTime * 0.7 + anchor.x * 0.071 + anchor.z * 0.053;
          float gust = 0.6 + 0.4 * sin(uTime * 0.23 + anchor.x * 0.01);
          transformed.x += (sin(t) * 0.7 + sin(t * 2.7) * 0.2) * k * uSwayAmount * gust;
          transformed.z += cos(t * 0.83) * 0.45 * k * uSwayAmount * gust;
        }`,
      );
  };
  mat.customProgramCacheKey = () => `sway-${amount}-${refHeight}`;
  return mat;
}

/**
 * Warm cottage windows: a glowing interior with curtains drawn to the sides
 * and a gentle, per-window flicker as if lit by lamps and fires.
 * Vertex colour = curtain colour, aPhase = flicker seed (negative = unlit).
 */
export function createWindowMaterial() {
  return new THREE.ShaderMaterial({
    fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uIntensity: { value: 2.4 }, uCurtains: { value: 1 } }]),
    vertexShader: /* glsl */ `
      #include <common>
      #include <fog_pars_vertex>
      uniform float uTime;
      uniform float uLights;
      attribute float aPhase;
      varying vec2 vUv;
      varying vec3 vCurtain;
      varying float vLight;
      void main() {
        vUv = uv;
        vCurtain = color;
        float on = step(0.0, aPhase);
        float ph = abs(aPhase);
        float flick = 0.86 + 0.08 * sin(uTime * 2.1 + ph * 13.0) + 0.06 * sin(uTime * 7.3 + ph * 29.0);
        // Windows switch on in sequence as uLights rises during the opening.
        float switchOn = smoothstep(fract(ph * 7.31) * 0.7, fract(ph * 7.31) * 0.7 + 0.15, uLights);
        vLight = mix(0.06, flick, on) * mix(0.15, 1.0, switchOn);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      #include <common>
      #include <fog_pars_fragment>
      uniform float uIntensity;
      uniform float uCurtains;
      varying vec2 vUv;
      varying vec3 vCurtain;
      varying float vLight;
      void main() {
        vec3 warmLow = vec3(1.0, 0.42, 0.12);
        vec3 warmHigh = vec3(1.0, 0.72, 0.38);
        float glow = 1.0 - length((vUv - vec2(0.5, 0.35)) * vec2(1.1, 0.9));
        vec3 interior = mix(warmLow, warmHigh, clamp(glow, 0.0, 1.0)) * (0.55 + 0.6 * glow);
        // Curtains gathered at both sides, with soft folds.
        float side = min(vUv.x, 1.0 - vUv.x);
        float curtainW = 0.2 + 0.06 * (1.0 - vUv.y);
        float curtain = smoothstep(curtainW, curtainW - 0.04, side);
        float folds = 0.75 + 0.25 * sin(vUv.x * 70.0);
        vec3 col = mix(interior, vCurtain * interior * 1.4 * folds, curtain * 0.85 * uCurtains);
        col *= vLight * uIntensity;
        // Unlit windows read as dark glass with a cool sky reflection.
        col += vec3(0.02, 0.03, 0.06) * (1.0 - vLight);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        ${FOG_FRAG}
      }
    `,
    vertexColors: true,
  });
}

/**
 * Instanced emissive bulbs (tree lights, market strings, lantern flames).
 * Per-instance aColor and aPhase; twinkle controlled by uTwinkle.
 */
export function createBulbMaterial(opts: { intensity?: number; twinkle?: number; treeGlow?: boolean } = {}) {
  return new THREE.ShaderMaterial({
    fog: true,
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        uIntensity: { value: opts.intensity ?? 4 },
        uTwinkle: { value: opts.twinkle ?? 0.6 },
        uTreeGlowMix: { value: opts.treeGlow ? 1 : 0 },
        /** Master switch, 0 (off) to 1 (normal). */
        uPower: { value: 1 },
      },
    ]),
    vertexShader: /* glsl */ `
      #include <common>
      #include <fog_pars_vertex>
      uniform float uTime;
      uniform float uTwinkle;
      uniform float uLights;
      uniform float uPower;
      attribute vec3 aColor;
      attribute float aPhase;
      varying vec3 vColor;
      varying vec3 vNormalV;
      varying float vTw;
      void main() {
        vColor = aColor;
        float slow = sin(uTime * 1.3 + aPhase * 6.2831);
        float fast = sin(uTime * 5.1 + aPhase * 40.0);
        vTw = 1.0 - uTwinkle * (0.5 + 0.5 * slow) * (0.6 + 0.4 * fast);
        float order = fract(aPhase * 3.7);
        vTw *= mix(0.12, 1.0, smoothstep(order * 0.8, order * 0.8 + 0.2, uLights));
        // The master switch: each bulb pops on at its own moment as it rises.
        float own = fract(aPhase * 5.93);
        vTw *= smoothstep(own * 0.85, own * 0.85 + 0.15, uPower);
        vec4 local = instanceMatrix * vec4(position, 1.0);
        vec4 mvPosition = modelViewMatrix * local;
        vNormalV = normalize(normalMatrix * mat3(instanceMatrix) * normal);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      #include <common>
      #include <fog_pars_fragment>
      uniform float uIntensity;
      uniform float uTreeGlow;
      uniform float uTreeGlowMix;
      varying vec3 vColor;
      varying vec3 vNormalV;
      varying float vTw;
      void main() {
        float core = pow(abs(vNormalV.z), 2.0);
        vec3 hot = mix(vColor, vec3(1.0, 0.95, 0.85), core * 0.6);
        float boost = 1.0 + uTreeGlow * uTreeGlowMix * 0.8;
        gl_FragColor = vec4(hot * uIntensity * vTw * boost * (0.6 + 0.4 * core), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        ${FOG_FRAG}
      }
    `,
  });
}

/** Bind the shared time/light uniforms into a ShaderMaterial. */
export function bindWorldUniforms<T extends THREE.ShaderMaterial>(mat: T) {
  mat.uniforms.uTime = worldUniforms.uTime;
  mat.uniforms.uLights = worldUniforms.uLights;
  mat.uniforms.uTreeGlow = worldUniforms.uTreeGlow;
  return mat;
}
