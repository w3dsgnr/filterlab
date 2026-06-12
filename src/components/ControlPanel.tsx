import { useState } from "react";
import { Select, Slider } from "./Slider";
import {
  IconChevron,
  IconDice,
  IconDown,
  IconEye,
  IconEyeOff,
  IconPlus,
  IconTrash,
  IconUp,
} from "./icons";
import type {
  ColorMatrixPrimitive,
  FilterPrimitive,
  InputSource,
  MergePrimitive,
  ParamAnim,
  PrimitiveKind,
  PrimitiveParams,
  TransferFunc,
} from "@/lib/types";
import { AUTO_INPUT, IDENTITY_MATRIX, PRIMITIVE_LABELS } from "@/lib/types";

interface ControlPanelProps {
  primitives: FilterPrimitive[];
  onUpdate: (id: string, params: PrimitiveParams) => void;
  onAnim: (id: string, field: string, anim: ParamAnim | null) => void;
  onToggleBypass: (id: string) => void;
  onMove: (id: string, direction: -1 | 1) => void;
  onRemove: (id: string) => void;
  onAdd: (kind: PrimitiveKind) => void;
}

const CHANNELS = (["R", "G", "B", "A"] as const).map((c) => ({ value: c, label: c }));

const MATRIX_PRESETS: { name: string; values: number[] }[] = [
  {
    name: "contrast alpha",
    values: [
      1, 0, 0, 0, 0,
      0, 1, 0, 0, 0,
      0, 0, 1, 0, 0,
      0, 0, 0, 19, -8,
    ],
  },
  {
    name: "tint",
    values: [
      0.8, 0, 0, 0, 0.02,
      0, 0.85, 0, 0, 0.04,
      0, 0, 1.15, 0, 0.12,
      0, 0, 0, 1, 0,
    ],
  },
  {
    name: "invert",
    values: [
      -1, 0, 0, 0, 1,
      0, -1, 0, 0, 1,
      0, 0, -1, 0, 1,
      0, 0, 0, 1, 0,
    ],
  },
];

/* ---------- input source selector (for in / in2) ---------- */

interface InSelectProps {
  label: string;
  value: InputSource;
  ownerId: string;
  primitives: FilterPrimitive[];
  onChange: (value: InputSource) => void;
}

function InSelect({ label, value, ownerId, primitives, onChange }: InSelectProps) {
  const ownerIndex = primitives.findIndex((p) => p.id === ownerId);
  const prior = primitives.slice(0, Math.max(ownerIndex, 0));

  const options = [
    { value: AUTO_INPUT, label: "← previous step" },
    { value: "SourceGraphic", label: "SourceGraphic" },
    { value: "SourceAlpha", label: "SourceAlpha" },
    ...prior.map((p, i) => ({
      value: p.id,
      label: `${i + 1} · ${PRIMITIVE_LABELS[p.params.kind]}`,
    })),
  ];

  return <Select label={label} value={value} options={options} onChange={onChange} />;
}

/* ---------- per-kind controls ---------- */

interface BodyProps {
  primitive: FilterPrimitive;
  primitives: FilterPrimitive[];
  update: (params: PrimitiveParams) => void;
  setAnim: (field: string, anim: ParamAnim | null) => void;
}

function MatrixEditor({
  params,
  update,
}: {
  params: ColorMatrixPrimitive;
  update: (p: PrimitiveParams) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-5 gap-1">
        {params.values.map((v, i) => (
          <input
            key={i}
            type="number"
            step="any"
            className="fl-num w-full rounded border border-line bg-surface2 px-1 py-0.5 text-right font-mono text-[10px] text-ink outline-none focus:border-accent"
            value={v}
            onChange={(e) => {
              const next = [...params.values];
              next[i] = parseFloat(e.target.value) || 0;
              update({ ...params, values: next });
            }}
          />
        ))}
      </div>
      <div className="flex flex-wrap gap-1">
        {MATRIX_PRESETS.map((mp) => (
          <button
            key={mp.name}
            onClick={() => update({ ...params, values: [...mp.values] })}
            className="rounded border border-line px-2 py-0.5 text-[10px] text-muted transition-colors hover:border-accent hover:text-ink"
          >
            {mp.name}
          </button>
        ))}
        <button
          onClick={() => update({ ...params, values: [...IDENTITY_MATRIX] })}
          className="rounded border border-line px-2 py-0.5 text-[10px] text-muted transition-colors hover:border-accent hover:text-ink"
        >
          reset
        </button>
      </div>
    </div>
  );
}

