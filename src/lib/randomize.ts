import type { FilterPrimitive, PrimitiveParams } from "./types";
import { AUTO_INPUT, uid } from "./types";

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const randInt = (min: number, max: number) => Math.round(rand(min, max));
/** log-uniform — sensible for frequencies */
const randLog = (min: number, max: number) =>
  Math.exp(rand(Math.log(min), Math.log(max)));
const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
const chance = (p: number) => Math.random() < p;

const prim = (params: PrimitiveParams, id?: string): FilterPrimitive => ({
  id: id ?? uid(),
  bypass: false,
  params,
});

const turbulence = (
  bfMin: number,
  bfMax: number,
  octMax: number,
  opts: Partial<Extract<PrimitiveParams, { kind: "turbulence" }>> = {},
): FilterPrimitive => {
  const bf = randLog(bfMin, bfMax);
  return prim({
    kind: "turbulence",
    noiseType: chance(0.7) ? "fractalNoise" : "turbulence",
    baseFrequencyX: bf,
    baseFrequencyY: chance(0.75) ? bf : randLog(bfMin, bfMax),
    numOctaves: randInt(1, octMax),
    seed: randInt(0, 100),
    animate: false,
    ...opts,
  });
};

const displacement = (
  scaleMin: number,
  scaleMax: number,
  opts: Partial<Extract<PrimitiveParams, { kind: "displacementMap" }>> = {},
): FilterPrimitive =>
  prim({
    kind: "displacementMap",
    scale: rand(scaleMin, scaleMax),
    xChannelSelector: pick(["R", "G", "B"] as const),
    yChannelSelector: pick(["R", "G", "B"] as const),
    in1: "SourceGraphic",
    in2: AUTO_INPUT,
    ...opts,
  });

type Template = () => FilterPrimitive[];

const TEMPLATES: Template[] = [
  // Glassy distortion
  () => {
    const out = [
      turbulence(0.005, 0.06, 3, { animate: chance(0.5) }),
      displacement(8, 40),
    ];
    if (chance(0.4)) {
      out.push(prim({ kind: "gaussianBlur", stdDeviation: rand(0.5, 2) }));
    }
    return out;
  },
  // Gooey / blobby
  () => [
    prim({ kind: "gaussianBlur", stdDeviation: rand(4, 10) }),
    prim({
      kind: "colorMatrix",
      mode: "matrix",
      amount: 1,
      values: [
        1, 0, 0, 0, 0,
        0, 1, 0, 0, 0,
        0, 0, 1, 0, 0,
        0, 0, 0, rand(12, 25), rand(-11, -6),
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
  // Glitch / tearing
  () => {
    const dispId = uid();
    const disp = displacement(8, 25, { yChannelSelector: "A" });
    return [
      turbulence(0.002, 0.01, 1, { baseFrequencyY: randLog(0.15, 0.5) }),
      { ...disp, id: dispId },
      prim({ kind: "offset", dx: rand(-4, 4), dy: rand(-1, 1) }),
      prim({
        kind: "composite",
        operator: "arithmetic",
        k1: 0,
        k2: rand(0.35, 0.65),
        k3: rand(0.6, 0.95),
        k4: 0,
        in1: AUTO_INPUT,
        in2: dispId,
      }),
    ];
  },
  // Frosted grain
  () => [
    turbulence(0.35, 1, 1),
    displacement(2, 8),
    prim({ kind: "gaussianBlur", stdDeviation: rand(0.5, 2) }),
  ],
  // Ink / rough edges
  () => {
    const out = [turbulence(0.01, 0.08, 4), displacement(15, 45)];
    if (chance(0.5)) {
      const d = rand(0.4, 0.7);
      out.push(
        prim({
          kind: "colorMatrix",
          mode: "matrix",
          amount: 1,
          values: [
            d, 0, 0, 0, 0,
            0, d, 0, 0, 0,
            0, 0, d, 0, 0,
            0, 0, 0, rand(1, 1.5), 0,
          ],
        }),
      );
    }
    return out;
  },
  // Sketchy morphology
  () => {
    const morphId = uid();
    return [
      prim(
        { kind: "morphology", operator: pick(["dilate", "erode"] as const), radius: rand(1, 3) },
        morphId,
      ),
      turbulence(0.02, 0.08, 3),
      displacement(6, 18, { in1: morphId }),
    ];
  },
];

/** Generates a random but visually meaningful pipeline. */
export function randomizePipeline(): FilterPrimitive[] {
  return pick(TEMPLATES)();
}
