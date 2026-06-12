import { useEffect, useMemo, useRef } from "react";
import { buildFilterMarkup, DEFAULT_FILTER_ID } from "@/lib/buildFilter";
import { sanitizeHtml } from "@/lib/sanitize";
import type { FilterState, PreviewTarget, SceneBackground } from "@/lib/types";

interface PreviewSceneProps {
  state: FilterState;
  onTarget: (target: PreviewTarget) => void;
  onBackground: (background: SceneBackground) => void;
  onCustomHtml: (html: string) => void;
}

const TARGETS: { value: PreviewTarget; label: string }[] = [
  { value: "heading", label: "Heading" },
  { value: "button", label: "Button" },
  { value: "card", label: "Card" },
  { value: "image", label: "Image" },
  { value: "custom", label: "Custom" },
];

const BACKGROUNDS: { value: SceneBackground; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "checkerboard", label: "Checker" },
];

export function PreviewScene({ state, onTarget, onBackground, onCustomHtml }: PreviewSceneProps) {
  const svgRef = useRef<SVGSVGElement>(null);

  // Safari/WebKit does not repaint elements referencing url(#id) when the
  // <filter> content changes under the same id — bump the id every rebuild
  // so the filter reference itself changes and forces re-resolution.
  const version = useRef(0);
  const { markup, filterId } = useMemo(() => {
    version.current += 1;
    const filterId = `${DEFAULT_FILTER_ID}-v${version.current}`;
    return {
      markup: buildFilterMarkup(state.primitives, { filterId, animateMode: "raf" }),
      filterId,
    };
  }, [state.primitives]);

  // rAF-driven animation (more reliable than SMIL, esp. in Safari):
  //  - feTurbulence baseFrequency breathing (legacy data-fl-anim)
  //  - generic per-parameter animations (data-fl-anims JSON payload)
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const turbNodes = svg.querySelectorAll<SVGElement>("feTurbulence[data-fl-anim]");
    const animNodes = svg.querySelectorAll<SVGElement>("[data-fl-anims]");
    if (turbNodes.length === 0 && animNodes.length === 0) return;

    type Spec = { a: string; f: number; t: number; d: number; e: string; p: number };
    const driven = Array.from(animNodes).map((n) => ({
      node: n,
      specs: JSON.parse(n.getAttribute("data-fl-anims") || "[]") as Spec[],
    }));

    const ease = (e: string, p: number): number => {
      switch (e) {
        case "sine":
          return 0.5 - 0.5 * Math.cos(Math.PI * p);
        case "ease-in":
          return p * p;
        case "ease-out":
          return 1 - (1 - p) * (1 - p);
        case "ease-in-out":
          return p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2;
        default:
          return p; // linear
      }
    };
    const fmt = (v: number) => String(Math.round(v * 10000) / 10000);

    let raf = 0;
    const tick = (now: number) => {
      if (turbNodes.length) {
        const phase = ((now % 10000) / 10000) * Math.PI * 2;
        const f = 1 + 0.25 * (1 - Math.cos(phase)); // oscillates 1 → 1.5 → 1 over 10s
        turbNodes.forEach((n) => {
          const [bx, by] = (n.getAttribute("data-fl-anim") ?? "0 0").split(" ").map(Number);
          n.setAttribute("baseFrequency", `${bx * f} ${by * f}`);
        });
      }
      for (const { node, specs } of driven) {
        for (const s of specs) {
          let p = ((now / 1000) % s.d) / s.d;
          if (s.p) p = p < 0.5 ? p * 2 : 2 - p * 2; // ping-pong
          node.setAttribute(s.a, fmt(s.f + (s.t - s.f) * ease(s.e, p)));
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [markup]);

  const safeCustomHtml = useMemo(
    () => (state.target === "custom" ? sanitizeHtml(state.customHtml) : ""),
    [state.target, state.customHtml],
  );

  const stageBg =
    state.background === "light"
      ? "bg-white"
      : state.background === "dark"
        ? "bg-[#0b0b0d]"
        : "fl-checker";

  const darkText = state.background === "dark";

  return (
    <section className="flex min-w-0 flex-1 flex-col gap-3 lg:min-h-0">
      {/* hidden filter definition, rebuilt from state */}
      <svg
        ref={svgRef}
        width="0"
        height="0"
        className="absolute"
        aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: markup }}
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex rounded-lg border border-line bg-surface p-0.5">
          {TARGETS.map((t) => (
            <button
              key={t.value}
              onClick={() => onTarget(t.value)}
              className={`rounded-md px-3 py-1 text-xs transition-colors ${
                state.target === t.value
                  ? "bg-surface2 font-medium text-ink"
                  : "text-muted hover:text-ink"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="flex rounded-lg border border-line bg-surface p-0.5">
          {BACKGROUNDS.map((b) => (
            <button
              key={b.value}
              onClick={() => onBackground(b.value)}
              className={`rounded-md px-3 py-1 text-xs transition-colors ${
                state.background === b.value
                  ? "bg-surface2 font-medium text-ink"
                  : "text-muted hover:text-ink"
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>
      </div>

      <div
        className={`flex min-h-[320px] flex-1 items-center justify-center overflow-hidden rounded-xl border border-line p-8 lg:min-h-0 ${stageBg}`}
      >
        {/* key forces WebKit (iOS) to recreate the node — it caches the filtered
            render and ignores both filter content and url(#id) changes otherwise */}
        <div key={filterId} style={{ filter: `url(#${filterId})` }}>
          {state.target === "button" && (
            <button className="cursor-pointer rounded-2xl bg-indigo-500 px-10 py-5 text-2xl font-semibold text-white shadow-lg">
              Get started
            </button>
          )}

          {state.target === "card" && (
            <div className="w-80 rounded-2xl bg-white p-6 shadow-xl">
              <h3 className="text-lg font-semibold text-zinc-900">Filters on real DOM</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                This card is plain HTML. The distortion you see is a native SVG filter —
                no WebGL, no canvas.
              </p>
              <button className="mt-4 cursor-pointer rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white">
                Learn more
              </button>
            </div>
          )}

          {state.target === "heading" && (
            <h1
              className={`max-w-3xl text-center font-bold leading-[1.05] tracking-tight ${
                darkText ? "text-white" : "text-zinc-900"
              }`}
              style={{ fontSize: "clamp(40px, 6.5vw, 72px)" }}
            >
              x.com/suffermill
            </h1>
          )}

          {state.target === "image" && (
            <div className="flex items-center gap-4">
              <img
                src="/photo-1.jpg"
                alt="Demo landscape"
                className="max-h-[320px] w-auto max-w-[45%] rounded-xl shadow-lg"
              />
              <img
                src="/photo-2.jpg"
                alt="Demo landscape"
                className="hidden max-h-[260px] w-auto max-w-[40%] rounded-xl shadow-lg sm:block"
              />
            </div>
          )}

          {state.target === "custom" && (
            <div dangerouslySetInnerHTML={{ __html: safeCustomHtml }} />
          )}
        </div>
      </div>

      {state.target === "custom" && (
        <textarea
          value={state.customHtml}
          onChange={(e) => onCustomHtml(e.target.value)}
          spellCheck={false}
          rows={5}
          placeholder="<div>Paste your HTML here…</div>"
          className="fl-scroll w-full resize-y rounded-xl border border-line bg-surface p-3 font-mono text-xs text-ink outline-none focus:border-accent"
        />
      )}
    </section>
  );
}
