# FilterLab — SVG filter sandbox

A one-page playground for designing **native SVG filters** visually. Pick a preset,
tweak `feTurbulence`, `feDisplacementMap`, `feColorMatrix` & co with sliders, watch
the effect applied to **real HTML elements** live — then copy ready-to-paste
SVG / CSS / React code in one click.

No WebGL, no canvas — every effect is a plain SVG `<filter>`.

![FilterLab screenshot](docs/screenshot.png)

## Features

- **8 presets** — Liquid glass, Gooey, Paper cutout, VHS glitch, Watercolor bleed, Frosted, Heat haze, Ink spread — each with a live mini-preview rendered by the actual filter
- **Visual pipeline editor** — reorder, bypass and delete primitives; every parameter has a thin slider + numeric input (log-scale for frequencies)
- **Real-DOM preview** — apply the filter to a button, a card, a 72px heading, photos, or your own sanitized HTML; light / dark / checkerboard stage backgrounds
- **Export** — SVG filter, CSS snippet, or a React `<FilterDef/>` component; preview and export are built from the same `buildFilterMarkup()` — what you see is what you copy
- **Share** — the whole state is serialized to a compact `?s=` base64url param; one click copies a link that restores your exact setup
- **Randomize** — generates a random but always meaningful pipeline from curated templates
- **Animate** — toggle on `feTurbulence` drives `baseFrequency` via rAF in the preview and emits a declarative `<animate>` in exported code

Presets that rely on displacement + animated `baseFrequency` show a ⚠ badge —
Safari has known quirks there.

## Stack

Vite · React 19 · TypeScript · Tailwind CSS v4. No UI libraries, no effect dependencies.

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
```

## Build & deploy

```bash
npm run build    # static output in dist/
```

The build is a single static artifact (relative base path), so it deploys anywhere:

- **Vercel** — import the repo, framework preset "Vite", output dir `dist`
- **GitHub Pages** — publish the `dist` folder (e.g. `npx gh-pages -d dist`)

## License

Demo photos from [picsum.photos](https://picsum.photos). Code — MIT.