const BLEND_MODES = [
  "normal",
  "multiply",
  "screen",
  "overlay",
  "darken",
  "lighten",
  "color-dodge",
  "color-burn",
  "hard-light",
  "soft-light",
  "difference",
  "exclusion",
  "hue",
  "saturation",
  "color",
  "luminosity",
] as const;

const TRANSFER_TYPES: TransferFunc["type"][] = [
  "identity",
  "linear",
  "gamma",
  "table",
  "discrete",
];

function MergeEditor({
  params,
  ownerId,
  primitives,
  update,
}: {
  params: MergePrimitive;
  ownerId: string;
  primitives: FilterPrimitive[];
  update: (p: PrimitiveParams) => void;
}) {
  const setInput = (idx: number, value: InputSource) =>
    update({ ...params, inputs: params.inputs.map((v, i) => (i === idx ? value : v)) });

  return (
    <div className="flex flex-col gap-2">
      {params.inputs.map((src, idx) => (
        <div key={idx} className="flex items-center gap-1">
          <div className="min-w-0 flex-1">
            <InSelect
              label={`layer ${idx + 1}`}
              value={src}
              ownerId={ownerId}
              primitives={primitives}
              onChange={(v) => setInput(idx, v)}
            />
          </div>
          <button
            title="Remove layer"
            disabled={params.inputs.length <= 1}
            onClick={() =>
              update({ ...params, inputs: params.inputs.filter((_, i) => i !== idx) })
            }
            className="rounded p-1 text-muted transition-colors hover:text-red-400 disabled:opacity-30"
          >
            <IconTrash />
          </button>
        </div>
      ))}
      <button
        onClick={() => update({ ...params, inputs: [...params.inputs, AUTO_INPUT] })}
        className="flex items-center justify-center gap-1 rounded border border-dashed border-line py-1 text-[10px] text-muted transition-colors hover:border-accent hover:text-ink"
      >
        <IconPlus width={11} height={11} /> Add layer
      </button>
    </div>
  );
}

function ChannelFunc({
  label,
  fn,
  update,
}: {
  label: string;
  fn: TransferFunc;
  update: (fn: TransferFunc) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5 rounded border border-line p-1.5">
      <Select
        label={label}
        value={fn.type}
        options={TRANSFER_TYPES.map((t) => ({ value: t, label: t }))}
        onChange={(type) => update({ ...fn, type })}
      />
      {fn.type === "linear" && (
        <>
          <Slider label="slope" value={fn.slope} min={-4} max={4} step={0.01} onChange={(slope) => update({ ...fn, slope })} />
          <Slider label="intercept" value={fn.intercept} min={-1} max={1} step={0.01} onChange={(intercept) => update({ ...fn, intercept })} />
        </>
      )}
      {fn.type === "gamma" && (
        <>
          <Slider label="amplitude" value={fn.amplitude} min={0} max={4} step={0.01} onChange={(amplitude) => update({ ...fn, amplitude })} />
          <Slider label="exponent" value={fn.exponent} min={0} max={6} step={0.01} onChange={(exponent) => update({ ...fn, exponent })} />
          <Slider label="offset" value={fn.offset} min={-1} max={1} step={0.01} onChange={(offset) => update({ ...fn, offset })} />
        </>
      )}
      {(fn.type === "table" || fn.type === "discrete") && (
        <div className="flex items-center gap-2">
          <span className="w-24 shrink-0 text-[11px] text-muted">values</span>
          <input
            key={fn.type}
            type="text"
            defaultValue={fn.tableValues.join(", ")}
            onBlur={(e) => {
              const parsed = e.target.value
                .split(/[\s,]+/)
                .map((s) => parseFloat(s))
                .filter((n) => !Number.isNaN(n));
              update({ ...fn, tableValues: parsed.length ? parsed : [0, 1] });
            }}
            placeholder="0, 0.5, 1"
            className="fl-num min-w-0 flex-1 rounded border border-line bg-surface2 px-1.5 py-0.5 font-mono text-[10px] text-ink outline-none focus:border-accent"
          />
        </div>
      )}
    </div>
  );
}

