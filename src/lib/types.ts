/** Special input source: output of the previous primitive in the chain. */
export const AUTO_INPUT = "__auto__";

export type InputSource =
  | typeof AUTO_INPUT
  | "SourceGraphic"
  | "SourceAlpha"
  | string; // result id of a specific step, e.g. "step2"

export interface TurbulencePrimitive {
  kind: "turbulence";
  noiseType: "fractalNoise" | "turbulence";
  baseFrequencyX: number;
  baseFrequencyY: number;
  numOctaves: number;
  seed: number;
  animate: boolean;
}

export interface DisplacementMapPrimitive {
  kind: "displacementMap";
  scale: number;
  xChannelSelector: "R" | "G" | "B" | "A";
  yChannelSelector: "R" | "G" | "B" | "A";
  in1: InputSource;
  in2: InputSource;
}

export type ColorMatrixMode = "saturate" | "hueRotate" | "luminanceToAlpha" | "matrix";

export interface ColorMatrixPrimitive {
  kind: "colorMatrix";
  mode: ColorMatrixMode;
  /** for saturate / hueRotate */
  amount: number;
  /** 20 values, row-major 4x5, for mode === "matrix" */
  values: number[];
}

export interface GaussianBlurPrimitive {
  kind: "gaussianBlur";
  stdDeviation: number;
}

export interface OffsetPrimitive {
  kind: "offset";
  dx: number;
  dy: number;
}

export type CompositeOperator = "over" | "in" | "out" | "atop" | "xor" | "arithmetic";

export interface CompositePrimitive {
  kind: "composite";
  operator: CompositeOperator;
  k1: number;
  k2: number;
  k3: number;
  k4: number;
  in1: InputSource;
  in2: InputSource;
}

export interface MorphologyPrimitive {
  kind: "morphology";
  operator: "erode" | "dilate";
  radius: number;
}

export interface FloodPrimitive {
  kind: "flood";
  color: string;
  opacity: number;
}

export interface DropShadowPrimitive {
  kind: "dropShadow";
  dx: number;
  dy: number;
  stdDeviation: number;
  color: string;
  opacity: number;
}

export interface MergePrimitive {
  kind: "merge";
  /** layers stacked bottom-to-top; each references an input source */
  inputs: InputSource[];
}

export type BlendMode =
  | "normal"
  | "multiply"
  | "screen"
  | "overlay"
  | "darken"
  | "lighten"
  | "color-dodge"
  | "color-burn"
  | "hard-light"
  | "soft-light"
  | "difference"
  | "exclusion"
  | "hue"
  | "saturation"
  | "color"
  | "luminosity";

export interface BlendPrimitive {
  kind: "blend";
  mode: BlendMode;
  in1: InputSource;
  in2: InputSource;
}

export type TransferFuncType = "identity" | "table" | "discrete" | "linear" | "gamma";

export interface TransferFunc {
  type: TransferFuncType;
  /** for table / discrete */
  tableValues: number[];
  /** for linear */
  slope: number;
  intercept: number;
  /** for gamma */
  amplitude: number;
  exponent: number;
  offset: number;
}

export interface ComponentTransferPrimitive {
  kind: "componentTransfer";
  r: TransferFunc;
  g: TransferFunc;
  b: TransferFunc;
  a: TransferFunc;
}

export type PrimitiveParams =
  | TurbulencePrimitive
  | DisplacementMapPrimitive
  | ColorMatrixPrimitive
  | GaussianBlurPrimitive
  | OffsetPrimitive
  | CompositePrimitive
  | MorphologyPrimitive
  | FloodPrimitive
  | DropShadowPrimitive
  | MergePrimitive
  | BlendPrimitive
  | ComponentTransferPrimitive;

export type PrimitiveKind = PrimitiveParams["kind"];

export type AnimEasing = "linear" | "sine" | "ease-in" | "ease-out" | "ease-in-out";

/** Animation of a single numeric parameter, driven by a shared clock. */
export interface ParamAnim {
  from: number;
  to: number;
  /** seconds for one cycle */
  dur: number;
  easing: AnimEasing;
  /** true: from→to→from; false: from→to then jump back */
  pingpong: boolean;
}

