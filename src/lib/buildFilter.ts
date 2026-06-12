import type { FilterPrimitive, InputSource, ParamAnim, TransferFunc } from "./types";
import { AUTO_INPUT } from "./types";

export const DEFAULT_FILTER_ID = "fl-filter";

export interface BuildOptions {
  filterId?: string;
  /**
   * "smil" — embed declarative <animate> (used in export),
   * "raf"  — tag animated turbulence with data attributes so the preview
   *          can drive them via requestAnimationFrame (stable in Safari),
   * "none" — static markup (gallery thumbnails).
   */
  animateMode?: "smil" | "raf" | "none";
}

const fmt = (n: number): string => {
  const r = Math.round(n * 10000) / 10000;
  return Object.is(r, -0) ? "0" : String(r);
};

interface ActiveStep {
  primitive: FilterPrimitive;
  result: string;
}

/** cubic-bezier control points per easing, for SMIL keySplines ("" = linear) */
const EASE_SPLINES: Record<string, string> = {
  linear: "",
  sine: "0.45 0 0.55 1",
  "ease-in": "0.42 0 1 1",
  "ease-out": "0 0 0.58 1",
  "ease-in-out": "0.42 0 0.58 1",
};

/** Declarative <animate> child for SMIL export. */
function smilAnimate(attr: string, a: ParamAnim): string {
  const dur = `${fmt(a.dur)}s`;
  const f = fmt(a.from);
  const t = fmt(a.to);
  const spline = EASE_SPLINES[a.easing] ?? "";
  const values = a.pingpong ? `${f};${t};${f}` : `${f};${t}`;
  const keyTimes = a.pingpong ? "0;0.5;1" : "0;1";
  const spline2 = a.pingpong ? `${spline};${spline}` : spline;
  const easeAttrs = spline
    ? ` calcMode="spline" keyTimes="${keyTimes}" keySplines="${spline2}"`
    : "";
  return `  <animate attributeName="${attr}" dur="${dur}" repeatCount="indefinite"${easeAttrs} values="${values}"/>`;
}

/**
 * Builds one filter primitive element, attaching parameter animations:
 *  - "smil" → declarative <animate> children
 *  - "raf"  → a data-fl-anims JSON payload the preview drives via rAF
 *  - "none" → static (animations ignored)
 */
function elementWithAnim(
  tag: string,
  attrs: string,
  result: string,
  primitive: FilterPrimitive,
  fieldAttr: Record<string, string>,
  mode: "smil" | "raf" | "none",
): string {
  const anims = primitive.anim ?? {};
  const active = Object.entries(fieldAttr)
    .filter(([field]) => anims[field])
    .map(([field, attr]) => ({ attr, a: anims[field] }));

  const base = `${attrs} result="${result}"`;
  if (active.length === 0 || mode === "none") return `<${tag} ${base}/>`;

  if (mode === "raf") {
    const json = JSON.stringify(
      active.map(({ attr, a }) => ({
        a: attr,
        f: a.from,
        t: a.to,
        d: a.dur,
        e: a.easing,
        p: a.pingpong ? 1 : 0,
      })),
    );
    return `<${tag} ${base} data-fl-anims='${json}'/>`;
  }

  const children = active.map(({ attr, a }) => smilAnimate(attr, a)).join("\n");
  return `<${tag} ${base}>\n${children}\n</${tag}>`;
}

/** One <feFuncX> line, or "" when the function is a no-op (identity). */
function transferFuncLine(channel: "R" | "G" | "B" | "A", fn: TransferFunc): string {
  switch (fn.type) {
    case "identity":
      return "";
    case "linear":
      return `  <feFunc${channel} type="linear" slope="${fmt(fn.slope)}" intercept="${fmt(fn.intercept)}"/>`;
    case "gamma":
      return `  <feFunc${channel} type="gamma" amplitude="${fmt(fn.amplitude)}" exponent="${fmt(fn.exponent)}" offset="${fmt(fn.offset)}"/>`;
    case "table":
    case "discrete":
      return `  <feFunc${channel} type="${fn.type}" tableValues="${fn.tableValues.map(fmt).join(" ")}"/>`;
  }
}

