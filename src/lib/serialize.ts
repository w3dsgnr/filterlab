import type { FilterPrimitive, FilterState, PrimitiveKind } from "./types";
import { createPrimitive, uid } from "./types";

const KNOWN_KINDS: PrimitiveKind[] = [
  "turbulence",
  "displacementMap",
  "colorMatrix",
  "gaussianBlur",
  "offset",
  "composite",
  "morphology",
  "flood",
  "dropShadow",
  "merge",
  "blend",
  "componentTransfer",
];

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlToBytes(s: string): Uint8Array {
  const base64 = s.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base64);
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

async function pipeBytes(
  bytes: Uint8Array,
  transform: CompressionStream | DecompressionStream,
): Promise<Uint8Array> {
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(transform);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export async function encodeState(state: FilterState): Promise<string> {
  const payload = {
    v: 1,
    t: state.target,
    b: state.background,
    h: state.target === "custom" ? state.customHtml : undefined,
    p: state.primitives.map((pr) => ({
      id: pr.id,
      x: pr.bypass ? 1 : 0,
      ...(pr.anim ? { a: pr.anim } : {}),
      ...pr.params,
    })),
  };
  const json = new TextEncoder().encode(JSON.stringify(payload));
  const deflated = await pipeBytes(json, new CompressionStream("deflate-raw"));
  return bytesToBase64Url(deflated);
}

export async function decodeState(encoded: string): Promise<FilterState | null> {
  try {
    const bytes = base64UrlToBytes(encoded);
    let json: string;
    try {
      const inflated = await pipeBytes(bytes, new DecompressionStream("deflate-raw"));
      json = new TextDecoder().decode(inflated);
    } catch {
      // legacy links: plain (uncompressed) base64url JSON
      json = new TextDecoder().decode(bytes);
    }
    const raw = JSON.parse(json) as Record<string, unknown>;
    if (!raw || !Array.isArray(raw.p)) return null;

    const primitives: FilterPrimitive[] = [];
    for (const item of raw.p as Record<string, unknown>[]) {
      const kind = item.kind as PrimitiveKind;
      if (!KNOWN_KINDS.includes(kind)) continue;
      const defaults = createPrimitive(kind);
      const { id, x, a, ...params } = item;
      primitives.push({
        id: typeof id === "string" ? id : uid(),
        bypass: x === 1,
        // merge over defaults so missing/older fields stay valid
        params: { ...defaults.params, ...params, kind } as FilterPrimitive["params"],
        ...(a && typeof a === "object"
          ? { anim: a as FilterPrimitive["anim"] }
          : {}),
      });
    }

    const target = raw.t as FilterState["target"];
    const background = raw.b as FilterState["background"];
    return {
      primitives,
      target: ["button", "card", "heading", "image", "custom"].includes(target)
        ? target
        : "heading",
      background: ["light", "dark", "checkerboard"].includes(background)
        ? background
        : "dark",
      customHtml: typeof raw.h === "string" ? raw.h : "",
    };
  } catch {
    return null;
  }
}
