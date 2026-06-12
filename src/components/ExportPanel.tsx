import { useMemo, useState } from "react";
import { IconCopy } from "./icons";
import { exportCss, exportReact, exportSvg } from "@/lib/exporters";
import type { FilterPrimitive } from "@/lib/types";

interface ExportPanelProps {
  primitives: FilterPrimitive[];
  onToast: (message: string) => void;
}

type Tab = "svg" | "css" | "react";

const TABS: { value: Tab; label: string }[] = [
  { value: "svg", label: "SVG filter" },
  { value: "css", label: "CSS" },
  { value: "react", label: "React" },
];

export function ExportPanel({ primitives, onToast }: ExportPanelProps) {
  const [tab, setTab] = useState<Tab>("svg");

  const code = useMemo(() => {
    switch (tab) {
      case "svg":
        return exportSvg(primitives);
      case "css":
        return exportCss(primitives);
      case "react":
        return exportReact(primitives);
    }
  }, [tab, primitives]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      onToast("Copied");
    } catch {
      onToast("Copy failed");
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <h2 className="text-xs font-medium tracking-wide text-muted uppercase">Export</h2>
      <div className="overflow-hidden rounded-lg border border-line bg-surface">
        <div className="flex items-center border-b border-line">
          {TABS.map((t) => (
            <button
              key={t.value}
              onClick={() => setTab(t.value)}
              className={`px-3 py-1.5 text-xs transition-colors ${
                tab === t.value
                  ? "bg-surface2 font-medium text-ink"
                  : "text-muted hover:text-ink"
              }`}
            >
              {t.label}
            </button>
          ))}
          <button
            onClick={copy}
            title="Copy to clipboard"
            className="ml-auto flex items-center gap-1.5 px-3 py-1.5 text-xs text-muted transition-colors hover:text-ink"
          >
            <IconCopy width={12} height={12} />
            Copy
          </button>
        </div>
        <pre className="fl-scroll max-h-72 overflow-auto p-3 font-mono text-[11px] leading-relaxed whitespace-pre text-ink">
          {code}
        </pre>
      </div>
    </div>
  );
}
