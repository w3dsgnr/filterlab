import { buildFilterMarkup, buildSvgMarkup, DEFAULT_FILTER_ID } from "./buildFilter";
import type { FilterPrimitive } from "./types";

const ID = DEFAULT_FILTER_ID;

export function exportSvg(primitives: FilterPrimitive[]): string {
  const svg = buildSvgMarkup(primitives, { animateMode: "smil" });
  return `<!-- Paste once anywhere in your HTML, then apply: style="filter: url(#${ID})" -->\n${svg}`;
}

export function exportCss(primitives: FilterPrimitive[]): string {
  const svg = buildSvgMarkup(primitives, { animateMode: "smil" });
  return `/* 1. Add the rule */\n.fx {\n  filter: url(#${ID});\n}\n\n/* 2. Inline this SVG once in your page */\n${svg}`;
}

export function exportReact(primitives: FilterPrimitive[]): string {
  const filter = buildFilterMarkup(primitives, { animateMode: "smil" })
    // JSX requires camelCase for hyphenated SVG attributes
    .replace(/flood-color=/g, "floodColor=")
    .replace(/flood-opacity=/g, "floodOpacity=")
    .replace(/color-interpolation-filters=/g, "colorInterpolationFilters=")
    .split("\n")
    .map((l) => `      ${l}`)
    .join("\n");

  return `export function FilterDef() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
${filter}
    </svg>
  );
}

/* Usage:
  <FilterDef />
  <div style={{ filter: "url(#${ID})" }}>Your content</div>
*/`;
}
