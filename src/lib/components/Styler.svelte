<script lang="ts">
	import type { Map as MLGLMap, MapMouseEvent, StyleSpecification } from 'maplibre-gl';
	import { osm } from '@versatiles/style';
	import type { Palette, ResolvedColors } from '@versatiles/style';
	import type { VersaTilesStylerConfig } from '../types';
	import {
		PALETTES,
		DEFAULT_STYLE_KEY,
		bathymetryAvailable,
		contoursAvailable,
		editOverlayColor,
		editVectorColor,
		vectorDefaults,
		satelliteDefaults,
		vectorStateFromConfig,
		satelliteStateFromConfig,
		buildVectorStyle,
		buildSatelliteStyle,
		codeTargets,
		configChangeCount,
		containerBackground,
		inspectSources,
		isDarkStyle,
		landcoverAvailable,
		minimalConfig,
		overlaySupported,
		overlayDefaults,
		probeSatelliteState,
		probeVectorState,
		quickStyleKeys,
		styleCode,
		styleForExport,
		type StyleKey,
		type StyleSources,
		type VectorState,
		type SatelliteState,
	} from '../style/config';
	import type { ImportResult } from '../transfer/import';
	import {
		colorIndex,
		describeFeatures,
		groupIndex,
		type InspectResult,
		type RenderedFeature,
	} from '../style/inspect';
	import {
		fetchTilesetIndex,
		loadSources,
		openFreeMapSources,
		parseSources,
		serializeSources,
		protomapsSources,
		vectorSchema,
		versatilesSources,
		type ChosenSources,
		type LoadedTileJSON,
		type Provider,
		type SourceConfig,
		type SourceUrls,
		type VectorSchema,
	} from '../style/sources';
	import { registerPMTiles } from '../style/pmtiles';
	import { languageOptions } from '../options/languages';
	import { onDestroy, tick, untrack } from 'svelte';
	import { decodeConfig, encodeConfig, HashManager } from '../transfer/hash';
	import { provideFontPickerState } from './state/font_picker.svelte';
	import { provideColorPickerState } from './state/color_picker.svelte';
	import { labelTexts } from '../browser/map_labels';
	import { setStyleOptions, styleForEditing, type RenderedStyle } from '../style/update';
	import { enterStyle, leaveStyle, noCarriedChanges, type CarriedChanges } from '../style/carry';
	import SidebarSection from './SidebarSection.svelte';
	import VectorStylePanel from './VectorStylePanel.svelte';
	import SatelliteStylePanel from './SatelliteStylePanel.svelte';
	import ThemeSelect from './ThemeSelect.svelte';
	import QuickStyleBar from './QuickStyleBar.svelte';
	import ExportDialog from './ExportDialog.svelte';
	import SourceOptions from './sections/SourceOptions.svelte';
	import InspectPopup from './InspectPopup.svelte';
	import ImportDialog from './ImportDialog.svelte';

	let { map, config }: { map: MLGLMap; config: VersaTilesStylerConfig } = $props();
	// The font pickers of this styler share their script filter and copied font, and read the map's labels.
	const fontPicker = provideFontPickerState();
	fontPicker.labelTexts = (layerIds) => labelTexts(map, layerIds);
	// The color pickers share their channel tab.
	provideColorPickerState();
	/** The tilesets each VersaTiles server lists, by origin, once its list is in. */
	const listed: Record<string, SourceUrls> = {};
	/** The lists of tilesets asked for, by origin: each server is asked once. */
	const lists: Record<string, Promise<SourceUrls>> = {};
	function tilesetList(origin: string): Promise<SourceUrls> {
		return (lists[origin] ??= fetchTilesetIndex(origin).then((urls) => (listed[origin] = urls)));
	}

	/**
	 * The sources of a VersaTiles server, with the tilesets it lists under other names, once that list is
	 * in, and those the page says it has, which win.
	 */
	function ownServer(origin: string): SourceConfig {
		// A tileset the page names as `undefined` is one it does not name.
		const named = Object.entries(config.sources ?? {}).filter(([, url]) => url !== undefined);
		return versatilesSources(origin, { ...listed[origin], ...Object.fromEntries(named) });
	}

	// Where the tiles and the assets come from: a VersaTiles server, which provides all of them.
	let sourceConfig = $state.raw<SourceConfig>(
		untrack(() => ownServer(config.origin ?? window.location.origin))
	);
	// Which provider's sources these are. It is a choice, not a reading of the config: a custom set of
	// sources may be the same as a provider's.
	let provider = $state<Provider>('versatiles');
	/** The sources each provider was left with, to come back to. */
	const leftSources: Partial<Record<Provider, SourceConfig>> = {};

	// A PMTiles archive is read through a protocol, which only the page can register with MapLibre.
	const pmtiles = untrack(() => config.addProtocol);
	if (pmtiles) registerPMTiles(pmtiles);

	const PROVIDERS: { value: Provider; label: string }[] = untrack(() =>
		config.externalSources
			? [
					{ value: 'versatiles', label: 'VersaTiles' },
					{ value: 'openfreemap', label: 'OpenFreeMap' },
					...(pmtiles ? [{ value: 'protomaps' as const, label: 'Protomaps' }] : []),
					{ value: 'custom', label: 'Custom' },
				]
			: [{ value: 'versatiles', label: 'VersaTiles' }]
	);

	let sourcesLabel = $derived.by(() => {
		if (provider !== 'versatiles') {
			return PROVIDERS.find((option) => option.value === provider)?.label ?? provider;
		}
		try {
			return new URL(sourceConfig.assets).host;
		} catch {
			return sourceConfig.assets;
		}
	});

	/** The sources a provider starts with. Custom sources start as the ones in use, to be changed. */
	function providerSources(next: Provider): SourceConfig {
		if (next === 'openfreemap') return openFreeMapSources();
		if (next === 'protomaps') return protomapsSources();
		if (next === 'custom') return sourceConfig;
		return ownServer(config.origin ?? window.location.origin);
	}

	function setProvider(next: Provider) {
		leftSources[provider] = sourceConfig;
		provider = next;
		setSourceConfig(leftSources[next] ?? providerSources(next));
	}
	let paneOpen = $state(untrack(() => config.open ?? false));

	// ── Sources ──────────────────────────────────────────────────────────────────
	// All TileJSONs load in parallel. `undefined` while loading, `null` when the
	// source is not available.

	// A VersaTiles server's sources settle once its list of tilesets is in.
	let sources = $derived.by(() => {
		if (provider !== 'versatiles') return loadSources(sourceConfig);
		const origin = sourceConfig.assets;
		return loadSources(
			sourceConfig,
			tilesetList(origin).then(() => ownServer(origin))
		);
	});

	// A VersaTiles server may list its tilesets under other names. The default names load meanwhile, so
	// a server that has them waits for nothing; one that has others moves to those once its list is in.
	// Its fonts stay the same.
	$effect(() => {
		if (provider !== 'versatiles') return;
		const origin = sourceConfig.assets;
		let outdated = false;
		void tilesetList(origin).then(() => {
			const next = ownServer(origin);
			if (!outdated && JSON.stringify(next) !== JSON.stringify(sourceConfig)) sourceConfig = next;
		});
		return () => (outdated = true);
	});
	let vectorTileJSON = $state<LoadedTileJSON | undefined>();
	let satelliteTileJSON = $state<LoadedTileJSON | undefined>();
	let elevationTileJSON = $state<LoadedTileJSON | undefined>();
	let landcoverTileJSON = $state<LoadedTileJSON | undefined>();
	let contoursTileJSON = $state<LoadedTileJSON | undefined>();
	let bathymetryTileJSON = $state<LoadedTileJSON | undefined>();

	$effect(() => {
		const current = sources;
		vectorTileJSON = satelliteTileJSON = elevationTileJSON = undefined;
		landcoverTileJSON = contoursTileJSON = bathymetryTileJSON = undefined;
		let outdated = false;
		current.vector.then((tj) => !outdated && (vectorTileJSON = tj));
		current.satellite.then((tj) => !outdated && (satelliteTileJSON = tj));
		current.elevation.then((tj) => !outdated && (elevationTileJSON = tj));
		current.landcover.then((tj) => !outdated && (landcoverTileJSON = tj));
		current.contours.then((tj) => !outdated && (contoursTileJSON = tj));
		current.bathymetry.then((tj) => !outdated && (bathymetryTileJSON = tj));
		return () => (outdated = true);
	});

	// Vector themes are listed until the OSM TileJSON turns out to be missing; satellite once it loaded.
	let styleKeys: StyleKey[] = $derived([
		...(vectorTileJSON === null ? [] : PALETTES),
		...(satelliteTileJSON ? (['satellite'] as const) : []),
	]);
	// The schema of the vector tiles decides which builder draws them. Tiles of no schema the styler
	// knows are taken for Shortbread, as everything a VersaTiles server calls `osm` used to be.
	let schema = $derived<VectorSchema>(
		sourceConfig.schema ??
			(vectorTileJSON ? vectorSchema(vectorTileJSON) : undefined) ??
			'shortbread'
	);
	let overlayAvailable = $derived(vectorTileJSON !== null && overlaySupported(schema));
	let hasElevation = $derived(Boolean(elevationTileJSON));
	let languages = $derived(languageOptions(vectorTileJSON ? osm.languages(vectorTileJSON) : []));

	/** The layers and the label topics of the vector style, which are those of the schema. */
	let vectorGroups = $derived(inspectSources(DEFAULT_STYLE_KEY, schema));

	// ── Options ──────────────────────────────────────────────────────────────────

	let currentStyleKey = $state<StyleKey>(DEFAULT_STYLE_KEY);
	let isSatellite = $derived(currentStyleKey === 'satellite');
	let vectorState = $state<VectorState>(vectorDefaults('colorful'));
	let satelliteState = $state<SatelliteState>(satelliteDefaults());
	let currentVectorDefaults = $derived(
		isSatellite ? null : vectorDefaults(currentStyleKey as Palette)
	);

	/**
	 * The changes kept while the base style is switched: those every style shares follow to the next
	 * one, and each style's colours come back with it. Not reactive: only a switch reads it.
	 */
	let carried: CarriedChanges = noCarriedChanges();

	/** Another base style, chosen in the styler: it keeps the changes, as far as they apply to it. */
	function switchBaseStyle(key: StyleKey) {
		if (key === currentStyleKey) return;
		carried = leaveStyle(carried, currentStyleKey, minimal);
		setBaseStyle(key, enterStyle(carried, key));
	}

	/**
	 * A base style with the options of a link or an import, which say all there is to it: what was
	 * kept of the styles before is not theirs to bring back.
	 */
	function loadBaseStyle(key: StyleKey, config?: Record<string, unknown> | null) {
		carried = noCarriedChanges();
		setBaseStyle(key, config);
	}

	/** Puts the base style `key` on the map, with the options that differ from its defaults. */
	function setBaseStyle(key: StyleKey, config?: Record<string, unknown> | null) {
		if (currentStyleKey !== key) {
			currentStyleKey = key;
			hashManager?.setStyleKey(key);
		}
		if (key === 'satellite') {
			satelliteState = satelliteStateFromConfig(config);
		} else {
			vectorState = vectorStateFromConfig(key, config);
		}
	}

	// ── Rendering ────────────────────────────────────────────────────────────────

	/**
	 * The style for the current options and what it was built from, or `undefined` while a TileJSON it
	 * needs is still loading. Sources are only read when the options need them, so a source that
	 * arrives later and changes nothing does not rebuild the style.
	 */
	function currentStyle(
		probeColors?: Record<string, string>
	): { style: StyleSpecification; rendered: RenderedStyle } | undefined {
		const styleKey = currentStyleKey;
		if (styleKey === 'satellite') {
			const state = $state.snapshot(satelliteState) as SatelliteState;
			const satellite = satelliteTileJSON;
			if (!satellite) return undefined;
			const stateSources = styleSources(state.osmOverlay !== false, state.features);
			if (!stateSources) return undefined;
			return {
				style: buildSatelliteStyle(
					probeColors ? probeSatelliteState(state, probeColors) : state,
					sourceConfig.assets,
					{
						...stateSources,
						satellite,
					}
				),
				rendered: { styleKey, sources: sourceConfig, options: state },
			};
		}
		const state = $state.snapshot(vectorState) as VectorState;
		const stateSources = styleSources(true, state.features);
		if (!stateSources?.vector) return undefined;
		// The land cover and the water depths go with Shortbread only.
		if (schema === 'shortbread') {
			if (landcoverTileJSON === undefined) return undefined;
			if (landcoverTileJSON) stateSources.landcover = landcoverTileJSON;
			if (state.features.bathymetry) {
				if (bathymetryTileJSON === undefined) return undefined;
				if (bathymetryTileJSON) stateSources.bathymetry = bathymetryTileJSON;
			}
		}
		return {
			style: buildVectorStyle(
				styleKey,
				probeColors ? probeVectorState(state, probeColors) : state,
				sourceConfig.assets,
				stateSources
			),
			rendered: { styleKey, sources: sourceConfig, options: state },
		};
	}

	function styleSources(
		needsOsm: boolean,
		features: VectorState['features'] | SatelliteState['features']
	): StyleSources | undefined {
		const result: StyleSources = { schema };
		// The vector tiles may carry the contour lines.
		if (needsOsm || features.contours !== false) {
			if (vectorTileJSON === undefined) return undefined;
			if (vectorTileJSON) result.vector = vectorTileJSON;
		}
		if (features.terrain !== false || features.hillshade !== false) {
			if (elevationTileJSON === undefined) return undefined;
			if (elevationTileJSON) result.elevation = elevationTileJSON;
		}
		if (features.contours !== false) {
			if (contoursTileJSON === undefined) return undefined;
			if (contoursTileJSON) result.contours = contoursTileJSON;
		}
		return result;
	}

	// The options that differ from the defaults: stored in the URL hash, and they tell the panels which
	// sections have changes.
	let minimal = $derived(
		minimalConfig(
			currentStyleKey,
			$state.snapshot(vectorState) as VectorState,
			$state.snapshot(satelliteState) as SatelliteState
		)
	);

	// What the style on the map was built from, to decide how the next one is applied.
	let rendered: RenderedStyle | undefined;

	$effect(() => {
		const next = currentStyle();
		if (!next) return;
		untrack(() => {
			// MapLibre's diff keeps the loaded tiles and repaints in place — no blank map, no tile
			// requests. Changes it cannot apply reload the style in full (see `style_update.ts`).
			// `isStyleLoaded` warns when the map has no style at all, so it is only asked once the styler
			// has put one there; the first style is never a diff anyway.
			const styleLoaded = rendered === undefined || map.isStyleLoaded() === true;
			map.setStyle(
				styleForEditing(next.style, map.version),
				setStyleOptions(rendered, next.rendered, styleLoaded)
			);
			rendered = next.rendered;
			hashManager?.setConfig(minimal);
		});
	});

	// The container shows around the globe; its colour follows the style key, and the host's own value
	// comes back when the styler is removed.
	const container = untrack(() => map.getContainer());
	const hostBackground = container.style.backgroundColor;
	const hostColorScheme = container.dataset.colorScheme;
	/** Whether the controls follow the map's colours, unless the page keeps their look its own. */
	const darkControls = untrack(() => config.darkControls !== false);
	$effect(() => {
		container.style.backgroundColor = containerBackground(currentStyleKey);
		if (!darkControls) return;
		const dark = isDarkStyle(currentStyleKey);
		// The map's colour scheme, as a signal: it changes nothing by itself, and only the controls that
		// opt in take it on (see "Dark mode" in the README).
		container.dataset.colorScheme = dark ? 'dark' : 'light';
		// The class of the styler before the signal, for pages that styled by it.
		container.classList.toggle('versatiles-styler-dark', dark);
	});

	// Switch away from a style only once its source is known to be missing, not while it loads.
	$effect(() => {
		const tileJSON = currentStyleKey === 'satellite' ? satelliteTileJSON : vectorTileJSON;
		if (tileJSON === null && styleKeys.length > 0) {
			const fallback = styleKeys[0];
			untrack(() => switchBaseStyle(fallback));
		}
	});

	// ── Inspector ────────────────────────────────────────────────────────────────

	/** Whether a click on the map says what is under it, and how it got its looks. */
	let inspectOn = $state(false);
	/** The features of the last click, described when it happened. */
	let inspectResult = $state<InspectResult | undefined>();

	/**
	 * What names the layers of the style on the map. Built only while the inspector is on, and only
	 * when a click reads it: the color index costs a style build per color key — about 100 ms — and
	 * nothing else asks for it.
	 */
	let inspectIndexes = $derived.by(() => {
		if (!inspectOn) return undefined;
		const { layerGroups, textGroups, colorKeys } = inspectSources(currentStyleKey, schema);
		const colors = colorIndex((probeColors) => currentStyle(probeColors)?.style, colorKeys);
		if (!colors) return undefined;
		return { groups: groupIndex(layerGroups), topics: groupIndex(textGroups), colors };
	});

	/**
	 * The options the popup edits, which are the live ones: it changes a colour or a group the same way
	 * the sections do, by writing to the state the style is built from.
	 */
	let inspectTargets = $derived.by(() => {
		const { layerGroups } = inspectSources(currentStyleKey, schema);
		if (currentStyleKey === 'satellite') {
			const overlay = satelliteState.osmOverlay;
			if (!overlay) return { layerGroups };
			const defaults = overlayDefaults(overlay.theme);
			return {
				layerGroups,
				colors: overlay.colors,
				colorDefaults: defaults.colors,
				editColor: (key: keyof ResolvedColors, value: string) => {
					overlay.colors = editOverlayColor(overlay.theme, overlay.colors, key, value);
				},
				layers: overlay.layers,
				layerDefaults: defaults.layers,
			};
		}
		if (!currentVectorDefaults) return { layerGroups };
		return {
			layerGroups,
			colors: vectorState.colors,
			colorDefaults: currentVectorDefaults.colors,
			editColor: (key: keyof ResolvedColors, value: string) => {
				vectorState.colors = editVectorColor(
					currentStyleKey as Palette,
					vectorState.colors,
					key,
					value
				);
			},
			layers: vectorState.layers,
			layerDefaults: currentVectorDefaults.layers,
		};
	});

	$effect(() => {
		if (!inspectOn) return;
		const canvas = map.getCanvas();
		const hostCursor = canvas.style.cursor;
		canvas.style.cursor = 'crosshair';
		const handler = (event: MapMouseEvent) => {
			const indexes = inspectIndexes;
			if (!indexes) return;
			// Only what the map draws is found: a hidden group is not drawn, so it is never a hit.
			const features = map.queryRenderedFeatures(event.point) as unknown as RenderedFeature[];
			inspectResult = {
				layers: describeFeatures(features, indexes),
				point: { x: event.originalEvent.clientX, y: event.originalEvent.clientY },
				lngLat: { lng: event.lngLat.lng, lat: event.lngLat.lat },
			};
		};
		map.on('click', handler);
		return () => {
			map.off('click', handler);
			canvas.style.cursor = hostCursor;
			inspectResult = undefined;
		};
	});

	// ── Quick-style bar ──────────────────────────────────────────────────────────

	/** The styles the page offers in the bar that stands for the closed styler, if it asks for one. */
	const quickKeys = untrack(() => quickStyleKeys(config.quickStyles));
	/**
	 * The bar's styles: those whose tiles turn out to be missing are left out. The themes can be chosen
	 * while their tiles load, as in the theme picker; satellite is shown meanwhile, so that the bar does
	 * not grow under the pointer, but can only be chosen once its tiles are known to be there.
	 */
	let quickStyles = $derived(
		quickKeys?.flatMap((key) => {
			const tileJSON = key === 'satellite' ? satelliteTileJSON : vectorTileJSON;
			if (tileJSON === null) return [];
			return [{ key, ready: key !== 'satellite' || tileJSON !== undefined }];
		})
	);
	let quickBarShown = $derived(quickKeys !== undefined && !paneOpen);
	/** The buttons that open and close the sidebar, which take the focus when the other one goes. */
	let toggleButton = $state<HTMLButtonElement>();
	let settingsButton = $state<HTMLButtonElement>();

	// The bar has no inspector button: closing the sidebar into it ends the inspection.
	$effect(() => {
		if (quickBarShown) untrack(() => (inspectOn = false));
	});

	/**
	 * Opens or closes the sidebar from one of its buttons. With the bar, the button that was clicked
	 * goes away, so the focus moves to the one that takes its place.
	 */
	async function setPaneOpen(open: boolean) {
		paneOpen = open;
		if (!quickKeys) return;
		await tick();
		(open ? toggleButton : settingsButton)?.focus();
	}

	// ── Header actions ───────────────────────────────────────────────────────────

	let totalChanges = $derived(configChangeCount(minimal, Object.keys(minimal)));
	let exportOpen = $state(false);
	let importOpen = $state(false);
	/** A short message after an action, e.g. "Style code copied". */
	let status = $state<string | undefined>();
	let statusTimer: ReturnType<typeof setTimeout> | undefined;
	/** The options before "Reset all", while the reset can still be undone. */
	let undoState = $state<
		{ vector: VectorState; satellite: SatelliteState; carried: CarriedChanges } | undefined
	>();
	let undoTimer: ReturnType<typeof setTimeout> | undefined;

	function showStatus(text: string) {
		status = text;
		clearTimeout(statusTimer);
		statusTimer = setTimeout(() => (status = undefined), 4000);
	}

	/**
	 * Back to the defaults of the current style, and nothing kept for the next one; the header offers to
	 * undo it for a while.
	 */
	function resetAll() {
		undoState = {
			vector: $state.snapshot(vectorState) as VectorState,
			satellite: $state.snapshot(satelliteState) as SatelliteState,
			carried,
		};
		carried = noCarriedChanges();
		if (isSatellite) satelliteState = satelliteDefaults();
		else vectorState = vectorDefaults(currentStyleKey as Palette);
		clearTimeout(undoTimer);
		undoTimer = setTimeout(() => (undoState = undefined), 15000);
	}

	function undoReset() {
		if (!undoState) return;
		vectorState = undoState.vector;
		satelliteState = undoState.satellite;
		carried = undoState.carried;
		undoState = undefined;
		clearTimeout(undoTimer);
	}

	/** The TileJSONs that are in, for building code snippets. */
	let loadedSources = $derived<StyleSources>({
		vector: vectorTileJSON ?? undefined,
		schema,
		satellite: satelliteTileJSON ?? undefined,
		elevation: elevationTileJSON ?? undefined,
		landcover: landcoverTileJSON ?? undefined,
		contours: contoursTileJSON ?? undefined,
		bathymetry: bathymetryTileJSON ?? undefined,
	});
	let hasContours = $derived(contoursAvailable(currentStyleKey, loadedSources));

	/**
	 * The style to export: the style as built, carrying a record of the options it came from, so that
	 * importing the file again restores these settings exactly instead of reconstructing them.
	 */
	let exportStyle = $derived.by(() => {
		const current = currentStyle();
		return current
			? styleForExport(current.style, currentStyleKey, minimal, schema, {
					provider,
					config: sourceConfig,
				})
			: undefined;
	});

	function exportCode(target: 'npm' | 'browser') {
		return styleCode(
			currentStyleKey,
			$state.snapshot(vectorState) as VectorState,
			$state.snapshot(satelliteState) as SatelliteState,
			sourceConfig,
			loadedSources,
			target
		);
	}

	/** Applies an imported style, optionally moving to the tile server it came from. */
	function applyImport(result: ImportResult, newSources?: ChosenSources) {
		importOpen = false;
		if (newSources) applySources(newSources);
		loadBaseStyle(result.styleKey, result.config);
		// Only the warnings are counted here: the notes are true of almost every import, and counting
		// them would make a clean one look like it went badly.
		const worth = result.diagnostics.filter((d) => d.severity === 'warning').length;
		showStatus(
			worth > 0
				? `Style imported, with ${worth} thing${worth === 1 ? '' : 's'} worth checking`
				: 'Style imported'
		);
	}

	/**
	 * Moves to other sources. The same sources again change nothing: an input reports its value a second
	 * time when it loses focus, and reloading then would take the panel away under the click that did it.
	 */
	function applySources(next: ChosenSources) {
		provider = next.provider;
		// A VersaTiles server is known by its origin: its tilesets are the ones this page names.
		setSourceConfig(next.provider === 'versatiles' ? ownServer(next.config.assets) : next.config);
	}

	function setSourceConfig(next: SourceConfig) {
		if (JSON.stringify(next) === JSON.stringify(sourceConfig)) return;
		sourceConfig = next;
		// Another server has other fonts.
		fontPicker.clearScripts();
	}

	/**
	 * The sources of the page itself: the VersaTiles server it names, or the one it is on, with the
	 * tilesets it lists once that list is in.
	 */
	function ownSources(): ChosenSources {
		return untrack(() => ({
			provider: 'versatiles',
			config: ownServer(config.origin ?? window.location.origin),
		}));
	}

	function sourcesFromHash(encoded: string | null | undefined): ChosenSources | undefined {
		return encoded ? parseSources(decodeConfig(encoded)) : undefined;
	}

	// Initialize hash management and style
	let hashManager: HashManager | undefined;
	untrack(() => {
		if (config.hash !== false) {
			hashManager = new HashManager(
				map,
				(key, cfg) => loadBaseStyle(key, cfg),
				{
					defaultOpen: config.open ?? false,
					onChange: (open) => (paneOpen = open),
				},
				// A page that offers no other sources has none to keep in a link.
				config.externalSources
					? { onChange: (encoded) => applySources(sourcesFromHash(encoded) ?? ownSources()) }
					: undefined
			);
			const { styleKey, config: hashConfig, panelOpen, sources } = hashManager.initialize();
			if (panelOpen !== undefined) paneOpen = panelOpen;
			const hashSources = sourcesFromHash(sources);
			if (hashSources) applySources(hashSources);
			loadBaseStyle(styleKey, hashConfig);
		} else {
			loadBaseStyle(DEFAULT_STYLE_KEY);
		}
	});

	// Opening and closing the panel is part of the shared state: a link shows the map as it was left.
	$effect(() => hashManager?.setPanelOpen(paneOpen));
	// And so are the tile sources, unless they are the page's own.
	$effect(() => {
		const chosen = { provider, config: sourceConfig };
		const own = JSON.stringify(chosen) === JSON.stringify(ownSources());
		hashManager?.setSources(own ? null : encodeConfig(serializeSources(chosen)));
	});

	onDestroy(() => {
		hashManager?.destroy();
		clearTimeout(statusTimer);
		clearTimeout(undoTimer);
		container.style.backgroundColor = hostBackground;
		if (hostColorScheme === undefined) delete container.dataset.colorScheme;
		else container.dataset.colorScheme = hostColorScheme;
		container.classList.remove('versatiles-styler-dark');
	});
