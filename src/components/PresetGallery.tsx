import { useMemo } from "react";
import { IconWarning } from "./icons";
import { buildFilterMarkup } from "@/lib/buildFilter";
import { PRESETS, type Preset } from "@/lib/presets";

interface PresetGalleryProps {
  activePresetId: string | null;
  onSelect: (preset: Preset) => void;
}

function PresetCard({
  preset,
  active,
  onSelect,
}: {
  preset: Preset;
  active: boolean;
  onSelect: () => void;
}) {
  const filterId = `fl-mini-${preset.id}`;
  // live filter applied right in the card (static for perf)
  const markup = useMemo(
    () => buildFilterMarkup(preset.build(), { filterId, animateMode: "none" }),
    [preset, filterId],
  );

  return (
    <button
      onClick={onSelect}
      className={`group flex w-36 shrink-0 cursor-pointer flex-col gap-1.5 rounded-lg border bg-surface p-1.5 text-left transition-colors lg:w-full lg:flex-row lg:items-center lg:gap-2.5 ${
        active ? "border-accent" : "border-line hover:border-muted"
      }`}
    >
      <svg width="0" height="0" className="absolute" aria-hidden="true" dangerouslySetInnerHTML={{ __html: markup }} />
      <div className="flex h-16 w-full shrink-0 items-center justify-center overflow-hidden rounded-md bg-[#0b0b0d] lg:h-11 lg:w-14">
        <div style={{ filter: `url(#${filterId})` }}>
          <div className="flex items-center gap-1">
            <div className="h-3.5 w-3.5 rounded-full bg-indigo-400" />
            <div className="rounded bg-white px-1.5 py-0.5 text-[10px] font-bold text-zinc-900">
              Aa
            </div>
          </div>
        </div>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1">
          <span className="truncate text-xs font-medium text-ink">{preset.name}</span>
          {preset.safariWarning && (
            <span title="Limited Safari support" className="shrink-0 text-amber-400">
              <IconWarning width={11} height={11} />
            </span>
          )}
        </div>
        <p className="truncate text-[10px] text-muted">{preset.description}</p>
      </div>
    </button>
  );
}

export function PresetGallery({ activePresetId, onSelect }: PresetGalleryProps) {
  return (
    <aside className="flex w-full shrink-0 flex-col gap-2 lg:h-full lg:w-[360px] lg:min-h-0">
      <h2 className="shrink-0 text-xs font-medium tracking-wide text-muted uppercase">Presets</h2>
      <div className="fl-scroll flex gap-2 overflow-x-auto pb-1 lg:min-h-0 lg:flex-1 lg:flex-col lg:overflow-x-visible lg:overflow-y-auto lg:pb-0 lg:pr-1">
        {PRESETS.map((preset) => (
          <PresetCard
            key={preset.id}
            preset={preset}
            active={preset.id === activePresetId}
            onSelect={() => onSelect(preset)}
          />
        ))}
      </div>
    </aside>
  );
}