function PrimitiveBody({ primitive, primitives, update, setAnim }: BodyProps) {
  const p = primitive.params;
  const animFor = (field: string) => ({
    anim: primitive.anim?.[field],
    onAnim: (a: ParamAnim | null) => setAnim(field, a),
  });

  switch (p.kind) {
    case "turbulence":
      return (
        <>
          <Select
            label="type"
            value={p.noiseType}
            options={[
              { value: "fractalNoise", label: "fractalNoise" },
              { value: "turbulence", label: "turbulence" },
            ]}
            onChange={(noiseType) => update({ ...p, noiseType })}
          />
          <Slider
            label="baseFreq X"
            value={p.baseFrequencyX}
            min={0.001}
            max={1}
            log
            precision={4}
            onChange={(baseFrequencyX) => update({ ...p, baseFrequencyX })}
          />
          <Slider
            label="baseFreq Y"
            value={p.baseFrequencyY}
            min={0.001}
            max={1}
            log
            precision={4}
            onChange={(baseFrequencyY) => update({ ...p, baseFrequencyY })}
          />
          <Slider
            label="numOctaves"
            value={p.numOctaves}
            min={1}
            max={6}
            step={1}
            precision={0}
            onChange={(numOctaves) => update({ ...p, numOctaves: Math.round(numOctaves) })}
          />
          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1">
              <Slider
                label="seed"
                value={p.seed}
                min={0}
                max={100}
                step={1}
                precision={0}
                onChange={(seed) => update({ ...p, seed: Math.round(seed) })}
              />
            </div>
            <button
              title="Reroll seed"
              onClick={() => update({ ...p, seed: Math.floor(Math.random() * 101) })}
              className="rounded border border-line p-1 text-muted transition-colors hover:border-accent hover:text-ink"
            >
              <IconDice />
            </button>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-[11px] text-muted">
            <input
              type="checkbox"
              checked={p.animate}
              onChange={(e) => update({ ...p, animate: e.target.checked })}
              className="accent-(--c-accent)"
            />
            Animate baseFrequency
          </label>
        </>
      );

    case "displacementMap":
      return (
        <>
          <Slider
            label="scale"
            value={p.scale}
            min={-100}
            max={100}
            step={0.5}
            precision={1}
            onChange={(scale) => update({ ...p, scale })}
            {...animFor("scale")}
          />
          <Select
            label="xChannel"
            value={p.xChannelSelector}
            options={CHANNELS}
            onChange={(xChannelSelector) => update({ ...p, xChannelSelector })}
          />
          <Select
            label="yChannel"
            value={p.yChannelSelector}
            options={CHANNELS}
            onChange={(yChannelSelector) => update({ ...p, yChannelSelector })}
          />
          <InSelect
            label="in"
            value={p.in1}
            ownerId={primitive.id}
            primitives={primitives}
            onChange={(in1) => update({ ...p, in1 })}
          />
          <InSelect
            label="in2 (map)"
            value={p.in2}
            ownerId={primitive.id}
            primitives={primitives}
            onChange={(in2) => update({ ...p, in2 })}
          />
        </>
      );

    case "colorMatrix":
      return (
        <>
          <Select
            label="mode"
            value={p.mode}
            options={[
              { value: "saturate", label: "saturate" },
              { value: "hueRotate", label: "hueRotate" },
              { value: "luminanceToAlpha", label: "luminanceToAlpha" },
              { value: "matrix", label: "matrix" },
            ]}
            onChange={(mode) => update({ ...p, mode })}
          />
          {p.mode === "saturate" && (
            <Slider
              label="amount"
              value={p.amount}
              min={0}
              max={3}
              step={0.01}
              onChange={(amount) => update({ ...p, amount })}
              {...animFor("amount")}
            />
          )}
          {p.mode === "hueRotate" && (
            <Slider
              label="degrees"
              value={p.amount}
              min={0}
              max={360}
              step={1}
              precision={0}
              onChange={(amount) => update({ ...p, amount })}
              {...animFor("amount")}
            />
          )}
          {p.mode === "matrix" && <MatrixEditor params={p} update={update} />}
        </>
      );

    case "gaussianBlur":
      return (
        <Slider
          label="stdDeviation"
          value={p.stdDeviation}
          min={0}
          max={30}
          step={0.1}
          precision={1}
          onChange={(stdDeviation) => update({ ...p, stdDeviation })}
          {...animFor("stdDeviation")}
        />
      );

    case "offset":
      return (
        <>
          <Slider
            label="dx"
            value={p.dx}
            min={-50}
            max={50}
            step={0.5}
            precision={1}
            onChange={(dx) => update({ ...p, dx })}
            {...animFor("dx")}
          />
          <Slider
            label="dy"
            value={p.dy}
            min={-50}
            max={50}
            step={0.5}
            precision={1}
            onChange={(dy) => update({ ...p, dy })}
            {...animFor("dy")}
          />
        </>
      );

    case "composite":
      return (
        <>
          <Select
            label="operator"
            value={p.operator}
            options={(["over", "in", "out", "atop", "xor", "arithmetic"] as const).map((o) => ({
              value: o,
              label: o,
            }))}
            onChange={(operator) => update({ ...p, operator })}
          />
          {p.operator === "arithmetic" && (
            <>
              <Slider label="k1" value={p.k1} min={-2} max={2} step={0.01} onChange={(k1) => update({ ...p, k1 })} />
              <Slider label="k2" value={p.k2} min={-2} max={2} step={0.01} onChange={(k2) => update({ ...p, k2 })} />
              <Slider label="k3" value={p.k3} min={-2} max={2} step={0.01} onChange={(k3) => update({ ...p, k3 })} />
              <Slider label="k4" value={p.k4} min={-2} max={2} step={0.01} onChange={(k4) => update({ ...p, k4 })} />
            </>
          )}
          <InSelect
            label="in"
            value={p.in1}
            ownerId={primitive.id}
            primitives={primitives}
            onChange={(in1) => update({ ...p, in1 })}
          />
          <InSelect
            label="in2"
            value={p.in2}
            ownerId={primitive.id}
            primitives={primitives}
            onChange={(in2) => update({ ...p, in2 })}
          />
        </>
      );

    case "morphology":
      return (
        <>
          <Select
            label="operator"
            value={p.operator}
            options={[
              { value: "erode", label: "erode" },
              { value: "dilate", label: "dilate" },
            ]}
            onChange={(operator) => update({ ...p, operator })}
          />
          <Slider
            label="radius"
            value={p.radius}
            min={0}
            max={10}
            step={0.1}
            precision={1}
            onChange={(radius) => update({ ...p, radius })}
            {...animFor("radius")}
          />
        </>
      );

    case "flood":
      return (
        <>
          <div className="flex items-center gap-2">
            <span className="w-24 shrink-0 text-[11px] text-muted">color</span>
            <input
              type="color"
              value={p.color}
              onChange={(e) => update({ ...p, color: e.target.value })}
              className="h-6 w-10 cursor-pointer rounded border border-line bg-surface2"
            />
            <span className="font-mono text-[11px] text-muted">{p.color}</span>
          </div>
          <Slider
            label="opacity"
            value={p.opacity}
            min={0}
            max={1}
            step={0.01}
            onChange={(opacity) => update({ ...p, opacity })}
            {...animFor("opacity")}
          />
        </>
      );

    case "dropShadow":
      return (
        <>
          <Slider label="dx" value={p.dx} min={-50} max={50} step={0.5} precision={1} onChange={(dx) => update({ ...p, dx })} {...animFor("dx")} />
          <Slider label="dy" value={p.dy} min={-50} max={50} step={0.5} precision={1} onChange={(dy) => update({ ...p, dy })} {...animFor("dy")} />
          <Slider
            label="stdDeviation"
            value={p.stdDeviation}
            min={0}
            max={30}
            step={0.1}
            precision={1}
            onChange={(stdDeviation) => update({ ...p, stdDeviation })}
            {...animFor("stdDeviation")}
          />
          <div className="flex items-center gap-2">
            <span className="w-24 shrink-0 text-[11px] text-muted">color</span>
            <input
              type="color"
              value={p.color}
              onChange={(e) => update({ ...p, color: e.target.value })}
              className="h-6 w-10 cursor-pointer rounded border border-line bg-surface2"
            />
            <span className="font-mono text-[11px] text-muted">{p.color}</span>
          </div>
          <Slider label="opacity" value={p.opacity} min={0} max={1} step={0.01} onChange={(opacity) => update({ ...p, opacity })} {...animFor("opacity")} />
        </>
      );

    case "merge":
      return (
        <MergeEditor
          params={p}
          ownerId={primitive.id}
          primitives={primitives}
          update={update}
        />
      );

    case "blend":
      return (
        <>
          <Select
            label="mode"
            value={p.mode}
            options={BLEND_MODES.map((m) => ({ value: m, label: m }))}
            onChange={(mode) => update({ ...p, mode })}
          />
          <InSelect
            label="in"
            value={p.in1}
            ownerId={primitive.id}
            primitives={primitives}
            onChange={(in1) => update({ ...p, in1 })}
          />
          <InSelect
            label="in2"
            value={p.in2}
            ownerId={primitive.id}
            primitives={primitives}
            onChange={(in2) => update({ ...p, in2 })}
          />
        </>
      );

    case "componentTransfer":
      return (
        <>
          <ChannelFunc label="R" fn={p.r} update={(r) => update({ ...p, r })} />
          <ChannelFunc label="G" fn={p.g} update={(g) => update({ ...p, g })} />
          <ChannelFunc label="B" fn={p.b} update={(b) => update({ ...p, b })} />
          <ChannelFunc label="A" fn={p.a} update={(a) => update({ ...p, a })} />
        </>
      );
  }
}