export interface FilterPrimitive {
  /** stable unique id for React keys + result naming */
  id: string;
  /** temporarily exclude from the pipeline */
  bypass: boolean;
  params: PrimitiveParams;
  /** per-field parameter animations, keyed by param field name (e.g. "scale") */
  anim?: Record<string, ParamAnim>;
}

export type PreviewTarget = "button" | "card" | "heading" | "image" | "custom";
export type SceneBackground = "light" | "dark" | "checkerboard";

export interface FilterState {
  primitives: FilterPrimitive[];
  target: PreviewTarget;
  background: SceneBackground;
  customHtml: string;
}

let counter = 0;
export function uid(): string {
  counter += 1;
  return `p${Date.now().toString(36)}${counter.toString(36)}`;
}

export const IDENTITY_MATRIX: number[] = [
  1, 0, 0, 0, 0,
  0, 1, 0, 0, 0,
  0, 0, 1, 0, 0,
  0, 0, 0, 1, 0,
];

/** Default (no-op) transfer function for a single channel. */
export function identityFunc(): TransferFunc {
  return {
    type: "identity",
    tableValues: [0, 1],
    slope: 1,
    intercept: 0,
    amplitude: 1,
    exponent: 1,
    offset: 0,
  };
}

/** Factory for each primitive kind with sensible defaults. */
export function createPrimitive(kind: PrimitiveKind): FilterPrimitive {
  const params: PrimitiveParams = (() => {
    switch (kind) {
      case "turbulence":
        return {
          kind,
          noiseType: "fractalNoise",
          baseFrequencyX: 0.02,
          baseFrequencyY: 0.02,
          numOctaves: 2,
          seed: 2,
          animate: false,
        } satisfies TurbulencePrimitive;
      case "displacementMap":
        return {
          kind,
          scale: 20,
          xChannelSelector: "R",
          yChannelSelector: "G",
          in1: "SourceGraphic",
          in2: AUTO_INPUT,
        } satisfies DisplacementMapPrimitive;
      case "colorMatrix":
        return {
          kind,
          mode: "saturate",
          amount: 1,
          values: [...IDENTITY_MATRIX],
        } satisfies ColorMatrixPrimitive;
      case "gaussianBlur":
        return { kind, stdDeviation: 4 } satisfies GaussianBlurPrimitive;
      case "offset":
        return { kind, dx: 4, dy: 4 } satisfies OffsetPrimitive;
      case "composite":
        return {
          kind,
          operator: "atop",
          k1: 0,
          k2: 1,
          k3: 1,
          k4: 0,
          in1: AUTO_INPUT,
          in2: "SourceGraphic",
        } satisfies CompositePrimitive;
      case "morphology":
        return { kind, operator: "dilate", radius: 2 } satisfies MorphologyPrimitive;
      case "flood":
        return { kind, color: "#6366f1", opacity: 1 } satisfies FloodPrimitive;
      case "dropShadow":
        return {
          kind,
          dx: 3,
          dy: 3,
          stdDeviation: 3,
          color: "#000000",
          opacity: 0.5,
        } satisfies DropShadowPrimitive;
      case "merge":
        return { kind, inputs: ["SourceGraphic", AUTO_INPUT] } satisfies MergePrimitive;
      case "blend":
        return {
          kind,
          mode: "multiply",
          in1: AUTO_INPUT,
          in2: "SourceGraphic",
        } satisfies BlendPrimitive;
      case "componentTransfer":
        return {
          kind,
          r: identityFunc(),
          g: identityFunc(),
          b: identityFunc(),
          a: identityFunc(),
        } satisfies ComponentTransferPrimitive;
    }
  })();

  return { id: uid(), bypass: false, params };
}

export const PRIMITIVE_LABELS: Record<PrimitiveKind, string> = {
  turbulence: "feTurbulence",
  displacementMap: "feDisplacementMap",
  colorMatrix: "feColorMatrix",
  gaussianBlur: "feGaussianBlur",
  offset: "feOffset",
  composite: "feComposite",
  morphology: "feMorphology",
  flood: "feFlood",
  dropShadow: "feDropShadow",
  merge: "feMerge",
  blend: "feBlend",
  componentTransfer: "feComponentTransfer",
};
