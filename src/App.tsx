import { useCallback, useEffect, useRef, useState } from "react";
import { ControlPanel } from "./components/ControlPanel";
import { ExportPanel } from "./components/ExportPanel";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { PresetGallery } from "./components/PresetGallery";
import { PreviewScene } from "./components/PreviewScene";
import { PRESETS, type Preset } from "./lib/presets";
import { randomizePipeline } from "./lib/randomize";
import { decodeState, encodeState } from "./lib/serialize";
import type {
  FilterPrimitive,
  FilterState,
  ParamAnim,
  PreviewTarget,
  PrimitiveKind,
  PrimitiveParams,
  SceneBackground,
} from "./lib/types";
import { createPrimitive } from "./lib/types";

const DEFAULT_CUSTOM_HTML = `<div style="display:flex;gap:14px;align-items:center">
  <div style="width:72px;height:72px;border-radius:50%;background:#6366f1"></div>
  <div style="width:72px;height:72px;border-radius:50%;background:#ec4899"></div>
  <div style="width:72px;height:72px;border-radius:16px;background:#22d3ee"></div>
</div>`;

function initialState(): { state: FilterState; presetId: string | null } {
  return {
    state: {
      primitives: PRESETS[0].build(),
      target: "heading",
      background: "dark",
      customHtml: DEFAULT_CUSTOM_HTML,
    },
    presetId: PRESETS[0].id,
  };
}

export default function App() {
  const [initial] = useState(initialState);
  const [state, setState] = useState<FilterState>(initial.state);
  const [activePresetId, setActivePresetId] = useState<string | null>(initial.presetId);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    document.documentElement.classList.toggle("light", theme === "light");
  }, [theme]);

  // restore state from a share link (?s=…) — decoding is async (deflate)
  useEffect(() => {
    const encoded = new URLSearchParams(window.location.search).get("s");
    if (!encoded) return;
    void decodeState(encoded).then((restored) => {
      if (!restored) return;
      if (!restored.customHtml) restored.customHtml = DEFAULT_CUSTOM_HTML;
      setState(restored);
      setActivePresetId(null);
    });
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 1800);
  }, []);

  /* --- pipeline mutations (manual edits drop the active preset highlight) --- */

  const setPrimitives = (
    fn: (prev: FilterPrimitive[]) => FilterPrimitive[],
    keepPreset = false,
  ) => {
    setState((s) => ({ ...s, primitives: fn(s.primitives) }));
    if (!keepPreset) setActivePresetId(null);
  };

  const handleUpdate = (id: string, params: PrimitiveParams) =>
    setPrimitives((prev) => prev.map((p) => (p.id === id ? { ...p, params } : p)));

  const handleAnim = (id: string, field: string, anim: ParamAnim | null) =>
    setPrimitives((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const next = { ...(p.anim ?? {}) };
        if (anim) next[field] = anim;
        else delete next[field];
        return { ...p, anim: Object.keys(next).length ? next : undefined };
      }),
    );

  const handleToggleBypass = (id: string) =>
    setPrimitives((prev) => prev.map((p) => (p.id === id ? { ...p, bypass: !p.bypass } : p)));

  const handleMove = (id: string, direction: -1 | 1) =>
    setPrimitives((prev) => {
      const index = prev.findIndex((p) => p.id === id);
      const target = index + direction;
      if (index === -1 || target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });

  const handleRemove = (id: string) =>
    setPrimitives((prev) => prev.filter((p) => p.id !== id));

  const handleAdd = (kind: PrimitiveKind) =>
    setPrimitives((prev) => [...prev, createPrimitive(kind)]);

  const handlePreset = (preset: Preset) => {
    setPrimitives(() => preset.build(), true);
    setActivePresetId(preset.id);
  };

  const handleRandomize = () => {
    setPrimitives(() => randomizePipeline());
  };

  const handleShare = async () => {
    const url = new URL(window.location.href);
    url.searchParams.set("s", await encodeState(state));
    window.history.replaceState(null, "", url);
    try {
      await navigator.clipboard.writeText(url.toString());
      showToast("Link copied");
    } catch {
      showToast("Copy failed");
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-bg font-sans text-ink lg:h-screen lg:min-h-0 lg:overflow-hidden">
      <Header
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
        onRandomize={handleRandomize}
        onShare={handleShare}
      />

      <main className="flex flex-1 flex-col gap-5 px-4 pt-10 pb-6 sm:px-6 lg:min-h-0 lg:flex-row lg:overflow-hidden">
        <PresetGallery activePresetId={activePresetId} onSelect={handlePreset} />

        <PreviewScene
          state={state}
          onTarget={(target: PreviewTarget) => setState((s) => ({ ...s, target }))}
          onBackground={(background: SceneBackground) =>
            setState((s) => ({ ...s, background }))
          }
          onCustomHtml={(customHtml) => setState((s) => ({ ...s, customHtml }))}
        />
        <aside className="fl-scroll flex w-full shrink-0 flex-col gap-5 lg:h-full lg:w-[360px] lg:min-h-0 lg:overflow-y-auto lg:pr-1">
          <ControlPanel
            primitives={state.primitives}
            onUpdate={handleUpdate}
            onAnim={handleAnim}
            onToggleBypass={handleToggleBypass}
            onMove={handleMove}
            onRemove={handleRemove}
            onAdd={handleAdd}
          />
          <ExportPanel primitives={state.primitives} onToast={showToast} />
        </aside>
      </main>

      <Footer />

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-ink px-4 py-2 text-xs font-medium text-bg shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