/** Builds the inner markup of the <filter> from the primitive pipeline. */
export function buildFilterInner(
  primitives: FilterPrimitive[],
  options: BuildOptions = {},
): string {
  const animateMode = options.animateMode ?? "smil";
  const active = primitives.filter((p) => !p.bypass);

  const steps: ActiveStep[] = active.map((primitive, i) => ({
    primitive,
    result: `fx${i + 1}`,
  }));

  const resolveInput = (source: InputSource, index: number): string => {
    if (source === AUTO_INPUT) {
      return index === 0 ? "SourceGraphic" : steps[index - 1].result;
    }
    if (source === "SourceGraphic" || source === "SourceAlpha") return source;
    // reference to a specific primitive by id — must come before this step
    const refIndex = steps.findIndex((s) => s.primitive.id === source);
    if (refIndex !== -1 && refIndex < index) return steps[refIndex].result;
    return "SourceGraphic";
  };

  const lines: string[] = [];

  steps.forEach(({ primitive, result }, i) => {
    const p = primitive.params;
    const chainIn = resolveInput(AUTO_INPUT, i);

    switch (p.kind) {
      case "turbulence": {
        const bx = fmt(p.baseFrequencyX);
        const by = fmt(p.baseFrequencyY);
        const attrs =
          `type="${p.noiseType}" baseFrequency="${bx} ${by}" ` +
          `numOctaves="${p.numOctaves}" seed="${fmt(p.seed)}" result="${result}"`;
        if (p.animate && animateMode === "smil") {
          const v2x = fmt(p.baseFrequencyX * 1.5);
          const v2y = fmt(p.baseFrequencyY * 1.5);
          lines.push(`<feTurbulence ${attrs}>`);
          lines.push(
            `  <animate attributeName="baseFrequency" dur="10s" ` +
              `values="${bx} ${by};${v2x} ${v2y};${bx} ${by}" repeatCount="indefinite"/>`,
          );
          lines.push(`</feTurbulence>`);
        } else if (p.animate && animateMode === "raf") {
          lines.push(`<feTurbulence ${attrs} data-fl-anim="${bx} ${by}"/>`);
        } else {
          lines.push(`<feTurbulence ${attrs}/>`);
        }
        break;
      }
      case "displacementMap": {
        lines.push(
          elementWithAnim(
            "feDisplacementMap",
            `in="${resolveInput(p.in1, i)}" in2="${resolveInput(p.in2, i)}" ` +
              `scale="${fmt(p.scale)}" xChannelSelector="${p.xChannelSelector}" ` +
              `yChannelSelector="${p.yChannelSelector}"`,
            result,
            primitive,
            { scale: "scale" },
            animateMode,
          ),
        );
        break;
      }
      case "colorMatrix": {
        if (p.mode === "luminanceToAlpha") {
          lines.push(
            `<feColorMatrix in="${chainIn}" type="luminanceToAlpha" result="${result}"/>`,
          );
        } else if (p.mode === "matrix") {
          const values = p.values.map(fmt).join(" ");
          lines.push(
            `<feColorMatrix in="${chainIn}" type="matrix" values="${values}" result="${result}"/>`,
          );
        } else {
          lines.push(
            elementWithAnim(
              "feColorMatrix",
              `in="${chainIn}" type="${p.mode}" values="${fmt(p.amount)}"`,
              result,
              primitive,
              { amount: "values" },
              animateMode,
            ),
          );
        }
        break;
      }
      case "gaussianBlur": {
        lines.push(
          elementWithAnim(
            "feGaussianBlur",
            `in="${chainIn}" stdDeviation="${fmt(p.stdDeviation)}"`,
            result,
            primitive,
            { stdDeviation: "stdDeviation" },
            animateMode,
          ),
        );
        break;
      }
      case "offset": {
        lines.push(
          elementWithAnim(
            "feOffset",
            `in="${chainIn}" dx="${fmt(p.dx)}" dy="${fmt(p.dy)}"`,
            result,
            primitive,
            { dx: "dx", dy: "dy" },
            animateMode,
          ),
        );
        break;
      }
      case "composite": {
        let attrs =
          `in="${resolveInput(p.in1, i)}" in2="${resolveInput(p.in2, i)}" ` +
          `operator="${p.operator}"`;
        if (p.operator === "arithmetic") {
          attrs += ` k1="${fmt(p.k1)}" k2="${fmt(p.k2)}" k3="${fmt(p.k3)}" k4="${fmt(p.k4)}"`;
        }
        lines.push(`<feComposite ${attrs} result="${result}"/>`);
        break;
      }
      case "morphology": {
        lines.push(
          elementWithAnim(
            "feMorphology",
            `in="${chainIn}" operator="${p.operator}" radius="${fmt(p.radius)}"`,
            result,
            primitive,
            { radius: "radius" },
            animateMode,
          ),
        );
        break;
      }
      case "flood": {
        lines.push(
          elementWithAnim(
            "feFlood",
            `flood-color="${p.color}" flood-opacity="${fmt(p.opacity)}"`,
            result,
            primitive,
            { opacity: "flood-opacity" },
            animateMode,
          ),
        );
        break;
      }
      case "dropShadow": {
        lines.push(
          elementWithAnim(
            "feDropShadow",
            `in="${chainIn}" dx="${fmt(p.dx)}" dy="${fmt(p.dy)}" ` +
              `stdDeviation="${fmt(p.stdDeviation)}" flood-color="${p.color}" ` +
              `flood-opacity="${fmt(p.opacity)}"`,
            result,
            primitive,
            { dx: "dx", dy: "dy", stdDeviation: "stdDeviation", opacity: "flood-opacity" },
            animateMode,
          ),
        );
        break;
      }
      case "merge": {
        const nodes = p.inputs
          .map((src) => `  <feMergeNode in="${resolveInput(src, i)}"/>`)
          .join("\n");
        lines.push(`<feMerge result="${result}">\n${nodes}\n</feMerge>`);
        break;
      }
      case "blend": {
        lines.push(
          `<feBlend in="${resolveInput(p.in1, i)}" in2="${resolveInput(p.in2, i)}" ` +
            `mode="${p.mode}" result="${result}"/>`,
        );
        break;
      }
      case "componentTransfer": {
        const funcs = [
          transferFuncLine("R", p.r),
          transferFuncLine("G", p.g),
          transferFuncLine("B", p.b),
          transferFuncLine("A", p.a),
        ].filter(Boolean);
        if (funcs.length === 0) {
          // all identity — emit a pass-through so result stays wired
          lines.push(`<feComponentTransfer in="${chainIn}" result="${result}"/>`);
        } else {
          lines.push(
            `<feComponentTransfer in="${chainIn}" result="${result}">\n${funcs.join("\n")}\n</feComponentTransfer>`,
          );
        }
        break;
      }
    }
  });

  return lines.join("\n");
}

/** Full <filter> element markup. */
export function buildFilterMarkup(
  primitives: FilterPrimitive[],
  options: BuildOptions = {},
): string {
  const id = options.filterId ?? DEFAULT_FILTER_ID;
  const inner = buildFilterInner(primitives, options)
    .split("\n")
    .filter(Boolean)
    .map((l) => `  ${l}`)
    .join("\n");
  return `<filter id="${id}" x="-25%" y="-25%" width="150%" height="150%" color-interpolation-filters="sRGB">\n${inner}\n</filter>`;
}

/** Hidden <svg> wrapper with the filter, ready to paste into HTML. */
export function buildSvgMarkup(
  primitives: FilterPrimitive[],
  options: BuildOptions = {},
): string {
  const filter = buildFilterMarkup(primitives, options)
    .split("\n")
    .map((l) => `  ${l}`)
    .join("\n");
  return `<svg width="0" height="0" style="position:absolute" aria-hidden="true">\n${filter}\n</svg>`;
}