/* ---------- collapsible primitive block ---------- */

interface BlockProps {
  primitive: FilterPrimitive;
  index: number;
  count: number;
  primitives: FilterPrimitive[];
  onUpdate: (id: string, params: PrimitiveParams) => void;
  onAnim: (id: string, field: string, anim: ParamAnim | null) => void;
  onToggleBypass: (id: string) => void;
  onMove: (id: string, direction: -1 | 1) => void;
  onRemove: (id: string) => void;
}

function PrimitiveBlock({
  primitive,
  index,
  count,
  primitives,
  onUpdate,
  onAnim,
  onToggleBypass,
  onMove,
  onRemove,
}: BlockProps) {
  const [open, setOpen] = useState(true);

  return (
    <div
      className={`rounded-lg border border-line bg-surface transition-opacity ${
        primitive.bypass ? "opacity-50" : ""
      }`}
    >
      <div className="flex items-center gap-1 px-2 py-1.5">
        <button
          onClick={() => setOpen(!open)}
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 text-left"
        >
          <IconChevron
            className={`shrink-0 text-muted transition-transform ${open ? "" : "-rotate-90"}`}
          />
          <span className="font-mono text-[10px] text-muted">{index + 1}</span>
          <span className="truncate font-mono text-xs text-ink">
            {PRIMITIVE_LABELS[primitive.params.kind]}
          </span>
        </button>
        <button
          title="Move up"
          disabled={index === 0}
          onClick={() => onMove(primitive.id, -1)}
          className="rounded p-1 text-muted transition-colors hover:text-ink disabled:opacity-30"
        >
          <IconUp />
        </button>
        <button
          title="Move down"
          disabled={index === count - 1}
          onClick={() => onMove(primitive.id, 1)}
          className="rounded p-1 text-muted transition-colors hover:text-ink disabled:opacity-30"
        >
          <IconDown />
        </button>
        <button
          title={primitive.bypass ? "Enable" : "Bypass"}
          onClick={() => onToggleBypass(primitive.id)}
          className="rounded p-1 text-muted transition-colors hover:text-ink"
        >
          {primitive.bypass ? <IconEyeOff /> : <IconEye />}
        </button>
        <button
          title="Remove"
          onClick={() => onRemove(primitive.id)}
          className="rounded p-1 text-muted transition-colors hover:text-red-400"
        >
          <IconTrash />
        </button>
      </div>
      {open && (
        <div className="flex flex-col gap-2 border-t border-line px-3 py-2.5">
          <PrimitiveBody
            primitive={primitive}
            primitives={primitives}
            update={(params) => onUpdate(primitive.id, params)}
            setAnim={(field, anim) => onAnim(primitive.id, field, anim)}
          />
        </div>
      )}
    </div>
  );
}