</script>

<!--
	The styler's buttons: opening the editor, and the inspector attached to its right. One control with
	two buttons, because the inspector is part of the styler — it reads the style the pane edits, and
	writes back to it — even though it acts on the map rather than on the pane.
-->
{#if quickBarShown && quickStyles}
	<QuickStyleBar
		styles={quickStyles}
		value={currentStyleKey}
		onselect={switchBaseStyle}
		onopen={() => setPaneOpen(true)}
		bind:settings={settingsButton}
	/>
{:else}
	<div class="maplibregl-ctrl maplibregl-ctrl-group maplibregl-ctrl-scheme-aware styler-buttons">
		<button
			type="button"
			class="maplibregl-ctrl-icon"
			title="Toggle style editor"
			aria-label="Toggle style editor"
			aria-expanded={paneOpen}
			bind:this={toggleButton}
			onclick={() => setPaneOpen(!paneOpen)}
		></button>
		<button
			type="button"
			class="ctrl-inspect"
			title={inspectOn
				? 'Stop inspecting the map'
				: 'Inspect the map: click a feature to see what styles it'}
			aria-label="Inspect the map"
			aria-pressed={inspectOn}
			onclick={() => (inspectOn = !inspectOn)}
		></button>
	</div>
{/if}
{#if paneOpen}
	<div class="maplibregl-ctrl maplibregl-ctrl-group maplibregl-pane hide-scrollbar">
		<!-- What the pane is, and what can be done to the style as a whole: one row each. -->
		<div class="styler-top">
			<div class="styler-head">
				<span class="styler-title">VersaTiles Map Styler</span>
				<!--
					Resetting belongs with the title rather than beside Import and Export: it comes and goes
					with the changes, and in the row below it would push that pair off centre.
				-->
				{#if undoState}
					<button type="button" class="text-button" onclick={undoReset}>Undo reset</button>
				{:else if totalChanges > 0}
					<button
						type="button"
						class="icon-button"
						aria-label="Reset all changes"
						title="Reset all {totalChanges} changes"
						onclick={resetAll}
					>
						<span class="icon icon-reset" aria-hidden="true"></span>
					</button>
				{/if}
				<button
					type="button"
					class="icon-button"
					aria-label="Close the style editor"
					onclick={() => setPaneOpen(false)}
				>
					<span class="icon icon-close" aria-hidden="true"></span>
				</button>
			</div>
		</div>
		{#if status}
			<p class="styler-status" role="status">{status}</p>
		{/if}
		<!--
			Peers, and both quiet: they only open a dialog, and the accent belongs to the button that
			commits inside it. The arrows say which way the style travels.
		-->
		<div class="styler-toolbar">
			<button
				type="button"
				class="toolbar-button"
				aria-haspopup="dialog"
				onclick={() => (importOpen = true)}
			>
				<span class="icon icon-import" aria-hidden="true"></span>Import…
			</button>
			<button
				type="button"
				class="toolbar-button"
				aria-haspopup="dialog"
				onclick={() => (exportOpen = true)}
			>
				<span class="icon icon-export" aria-hidden="true"></span>Export…
			</button>
		</div>
		<h4 class="section-group">Setup</h4>
		<SidebarSection
			title={config.externalSources ? 'Tile sources' : 'Tile server'}
			value={sourcesLabel}
			description={provider === 'versatiles'
				? 'The server the tiles, fonts and icons come from.'
				: provider === 'custom'
					? 'Tiles from any server, by the address of a TileJSON or a PMTiles archive.'
					: 'Where the tiles come from. Fonts and icons are those of tiles.versatiles.org.'}
		>
			<SourceOptions
				{provider}
				providers={PROVIDERS}
				config={sourceConfig}
				tileJSONs={{
					vector: vectorTileJSON,
					satellite: satelliteTileJSON,
					elevation: elevationTileJSON,
					landcover: landcoverTileJSON,
					contours: contoursTileJSON,
					bathymetry: bathymetryTileJSON,
				}}
				pmtiles={pmtiles !== undefined}
				server={ownServer}
				onprovider={setProvider}
				onconfig={setSourceConfig}
			/>
		</SidebarSection>
		<h4 class="section-group">Style</h4>
		<SidebarSection title="Base style" value={currentStyleKey} open listClass="style-list">
			{#if styleKeys.length > 0}
				<ThemeSelect {styleKeys} value={currentStyleKey} onselect={switchBaseStyle} />
			{/if}
		</SidebarSection>
		{#if isSatellite}
			<SatelliteStylePanel
				bind:options={satelliteState}
				config={minimal}
				assetsBase={sourceConfig.assets}
				{overlayAvailable}
				elevationAvailable={hasElevation}
				{hasContours}
				fontFaces={sources.fontFaces()}
				{languages}
			/>
		{:else if currentVectorDefaults}
			<VectorStylePanel
				bind:options={vectorState}
				theme={currentStyleKey as Palette}
				config={minimal}
				assetsBase={sourceConfig.assets}
				defaults={currentVectorDefaults}
				layerGroups={vectorGroups.layerGroups}
				textGroups={vectorGroups.textGroups}
				{hasElevation}
				{hasContours}
				hasLandcover={landcoverAvailable(loadedSources)}
				hasBathymetry={bathymetryAvailable(loadedSources)}
				fontFaces={sources.fontFaces()}
				{languages}
			/>
		{/if}
		<!-- The project itself, which is neither the map nor the style: out of the action rows. -->
		<div class="styler-foot">
			<a
				href="https://github.com/versatiles-org/maplibre-versatiles-styler"
				target="_blank"
				rel="noopener noreferrer"
			>
				<span class="icon icon-github" aria-hidden="true"></span>Improve me on GitHub
			</a>
		</div>
	</div>
{/if}

<!--
	The dialogs sit at the root of the control, outside the `maplibregl-ctrl-group` wrappers: MapLibre
	sizes every button inside one of those to 29×29px. `showModal()` paints them in the top layer, so
	their position in the tree only decides which styles reach them, not where they appear.
-->
{#if exportOpen}
	<ExportDialog
		style={exportStyle}
		code={exportCode}
		targets={codeTargets(currentStyleKey, schema)}
		onclose={() => (exportOpen = false)}
	/>
{/if}
{#if importOpen}
	<ImportDialog
		current={{ provider, config: sourceConfig }}
		externalSources={config.externalSources}
		onapply={applyImport}
		onclose={() => (importOpen = false)}
	/>
{/if}
{#if inspectResult}
	<InspectPopup
		result={inspectResult}
		{container}
		colors={inspectTargets.colors}
		colorDefaults={inspectTargets.colorDefaults}
		oncoloredit={inspectTargets.editColor}
		layers={inspectTargets.layers}
		layerDefaults={inspectTargets.layerDefaults}
		layerGroups={inspectTargets.layerGroups}
		onclose={() => (inspectResult = undefined)}
	/>
{/if}
