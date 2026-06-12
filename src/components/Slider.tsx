import { useEffect, useState } from "react";
import type { AnimEasing, ParamAnim } from "@/lib/types";

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  /** logarithmic slider scale (for frequencies) */
  log?: boolean;
  /** decimals shown in the number input */
  precision?: number;
  onChange: (value: number) => void;
  /** when present, exposes a per-parameter animation toggle + editor */
  anim?: ParamAnim;
  onAnim?: (anim: ParamAnim | null) => void;
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

const EASINGS: AnimEasing[] = ["linear", "sine", "ease-in", "ease-out", "ease-in-out"];

function PulseIcon() {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 12h4l3 8 4-16 3 8h4" />
    </svg>
  );
}

function AnimEditor({
  anim,
  onChange,
}: {
  anim: ParamAnim;
  onChange: (anim: ParamAnim) => void;
}) {
  const numField = (key: "from" | "to" | "dur") => (
    <input
      type="number"
      step="any"
      value={anim[key]}
      onChange={(e) => onChange({ ...anim, [key]: parseFloat(e.target.value) || 0 })}
      className="fl-num w-14 rounded border border-line bg-surface2 px-1 py-0.5 text-right font-mono text-[10px] text-ink outline-none focus:border-accent"
    />
  );

  return (
    <div className="flex flex-col gap-1.5 rounded border border-line p-1.5">
      <div className="flex items-center gap-1.5 text-[10px] text-muted">
        <span className="w-7">from</span>
        {numField("from")}
        <span className="w-4 text-center">to</span>
        {numField("to")}
      </div>
      <div className="flex items-center gap-1.5 text-[10px] text-muted">
        <span className="w-7">dur</span>
        {numField("dur")}
        <span>s</span>
        <select
          value={anim.easing}
          onChange={(e) => onChange({ ...anim, easing: e.target.value as AnimEasing })}
          className="min-w-0 flex-1 cursor-pointer rounded border border-line bg-surface2 px-1 py-0.5 font-mono text-[10px] text-ink outline-none focus:border-accent"
        >
          {EASINGS.map((e) => (
            <option key={e} value={e}>
              {e}
            </option>
          ))}
        </select>
      </div>
      <label className="flex cursor-pointer items-center gap-1.5 text-[10px] text-muted">
        <input
          type="checkbox"
          checked={anim.pingpong}
          onChange={(e) => onChange({ ...anim, pingpong: e.target.checked })}
          className="accent-(--c-accent)"
        />
        ping-pong
      </label>
    </div>
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  step,
  log = false,
  precision = 2,
  onChange,
  anim,
  onAnim,
}: SliderProps) {
  const [draft, setDraft] = useState<string | null>(null);

  // discard the typing draft when the value changes from outside
  useEffect(() => {
    setDraft(null);
  }, [value]);

  const sliderMin = log ? Math.log10(min) : min;
  const sliderMax = log ? Math.log10(max) : max;
  const sliderStep = log ? (sliderMax - sliderMin) / 200 : (step ?? (max - min) / 200);
  const sliderValue = log ? Math.log10(Math.max(value, min)) : value;

  const commitDraft = () => {
    if (draft === null) return;
    const parsed = parseFloat(draft);
    if (!Number.isNaN(parsed)) onChange(clamp(parsed, min, max));
    setDraft(null);
  };

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <span className="w-24 shrink-0 truncate text-[11px] text-muted" title={label}>
          {label}
        </span>
        <input
          type="range"
          className="fl-slider min-w-0 flex-1"
          min={sliderMin}
          max={sliderMax}
          step={sliderStep}
          value={sliderValue}
          onChange={(e) => {
            const v = parseFloat(e.target.value);
            onChange(log ? clamp(10 ** v, min, max) : v);
          }}
        />
        <input
          type="number"
          className="fl-num w-16 shrink-0 rounded border border-line bg-surface2 px-1.5 py-0.5 text-right font-mono text-[11px] text-ink outline-none focus:border-accent"
          value={draft ?? Number(value.toFixed(precision))}
          min={min}
          max={max}
          step={step ?? "any"}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commitDraft}
          onKeyDown={(e) => {
            if (e.key === "Enter") commitDraft();
          }}
        />
        {onAnim && (
          <button
            title={anim ? "Disable animation" : "Animate this parameter"}
            onClick={() =>
              onAnim(
                anim
                  ? null
                  : {
                      from: value,
                      to: clamp(value + (max - min) * 0.3, min, max),
                      dur: 2,
                      easing: "sine",
                      pingpong: true,
                    },
              )
            }
            className={`shrink-0 rounded border p-1 transition-colors ${
              anim
                ? "border-accent text-accent"
                : "border-line text-muted hover:border-accent hover:text-ink"
            }`}
          >
            <PulseIcon />
          </button>
        )}
      </div>
      {anim && onAnim && <AnimEditor anim={anim} onChange={onAnim} />}
    </div>
  );
}

interface SelectProps<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

export function Select<T extends string>({ label, value, options, onChange }: SelectProps<T>) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-24 shrink-0 truncate text-[11px] text-muted" title={label}>
        {label}
      </span>
      <select
        className="min-w-0 flex-1 cursor-pointer rounded border border-line bg-surface2 px-1.5 py-1 font-mono text-[11px] text-ink outline-none focus:border-accent"
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}
