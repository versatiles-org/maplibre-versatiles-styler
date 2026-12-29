[![NPM version](https://img.shields.io/npm/v/maplibre-versatiles-styler)](https://www.npmjs.com/package/maplibre-versatiles-styler)
[![NPM downloads](https://img.shields.io/npm/dt/maplibre-versatiles-styler?label=npm%20downloads)](https://www.npmjs.com/package/maplibre-versatiles-styler)
[![GitHub downloads](https://img.shields.io/github/downloads/versatiles-org/maplibre-versatiles-styler/total?label=github%20downloads)](https://github.com/versatiles-org/maplibre-versatiles-styler/releases/latest)
[![Code coverage](https://codecov.io/gh/versatiles-org/maplibre-versatiles-styler/branch/main/graph/badge.svg?token=UnrhAAITs8)](https://codecov.io/gh/versatiles-org/maplibre-versatiles-styler)
[![CI status](https://img.shields.io/github/actions/workflow/status/versatiles-org/maplibre-versatiles-styler/ci.yml)](https://github.com/versatiles-org/maplibre-versatiles-styler/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)

# MapLibre VersaTiles Styler

A lightweight MapLibre GL JS control that allows users to explore and modify **VersaTiles map styles** directly inside the map.
It provides a sidebar that edits every option of [`@versatiles/style`](https://github.com/versatiles-org/versatiles-style) v6 — themes, colors, fonts, layers, terrain, sky and more — and exports the result as a `style.json` or as code.
Perfect for data journalism, demos, prototyping, or interactive style exploration.

---

## Features

- Interactive styling UI directly inside MapLibre
- Ten vector themes — `colorful`, `natural`, `muted`, `gray`, `toner`, each with a `-dark` variant — fourteen lookalike themes whose colors resemble other well-known maps, and satellite imagery, all in a theme picker that shows each one as a small map in its own colors
- Sections grouped the way a style is made: style, content, appearance, scene, setup
- Show, hide or fade every layer group; 3D buildings; land cover
- Borders and paths as lines: solid, dashed in the style's own pattern or in one of your own, and wider or narrower
- Colors: global adjustments (hue, saturation, brightness, contrast, gamma, tint, blend) and every individual color, grouped by feature — with a color picker (RGB, HSL, hex, transparency) that updates the map while you drag
- Labels in any language of the tileset, or in the browser's language; tilt of line labels
- Label style for all labels, a group or a topic (places, streets, water, …): font, size, spacing, capitalization, letter spacing, line height, wrap width and halo — with a font picker that previews each family, filters by writing system and warns when a font lacks the letters of the label language
- Icon size and spacing
- Inspector: click a feature on the map to see which style layer drew it, which layer group and label
  topic it belongs to, and which color it was painted with — and change that color or hide the group
  right there
- Terrain and hillshade, projection (globe, Mercator), sky and light
- Satellite: imagery adjustments and a fully configurable vector overlay (theme, colors, labels, icons, layers)
- The whole configuration is kept in the URL hash, so a styled map can be shared as a link
- Export dialog with a preview and syntax highlighting: `style.json` (readable or minified) and the
  `@versatiles/style` code for an npm project or a plain HTML page
- Import dialog: paste or drop a styler link, a `style.json`, its address, or an options object —
  warnings are shown before anything is applied
- Panel header with Reset all (undoable)
- Switching the base style keeps your changes: labels, layers, terrain and the like follow to the next style, and each style's colors come back with it
- Optional quick-style bar (`quickStyles`): the closed styler as one-click buttons for light, dark and satellite, or styles of your choice
- Dark controls on dark themes and satellite: the panel, the pickers, MapLibre's controls and every control that opts in (see [Dark mode](#dark-mode))
- Works as a standard MapLibre control (`map.addControl`)
- CSS is injected automatically — no separate stylesheet needed
- Written in TypeScript, bundled with Vite

Requires MapLibre GL JS 5.0.0 or later, and is developed and tested against version 6. Before 5.5.0 the
hillshade follows the light's direction but not its altitude.

---

## Usage

### ES module (recommended)

```bash
npm install maplibre-versatiles-styler
```

```js
import * as maplibregl from 'maplibre-gl';
import VersaTilesStylerControl from 'maplibre-versatiles-styler';

const map = new maplibregl.Map({
  container: 'map',
});

map.addControl(new VersaTilesStylerControl({ open: true }));
```

### UMD / script tag

```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>MapLibre VersaTiles Styler Demo</title>

  <!-- MapLibre: version 6 ships as an ES module only, so it is imported below -->
  <link href="https://unpkg.com/maplibre-gl/dist/maplibre-gl.css" rel="stylesheet" />

  <!-- VersaTiles Styler -->
  <script src="https://unpkg.com/maplibre-versatiles-styler" defer></script>

  <style>
    body, html { margin: 0; padding: 0; height: 100%; }
    #map { width: 100%; height: 100%; }
  </style>
</head>

<body>
  <div id="map"></div>
  <script type="module">
    import * as maplibregl from "https://unpkg.com/maplibre-gl/dist/maplibre-gl.mjs";

    window.addEventListener("DOMContentLoaded", () => {
      const map = new maplibregl.Map({
        container: "map",
      });

      map.addControl(
        new VersaTilesStylerControl({ open: true }),
        "top-left"
      );
    });
  </script>
</body>
</html>
```

When using the UMD build, the control is available as the global `VersaTilesStylerControl`.

---

## Options

The `VersaTilesStylerControl` constructor accepts an optional config object:

| Option            | Type       | Default                  | Description                                                                                                |
| ----------------- | ---------- | ------------------------ | ---------------------------------------------------------------------------------------------------------- |
| `origin`          | `string`   | `window.location.origin` | Base URL of the VersaTiles server. Can also be changed in the sidebar.                                     |
| `sources`         | `object`   | –                        | TileJSON addresses of tilesets under other names: `{ vector, satellite, elevation, landcover, contours, bathymetry }` |
| `externalSources` | `boolean`  | `false`                  | Offer tiles of other providers in the sidebar: OpenFreeMap, Protomaps and custom addresses                 |
| `addProtocol`     | `function` | –                        | MapLibre's `addProtocol`. With it, `externalSources` also offers tiles from PMTiles archives               |
| `open`            | `boolean`  | `false`                  | Whether the sidebar is open initially, unless the URL hash says otherwise                                  |
| `quickStyles`     | `boolean \| string[]` | `false`      | Show the closed styler as a bar of base styles and a button for the sidebar. `true` offers `colorful`, `colorful-dark` and `satellite`; a list names the styles |
| `darkControls`    | `boolean`  | `true`                   | Let the controls follow the map's colors: see [Dark mode](#dark-mode). `false` leaves them to the page |
| `hash`            | `boolean`  | `true`                   | Keep the map view, the style, its options and other tile sources in the URL hash fragment                  |

---

## Dark mode

A dark style or satellite needs dark controls on top of it: white buttons glare on a dark map. But a control that wasn't made for it turns unreadable when its colors are switched from outside, so each control decides for itself. The convention the VersaTiles libraries follow, which we also propose for MapLibre, is described in full, with how each VersaTiles control follows it, in [versatiles-frontend](https://github.com/versatiles-org/versatiles-frontend/blob/main/docs/color-scheme.md). In short:

1. **Whoever picks the map style marks the map container with `data-color-scheme`**: `dark` for a dark style or satellite, `light` otherwise. The attribute changes nothing by itself. The styler sets it, unless `darkControls` is `false`.
2. **A control that follows the scheme opts in with the class `maplibregl-ctrl-scheme-aware`.** It then gets the map's [`color-scheme`](https://developer.mozilla.org/docs/Web/CSS/color-scheme) on its own element, which turns its form fields and scrollbars, and a background and text color that follow it. Its buttons take the text color, and so do icons drawn in `currentColor`:

   ```js
   container.className = 'maplibregl-ctrl maplibregl-ctrl-group maplibregl-ctrl-scheme-aware';
   ```

   A control that colors itself uses [`light-dark()`](https://developer.mozilla.org/docs/Web/CSS/color_value/light-dark), which resolves by that `color-scheme`:

   ```css
   .my-control-panel {
     background: light-dark(#fff, #161b22);
     color: light-dark(#333, #e4e9ef);
   }
   ```

   A control without the class stays exactly as it is drawn, and so does every control on a map without the attribute, even on a dark page.
3. **The colors are variables**, which a page may set anywhere, e.g. on `:root`, to give all controls that follow the scheme its own colors. Each one is a `light-dark()` pair:

   | Variable                  | Default                                              |
   | ------------------------- | ---------------------------------------------------- |
   | `--maplibregl-ctrl-bg`    | `light-dark(#fff, #161b22)`                          |
   | `--maplibregl-ctrl-fg`    | `light-dark(#333, #e4e9ef)`                          |
   | `--maplibregl-ctrl-line`  | `light-dark(#ddd, #2a313b)`                          |
   | `--maplibregl-ctrl-hover` | `light-dark(rgb(0 0 0 / 5%), rgb(255 255 255 / 8%))` |

4. **`prefers-color-scheme` is for the page around the map.** It is the visitor's system setting, and cannot say whether the map is dark.

Why not `color-scheme` on the map container itself: it would reach every control inside, including those that never asked. Buttons would get light text, so icons drawn in `currentColor` vanish on a white group, and unstyled form fields would turn dark inside white panels.

Until MapLibre has this convention, the styler provides it: the rules for `maplibregl-ctrl-scheme-aware`, and for MapLibre's own controls, whose icons it inverts, together with the attribution and the scale. They need a browser with `light-dark()` (2024 or later); older browsers keep the controls light. A dialog attached outside the map container, e.g. to `<body>`, does not get the scheme: its control reads `data-color-scheme` from the container and sets `color-scheme` on the dialog itself.

---

## Server requirements

By default the styler reads everything from the `origin`. Each of these is optional — what is missing is left out of the sidebar:

| Path                                     | Used for                                                                 |
| ---------------------------------------- | ------------------------------------------------------------------------ |
| `/tiles/osm-vector/tiles.json`           | The vector themes and the satellite overlay; languages                   |
| `/tiles/landcover-vector/tiles.json`     | Land cover under the Shortbread themes, unless the vector tiles carry it |
| `/tiles/satellite-raster/tiles.json`     | The satellite style                                                      |
| `/tiles/elevation-raster/tiles.json`     | Terrain and hillshade                                                    |
| `/tiles/contour-vector/tiles.json`       | Contour lines on the Shortbread themes, unless the vector tiles carry them, and on satellite |
| `/tiles/bathymetry-vector/tiles.json`    | Water depths on the Shortbread themes, unless the vector tiles carry them |
| `/tiles/index.json`                      | The names of the tilesets, for a server that has them under other names  |
| `/assets/glyphs/{fontstack}/{range}.pbf` | Label fonts                                                              |
| `/assets/glyphs/font_families.json`      | The font lists; without it, fonts are entered as glyph names             |
| `/assets/sprites/base`                   | Icons                                                                    |

The six TileJSON files and the list of tilesets are loaded in parallel when the control is added, and the style is set once they are in.

A name in the list counts as a tileset with or without its format, in the plural or not, and with a version after a dot: `osm`, `osm-vector`, `osm-vectors` and `osm-vector.20251201` are all the vector tiles. Of several, the default name above is taken, else the last in sort order, which is the newest version. Tilesets named in `sources` are taken as they are.

### Tile schemas

The vector tiles may be in the [Shortbread](https://shortbread-tiles.org/), the OpenMapTiles or the Protomaps schema. The styler reads the schema from the layers the TileJSON lists and builds the style with the matching function of `@versatiles/style` (`osm`, `omt` or `protomaps`). The options are the same for all three. Two things depend on the schema:

- The overlay of the satellite style is drawn from Shortbread tiles only.
- The code snippet for a plain HTML page exists for Shortbread tiles only.

A server that has its vector tileset under another name than `osm` names it in `sources`. A path is resolved against the `origin`:

```js
new VersaTilesStylerControl({
  sources: { vector: '/tiles/planet/tiles.json' },
});
```

### Tiles of other providers

With `externalSources: true` the sidebar offers a choice of provider:

| Provider    | Vector tiles                                   | Elevation            | Satellite |
| ----------- | ---------------------------------------------- | -------------------- | --------- |
| VersaTiles  | The server at `origin`                         | The server's own     | The server's own |
| OpenFreeMap | `tiles.openfreemap.org` (OpenMapTiles)         | None, or Mapterhorn  | –         |
| Protomaps   | A PMTiles archive (Protomaps), with an address | None, or Mapterhorn  | –         |
| Custom      | Any TileJSON or PMTiles address                | Any TileJSON address | Any TileJSON or PMTiles address |

Fonts and icons always come from a VersaTiles server: `tiles.versatiles.org` for OpenFreeMap and Protomaps, and the one named under "Fonts & icons" for custom sources.

A PMTiles archive is read through MapLibre's `pmtiles` protocol, which only the page can register. Pass MapLibre's `addProtocol` and the styler registers it; without it, Protomaps is not offered:

```js
new VersaTilesStylerControl({
  externalSources: true,
  addProtocol: maplibregl.addProtocol,
});
```

A style exported with a PMTiles source needs the same protocol in the page that uses it.

Without `externalSources`, the styler only ever loads tiles from its VersaTiles server, and ignores other sources named in a link.

---

## Export and import

**Export** is the button in the panel header. It opens a dialog with two tabs:

| Tab          | What it gives you                                                                                  |
| ------------ | -------------------------------------------------------------------------------------------------- |
| `style.json` | The finished style as a file, readable or minified. Sources are inlined, so it needs nothing else. |
| Code         | The `@versatiles/style` snippet that builds this style — for an npm project, or a plain HTML page. |

An exported `style.json` records the options it was built from under `metadata["versatiles:options"]`,
so importing the file again restores those settings exactly rather than approximating them.

**Import** is in the sidebar's *Setup* group. It takes, and tells apart on its own:

- a styler link — the page URL, whose hash carries the whole configuration, or just the `#…` part of it,
- a `style.json` — pasted, dropped as a file, or as a URL,
- a `@versatiles/style` options object, e.g. `{"theme": "gray", "text": {"scale": 1.5}}`.

A style this styler wrote comes back exactly. Any other MapLibre style — built for Mapbox,
OpenMapTiles, Protomaps or Shortbread tiles — is reconstructed by `@versatiles/style/migrate`, which works out what the
style draws and finds the closest options. That is a close copy rather than the original, and whatever
could not be carried over is listed before you apply it. Nothing is applied until you press **Apply**.

Options that are not valid are refused with the library's own explanation, which names the offending key,
lists the keys valid in its place, and translates v5 names into their v6 replacements.

---

## URL hash

With `hash: true` the styler keeps its state in the URL:

```
#map=<zoom>/<lat>/<lng>[/<bearing>/<pitch>]&panel=<open or closed>&style=<theme or satellite>&config=<options>
```

`config` is the base64url-encoded JSON of the options that differ from the theme's defaults — the same
options `@versatiles/style` takes, e.g. `{"layers":{"labels":false}}`.

`panel` says whether the sidebar is open; it appears only when it differs from the `open` option, so a
link shows the sidebar as it was left.

---

## Upgrading from 2.x

The styler asks for the tilesets under the names VersaTiles servers now use: `osm-vector`, `satellite-raster`,
`elevation-raster` and `landcover-vector` (before: `osm`, `satellite`, `elevation`, `landcover-vectors`).
A server that still has the old names and lists them in `/tiles/index.json` keeps working. One without that list
needs them in `sources`:

```js
new VersaTilesStylerControl({
	sources: {
		vector: '/tiles/osm/tiles.json',
		satellite: '/tiles/satellite/tiles.json',
		elevation: '/tiles/elevation/tiles.json',
		landcover: '/tiles/landcover-vectors/tiles.json',
	},
});
```

## Upgrading from 1.x

Version 2 is built on `@versatiles/style` v6:

- The v5 styles `eclipse`, `graybeard`, `neutrino` and `shadow` are replaced by themes. Links that use them
  open the closest theme (`colorful-dark`, `gray`, `muted`, `gray-dark`).
- Options stored in older links use v5 option names; they are ignored and the theme's defaults are shown.
  Pasting such options into **Import** explains each renamed key instead of ignoring it.
- The copied code uses the v6 API: `await inlineSources(osm({ theme, … }))`.
- Export moved from a dropdown in the header into a dialog, and gained an import counterpart.

## Development

`src/lib` is grouped by topic: `style/` builds the style from the options, `options/` holds the models
the sidebar sections edit, `fonts/` everything about faces and glyphs, `transfer/` a style in and out
(import, export, the URL hash), `browser/` the adapters to the page and the map, and `components/` the
Svelte UI. `control.ts` is what `src/index.ts` exports, and the only entry point.

### Bundle Composition

<!--- This chapter is generated automatically --->

[![Bundle composition](assets/bundle-treemap.svg)](assets/bundle-treemap.svg?raw=true)

Sized by the bundle's own source map: **655.7 KB** raw, **160.2 KB** gzipped, across 178 modules.

### Dependency Graph

<!--- This chapter is generated automatically --->

[![Dependency graph](assets/dependency-graph.svg)](assets/dependency-graph.svg?raw=true)
