import type {
  AnimEasing,
  FilterPrimitive,
  ParamAnim,
  PrimitiveParams,
  TransferFunc,
} from "./types";
import { AUTO_INPUT, identityFunc, uid } from "./types";

export interface Preset {
  id: string;
  name: string;
  description: string;
  /** Safari has known quirks with displacement + animated baseFrequency */
  safariWarning?: boolean;
  /** Returns fresh primitives (new ids) every call */
  build: () => FilterPrimitive[];
}

const prim = (params: PrimitiveParams, id?: string): FilterPrimitive => ({
  id: id ?? uid(),
  bypass: false,
  params,
});

/** Transfer function with identity defaults. */
const tf = (over: Partial<TransferFunc>): TransferFunc => ({ ...identityFunc(), ...over });

/** Shorthand for a single-parameter animation spec. */
const anim = (
  from: number,
  to: number,
  dur: number,
  easing: AnimEasing = "sine",
  pingpong = true,
): ParamAnim => ({ from, to, dur, easing, pingpong });

/** Attach parameter animations to a primitive. */
const withAnim = (p: FilterPrimitive, a: Record<string, ParamAnim>): FilterPrimitive => ({
  ...p,
  anim: a,
});

export const PRESETS: Preset[] = [
  {
    id: "liquid-glass",
    name: "Liquid glass",
    description: "Breathing glass distortion",
    safariWarning: true,
    build: () => [
      prim({
        kind: "turbulence",
        noiseType: "fractalNoise",
        baseFrequencyX: 0.012,
        baseFrequencyY: 0.012,
        numOctaves: 2,
        seed: 7,
        animate: true,
      }),
      withAnim(
        prim({
          kind: "displacementMap",
          scale: 18,
          xChannelSelector: "R",
          yChannelSelector: "G",
          in1: "SourceGraphic",
          in2: AUTO_INPUT,
        }),
        { scale: anim(12, 24, 6) },
      ),
    ],
  },
  {
    id: "gooey",
    name: "Gooey",
    description: "Shapes melt together",
    build: () => [
      prim({ kind: "gaussianBlur", stdDeviation: 7 }),
      prim({
        kind: "colorMatrix",
        mode: "matrix",
        amount: 1,
        values: [
          1, 0, 0, 0, 0,
          0, 1, 0, 0, 0,
          0, 0, 1, 0, 0,
          0, 0, 0, 19, -8,
        ],
      }),
      prim({
        kind: "composite",
        operator: "atop",
        k1: 0,
        k2: 1,
        k3: 1,
        k4: 0,
        in1: AUTO_INPUT,
        in2: "SourceGraphic",
      }),
    ],
  },
  {
    id: "paper-cutout",
    name: "Paper cutout",
    description: "Torn paper edges",
    build: () => [
      prim({
        kind: "turbulence",
        noiseType: "fractalNoise",
        baseFrequencyX: 0.05,
        baseFrequencyY: 0.05,
        numOctaves: 3,
        seed: 12,
        animate: false,
      }),
      prim({
        kind: "displacementMap",
        scale: 8,
        xChannelSelector: "R",
        yChannelSelector: "G",
        in1: "SourceGraphic",
        in2: AUTO_INPUT,
      }),
    ],
  },
  {
    id: "vhs-glitch",
    name: "VHS glitch",
    description: "Tape tearing & ghosting",
    safariWarning: true,
    build: () => {
      const dispId = uid();
      return [
        prim({
          kind: "turbulence",
          noiseType: "fractalNoise",
          baseFrequencyX: 0.004,
          baseFrequencyY: 0.35,
          numOctaves: 1,
          seed: 3,
          animate: false,
        }),
        withAnim(
          prim(
            {
              kind: "displacementMap",
              scale: 14,
              xChannelSelector: "R",
              yChannelSelector: "A",
              in1: "SourceGraphic",
              in2: AUTO_INPUT,
            },
            dispId,
          ),
          { scale: anim(6, 20, 0.55, "linear") },
        ),
        withAnim(prim({ kind: "offset", dx: 3, dy: 0 }), {
          dx: anim(-5, 5, 0.22, "linear"),
        }),
        prim({
          kind: "composite",
          operator: "arithmetic",
          k1: 0,
          k2: 0.45,
          k3: 0.85,
          k4: 0,
          in1: AUTO_INPUT,
          in2: dispId,
        }),
      ];
    },
  },
  {
    id: "watercolor",
    name: "Watercolor bleed",
    description: "Pigment soaking into paper",
    build: () => {
      const morphId = uid();
      return [
        prim({ kind: "morphology", operator: "dilate", radius: 2 }, morphId),
        prim({
          kind: "turbulence",
          noiseType: "fractalNoise",
          baseFrequencyX: 0.04,
          baseFrequencyY: 0.04,
          numOctaves: 2,
          seed: 5,
          animate: false,
        }),
        prim({
          kind: "displacementMap",
          scale: 12,
          xChannelSelector: "R",
          yChannelSelector: "G",
          in1: morphId,
          in2: AUTO_INPUT,
        }),
        prim({ kind: "gaussianBlur", stdDeviation: 0.8 }),
      ];
    },
  },
  {
    id: "frosted",
    name: "Frosted",
    description: "Fine frosted glass grain",
    build: () => [
      prim({
        kind: "turbulence",
        noiseType: "fractalNoise",
        baseFrequencyX: 0.8,
        baseFrequencyY: 0.8,
        numOctaves: 1,
        seed: 1,
        animate: false,
      }),
      prim({
        kind: "displacementMap",
        scale: 4,
        xChannelSelector: "R",
        yChannelSelector: "G",
        in1: "SourceGraphic",
        in2: AUTO_INPUT,
      }),
      prim({ kind: "gaussianBlur", stdDeviation: 1.5 }),
    ],
  },
  {
    id: "heat-haze",
    name: "Heat haze",
    description: "Shimmering hot air",
    safariWarning: true,
    build: () => [
      prim({
        kind: "turbulence",
        noiseType: "fractalNoise",
        baseFrequencyX: 0.01,
        baseFrequencyY: 0.035,
        numOctaves: 2,
        seed: 9,
        animate: true,
      }),
      withAnim(
        prim({
          kind: "displacementMap",
          scale: 14,
          xChannelSelector: "R",
          yChannelSelector: "G",
          in1: "SourceGraphic",
          in2: AUTO_INPUT,
        }),
        { scale: anim(9, 18, 2.6) },
      ),
    ],
  },
  {
    id: "ink-spread",
    name: "Ink spread",
    description: "Ink blotting outward",
    build: () => [
      prim({
        kind: "turbulence",
        noiseType: "fractalNoise",
        baseFrequencyX: 0.02,
        baseFrequencyY: 0.02,
        numOctaves: 2,
        seed: 8,
        animate: false,
      }),
      withAnim(
        prim({
          kind: "displacementMap",
          scale: 30,
          xChannelSelector: "R",
          yChannelSelector: "G",
          in1: "SourceGraphic",
          in2: AUTO_INPUT,
        }),
        { scale: anim(8, 40, 4.5, "ease-in-out") },
      ),
      prim({
        kind: "colorMatrix",
        mode: "matrix",
        amount: 1,
        values: [
          0.45, 0, 0, 0, 0,
          0, 0.45, 0, 0, 0,
          0, 0, 0.5, 0, 0,
          0, 0, 0, 1.3, 0,
        ],
      }),
    ],
  },
  {
    id: "neon-glow",
    name: "Neon glow",
    description: "Electric halo behind shape",
    build: () => {
      const blurId = uid();
      return [
        prim({ kind: "morphology", operator: "dilate", radius: 1.5 }),
        withAnim(prim({ kind: "gaussianBlur", stdDeviation: 5 }, blurId), {
          stdDeviation: anim(3, 8, 1.6),
        }),
        withAnim(prim({ kind: "flood", color: "#22ffcc", opacity: 0.9 }), {
          opacity: anim(0.45, 1, 1.6),
        }),
        prim({
          kind: "composite",
          operator: "in",
          k1: 0, k2: 1, k3: 1, k4: 0,
          in1: AUTO_INPUT,
          in2: blurId,
        }),
        prim({ kind: "merge", inputs: [AUTO_INPUT, "SourceGraphic"] }),
      ];
    },
  },
  {
    id: "duotone",
    name: "Duotone",
    description: "Two-color tonal remap",
    build: () => [
      prim({ kind: "colorMatrix", mode: "saturate", amount: 0, values: [] }),
      prim({
        kind: "componentTransfer",
        r: tf({ type: "table", tableValues: [0.19, 0.98] }),
        g: tf({ type: "table", tableValues: [0.18, 0.75] }),
        b: tf({ type: "table", tableValues: [0.51, 0.14] }),
        a: tf({}),
      }),
    ],
  },
  {
    id: "posterize",
    name: "Posterize",
    description: "Hard color steps",
    build: () => [
      prim({
        kind: "componentTransfer",
        r: tf({ type: "discrete", tableValues: [0, 0.25, 0.5, 0.75, 1] }),
        g: tf({ type: "discrete", tableValues: [0, 0.25, 0.5, 0.75, 1] }),
        b: tf({ type: "discrete", tableValues: [0, 0.25, 0.5, 0.75, 1] }),
        a: tf({}),
      }),
    ],
  },
  {
    id: "long-shadow",
    name: "Long shadow",
    description: "Stepped flat-design trail",
    build: () => [
      prim({ kind: "dropShadow", dx: 2, dy: 2, stdDeviation: 0, color: "#000000", opacity: 0.3 }),
      prim({ kind: "dropShadow", dx: 3, dy: 3, stdDeviation: 0, color: "#000000", opacity: 0.25 }),
      prim({ kind: "dropShadow", dx: 4, dy: 4, stdDeviation: 0, color: "#000000", opacity: 0.2 }),
    ],
  },
  {
    id: "ghost-trail",
    name: "Ghost trail",
    description: "Fading motion echoes",
    build: () => {
      const ghostA = uid();
      return [
        withAnim(prim({ kind: "offset", dx: -10, dy: 0 }), {
          dx: anim(-16, -4, 1.3),
        }),
        prim(
          {
            kind: "colorMatrix",
            mode: "matrix",
            amount: 1,
            values: [
              1, 0, 0, 0, 0,
              0, 1, 0, 0, 0,
              0, 0, 1, 0, 0,
              0, 0, 0, 0.4, 0,
            ],
          },
          ghostA,
        ),
        withAnim(prim({ kind: "offset", dx: 20, dy: 0 }), {
          dx: anim(8, 24, 1.3),
        }),
        prim({
          kind: "colorMatrix",
          mode: "matrix",
          amount: 1,
          values: [
            1, 0, 0, 0, 0,
            0, 1, 0, 0, 0,
            0, 0, 1, 0, 0,
            0, 0, 0, 0.6, 0,
          ],
        }),
        prim({ kind: "merge", inputs: [ghostA, AUTO_INPUT, "SourceGraphic"] }),
      ];
    },
  },
  {
    id: "letterpress",
    name: "Letterpress",
    description: "Pressed-in highlight & shade",
    build: () => [
      prim({ kind: "dropShadow", dx: -1, dy: -1, stdDeviation: 0.5, color: "#ffffff", opacity: 0.6 }),
      prim({ kind: "dropShadow", dx: 1, dy: 1, stdDeviation: 0.5, color: "#000000", opacity: 0.6 }),
    ],
  },
  {
    id: "sticker",
    name: "Sticker outline",
    description: "White die-cut border",
    build: () => {
      const dilateId = uid();
      return [
        prim({ kind: "morphology", operator: "dilate", radius: 3 }, dilateId),
        prim({ kind: "flood", color: "#ffffff", opacity: 1 }),
        prim({
          kind: "composite",
          operator: "in",
          k1: 0, k2: 1, k3: 1, k4: 0,
          in1: AUTO_INPUT,
          in2: dilateId,
        }),
        prim({ kind: "merge", inputs: [AUTO_INPUT, "SourceGraphic"] }),
        withAnim(
          prim({ kind: "dropShadow", dx: 0, dy: 2, stdDeviation: 2, color: "#000000", opacity: 0.35 }),
          { dy: anim(1, 5, 1.8), stdDeviation: anim(1.5, 3.5, 1.8) },
        ),
      ];
    },
  },
  {
    id: "halftone",
    name: "Comic halftone",
    description: "Noisy print dots & bands",
    build: () => [
      prim({
        kind: "turbulence",
        noiseType: "fractalNoise",
        baseFrequencyX: 0.18,
        baseFrequencyY: 0.18,
        numOctaves: 1,
        seed: 4,
        animate: false,
      }),
      prim({ kind: "blend", mode: "multiply", in1: "SourceGraphic", in2: AUTO_INPUT }),
      prim({
        kind: "componentTransfer",
        r: tf({ type: "discrete", tableValues: [0, 0.35, 0.7, 1] }),
        g: tf({ type: "discrete", tableValues: [0, 0.35, 0.7, 1] }),
        b: tf({ type: "discrete", tableValues: [0, 0.35, 0.7, 1] }),
        a: tf({}),
      }),
      prim({
        kind: "composite",
        operator: "in",
        k1: 0, k2: 1, k3: 1, k4: 0,
        in1: AUTO_INPUT,
        in2: "SourceGraphic",
      }),
    ],
  },
  {
    id: "chromatic",
    name: "Chromatic aberration",
    description: "RGB channel split",
    build: () => {
      const redId = uid();
      return [
        prim({
          kind: "colorMatrix",
          mode: "matrix",
          amount: 1,
          values: [
            1, 0, 0, 0, 0,
            0, 0, 0, 0, 0,
            0, 0, 0, 0, 0,
            0, 0, 0, 1, 0,
          ],
        }),
        withAnim(prim({ kind: "offset", dx: -3, dy: 0 }, redId), {
          dx: anim(-6, -1, 1.4),
        }),
        prim({
          kind: "composite",
          operator: "in",
          k1: 0, k2: 1, k3: 1, k4: 0,
          in1: "SourceGraphic",
          in2: "SourceGraphic",
        }),
        prim({
          kind: "colorMatrix",
          mode: "matrix",
          amount: 1,
          values: [
            0, 0, 0, 0, 0,
            0, 1, 0, 0, 0,
            0, 0, 1, 0, 0,
            0, 0, 0, 1, 0,
          ],
        }),
        withAnim(prim({ kind: "offset", dx: 3, dy: 0 }), {
          dx: anim(1, 6, 1.4),
        }),
        prim({ kind: "blend", mode: "screen", in1: redId, in2: AUTO_INPUT }),
      ];
    },
  },
  {
    id: "pixel-melt",
    name: "Pixel melt",
    description: "Dripping vertical smear",
    build: () => [
      prim({
        kind: "turbulence",
        noiseType: "fractalNoise",
        baseFrequencyX: 0.12,
        baseFrequencyY: 0.008,
        numOctaves: 1,
        seed: 6,
        animate: false,
      }),
      withAnim(
        prim({
          kind: "displacementMap",
          scale: 28,
          xChannelSelector: "B",
          yChannelSelector: "R",
          in1: "SourceGraphic",
          in2: AUTO_INPUT,
        }),
        { scale: anim(14, 34, 3.2, "ease-in-out") },
      ),
    ],
  },
  {
    id: "risograph",
    name: "Risograph",
    description: "Grainy misregistered print",
    build: () => {
      const misregId = uid();
      return [
        // 1. colored layer nudged off-register — the "misprint" fringe
        withAnim(
          prim(
            { kind: "dropShadow", dx: 2, dy: 1.5, stdDeviation: 0, color: "#e0341f", opacity: 0.5 },
            misregId,
          ),
          { dx: anim(1, 3, 0.5, "linear"), dy: anim(0.5, 2.5, 0.7, "linear") },
        ),
        // 2. fine print grain (fills the region — gets clipped below)
        prim({
          kind: "turbulence",
          noiseType: "fractalNoise",
          baseFrequencyX: 0.6,
          baseFrequencyY: 0.6,
          numOctaves: 2,
          seed: 11,
          animate: false,
        }),
        // 3. desaturate to neutral grain
        prim({ kind: "colorMatrix", mode: "saturate", amount: 0, values: [] }),
        // 4. squash to a faint light-gray speckle, force solid alpha
        prim({
          kind: "componentTransfer",
          r: tf({ type: "linear", slope: 0.3, intercept: 0.72 }),
          g: tf({ type: "linear", slope: 0.3, intercept: 0.72 }),
          b: tf({ type: "linear", slope: 0.3, intercept: 0.72 }),
          a: tf({ type: "linear", slope: 0, intercept: 1 }),
        }),
        // 5. clip grain to the glyph silhouette
        prim({
          kind: "composite",
          operator: "in",
          k1: 0, k2: 1, k3: 1, k4: 0,
          in1: AUTO_INPUT,
          in2: "SourceAlpha",
        }),
        // 6. multiply grain onto the misregistered art
        prim({ kind: "blend", mode: "multiply", in1: AUTO_INPUT, in2: misregId }),
      ];
    },
  },
  {
    id: "vignette",
    name: "Vignette",
    description: "Soft darkened edges",
    build: () => {
      const silId = uid();
      return [
        prim({ kind: "flood", color: "#000000", opacity: 0.8 }),
        prim(
          {
            kind: "composite",
            operator: "in",
            k1: 0, k2: 1, k3: 1, k4: 0,
            in1: AUTO_INPUT,
            in2: "SourceGraphic",
          },
          silId,
        ),
        prim({ kind: "morphology", operator: "erode", radius: 7 }),
        prim({ kind: "gaussianBlur", stdDeviation: 9 }),
        prim({
          kind: "composite",
          operator: "out",
          k1: 0, k2: 1, k3: 1, k4: 0,
          in1: silId,
          in2: AUTO_INPUT,
        }),
        prim({ kind: "merge", inputs: ["SourceGraphic", AUTO_INPUT] }),
      ];
    },
  },
];