/* ---------- panel ---------- */

export function ControlPanel({
  primitives,
  onUpdate,
  onAnim,
  onToggleBypass,
  onMove,
  onRemove,
  onAdd,
}: ControlPanelProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-medium tracking-wide text-muted uppercase">Pipeline</h2>
        <div className="relative">
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1 text-xs text-ink transition-colors hover:border-accent"
          >
            <IconPlus width={12} height={12} />
            Add primitive
          </button>
          {menuOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
              <div className="absolute right-0 z-20 mt-1 w-44 overflow-hidden rounded-lg border border-line bg-surface shadow-xl">
                {(Object.keys(PRIMITIVE_LABELS) as PrimitiveKind[]).map((kind) => (
                  <button
                    key={kind}
                    onClick={() => {
                      onAdd(kind);
                      setMenuOpen(false);
                    }}
                    className="block w-full px-3 py-1.5 text-left font-mono text-xs text-muted transition-colors hover:bg-surface2 hover:text-ink"
                  >
                    {PRIMITIVE_LABELS[kind]}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {primitives.length === 0 ? (
        <p className="rounded-lg border border-dashed border-line p-4 text-center text-xs text-muted">
          Pipeline is empty — add a primitive or pick a preset.
        </p>
      ) : (
        primitives.map((primitive, index) => (
          <PrimitiveBlock
            key={primitive.id}
            primitive={primitive}
            index={index}
            count={primitives.length}
            primitives={primitives}
            onUpdate={onUpdate}
            onAnim={onAnim}
            onToggleBypass={onToggleBypass}
            onMove={onMove}
            onRemove={onRemove}
          />
        ))
      )}
    </div>
  );
}
