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

function toBase64Url(json: string): string {
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(s: string): string {
  const base64 = s.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base64);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function encodeState(state: FilterState): string {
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
  return toBase64Url(JSON.stringify(payload));
}

export function decodeState(encoded: string): FilterState | null {
  try {
    const raw = JSON.parse(fromBase64Url(encoded)) as Record<string, unknown>;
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
        : "button",
      background: ["light", "dark", "checkerboard"].includes(background)
        ? background
        : "dark",
      customHtml: typeof raw.h === "string" ? raw.h : "",
    };
  } catch {
    return null;
  }
}
