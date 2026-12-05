import { EXAMPLE_GREETING, normaliseGreeting, type GreetingConfig } from "./greeting";

/**
 * Resolves a greeting at runtime, without rebuilding the app. Sources, in order:
 *
 *  1. `?greeting=<id>`  → fetches `/greetings/<id>.json` (stand-in for a future API)
 *  2. `?g=<base64url JSON>` → a whole config packed into a shareable link
 *  3. Individual params: `?to=&from=&message=&subtitle=&music=`
 *
 * Later sources override earlier ones, so a stored greeting can be tweaked
 * with a single param. Everything passes through `normaliseGreeting`.
 */
export async function loadGreeting(search: string): Promise<GreetingConfig> {
  const params = new URLSearchParams(search);
  let config: GreetingConfig = EXAMPLE_GREETING;

  const id = params.get("greeting");
  if (id && /^[a-z0-9-]{1,64}$/i.test(id)) {
    try {
      const res = await fetch(`/greetings/${id}.json`, { cache: "no-store" });
      if (res.ok) config = normaliseGreeting(await res.json(), config);
    } catch {
      // Fall through to the example greeting.
    }
  }

  return applyLinkParams(params, config);
}

/**
 * The synchronous part of resolution: the packed `?g=` config and the
 * individual overrides. Shared with the server, which uses it to build
 * personalised link previews.
 */
export function applyLinkParams(params: URLSearchParams, base: GreetingConfig = EXAMPLE_GREETING): GreetingConfig {
  let config = base;
  const packed = params.get("g");
  if (packed) {
    const decoded = decodeConfig(packed);
    if (decoded) config = normaliseGreeting(decoded, config);
  }

  const overrides: Record<string, string> = {};
  const map: Record<string, keyof GreetingConfig> = {
    to: "recipientName",
    from: "senderName",
    message: "message",
    subtitle: "subtitle",
    music: "music",
    scene: "globe",
  };
  for (const [param, key] of Object.entries(map)) {
    const value = params.get(param);
    if (value !== null) overrides[key] = value;
  }
  if (Object.keys(overrides).length) config = normaliseGreeting(overrides, config);

  return config;
}

export function encodeConfig(config: GreetingConfig): string {
  const bytes = new TextEncoder().encode(JSON.stringify(config));
  let binary = "";
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeConfig(value: string): unknown {
  try {
    const b64 = value.replace(/-/g, "+").replace(/_/g, "/");
    const binary = atob(b64);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}
