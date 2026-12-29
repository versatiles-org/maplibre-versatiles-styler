import type { StyleSpecification } from 'maplibre-gl';
import { isDarkPalette, osm, satellite, styleMetadata } from '@versatiles/style';
import { omt } from '@versatiles/style/omt';
import { protomaps } from '@versatiles/style/protomaps';
import type { CodeTarget } from '@versatiles/style';
import type {
	LayerGroupMap,
	OsmOptions,
	Palette,
	ResolvedColors,
	ResolvedOsm,
	ResolvedSatelliteOverlay,
	ResolvedSatellite,
	SatelliteOptions,
	TextGroupMap,
	TileJSONSpecification,
} from '@versatiles/style';
import { isPMTilesUrl } from './pmtiles';
import { serializeSources, versatilesSources } from './sources';
import type { ChosenSources, SourceConfig, SourceName, VectorSchema } from './sources';

export const PALETTES: readonly Palette[] = osm.palettes;
export const DEFAULT_STYLE_KEY: StyleKey = 'colorful';

export type StyleKey = Palette | 'satellite';

/**
 * The options the vector panel edits: `osm`'s resolved options without `theme` (the style key) and
 * `urls` (derived from the sources when building). `features.landcover` is a choice rather than the
 * option: whether to draw the land cover where the tiles have one. It is on unless switched off, and
 * the style has it only where the tiles do (see `landcoverAvailable`).
 */
export type VectorState = Omit<ResolvedOsm, 'theme' | 'urls'>;

/** The options the satellite panel edits: `satellite`'s resolved options without `urls`. */
export type SatelliteState = Omit<ResolvedSatellite, 'urls'>;

export interface ThemeRow {
	/** The light theme's name, which names the row. */
	name: string;
	light?: Palette;
	dark?: Palette;
}

/**
 * The themes among `keys` as rows: each light theme with its `-dark` theme. A dark
 * theme without a light one, as `fnord`, has a row of its own and sits in the dark column.
 */
export function themeRows(keys: readonly StyleKey[]): ThemeRow[] {
	const rows: ThemeRow[] = [];
	for (const key of keys) {
		if (key === 'satellite') continue;
		const name = key.replace(/-dark$/, '');
		let row = rows.find((r) => r.name === name);
		if (!row) rows.push((row = { name }));
		row[isDarkPalette(key) ? 'dark' : 'light'] = key;
	}
	return rows;
}

/** The palettes of this project. Every other theme is a lookalike of another project's map. */
const OWN_THEMES: readonly string[] = ['colorful', 'natural', 'muted', 'gray', 'toner'];

export interface ThemeGroups {
	/** The project's own palettes, each light theme with its dark theme. */
	own: ThemeRow[];
	/** The lookalike themes, in the order the style lists them. */
	lookalikes: Palette[];
	satellite: boolean;
}

/** The style keys as the theme picker groups them. */
export function themeGroups(keys: readonly StyleKey[]): ThemeGroups {
	const isOwn = (name: string) => OWN_THEMES.includes(name);
	return {
		own: themeRows(keys).filter((row) => isOwn(row.name)),
		lookalikes: keys.filter(
			(key): key is Palette => key !== 'satellite' && !isOwn(key.replace(/-dark$/, ''))
		),
		satellite: keys.includes('satellite'),
	};
}

/** v5 style keys in links shared before v6, and the v6 theme closest to each. */
const V5_STYLE_KEYS: Record<string, Palette> = {
	eclipse: 'colorful-dark',
	graybeard: 'gray',
	neutrino: 'muted',
	shadow: 'gray-dark',
};

/** A valid style key for `key`, mapping v5 names to their themes; `undefined` if there is none. */
export function toStyleKey(key: string | null | undefined): StyleKey | undefined {
	if (key == null) return undefined;
	if (key === 'satellite' || (PALETTES as readonly string[]).includes(key)) return key as StyleKey;
	return Object.prototype.hasOwnProperty.call(V5_STYLE_KEYS, key) ? V5_STYLE_KEYS[key] : undefined;
}

/** A style's name to read out: `colorful-dark` is "colorful dark". */
export function styleName(key: StyleKey): string {
	return key.replace(/-dark$/, ' dark');
}

/** The styles of the quick-style bar when the page asks for it with `true`: light, dark, imagery. */
export const DEFAULT_QUICK_STYLES: readonly StyleKey[] = ['colorful', 'colorful-dark', 'satellite'];

/**
 * The styles the quick-style bar offers for the `quickStyles` option, in its order and each once;
 * `undefined` for no bar. Names the styler does not know are left out, with a warning.
 */
export function quickStyleKeys(
	option: boolean | readonly string[] | undefined
): StyleKey[] | undefined {
	if (!option) return undefined;
	if (option === true) return [...DEFAULT_QUICK_STYLES];
	const keys: StyleKey[] = [];
	for (const name of option) {
		const key = toStyleKey(name);
		if (!key) console.warn(`quickStyles: there is no style "${name}"`);
		else if (!keys.includes(key)) keys.push(key);
	}
	return keys.length > 0 ? keys : undefined;
}

/**
 * The colour behind the map: black for satellite and the dark themes, white for the light ones. It is
 * what shows around the globe, where MapLibre leaves the canvas transparent — a style cannot set it,
 * so it goes on the map container as CSS.
 */
export function isDarkStyle(styleKey: StyleKey): boolean {
	return styleKey === 'satellite' || isDarkPalette(styleKey);
}

export function containerBackground(styleKey: StyleKey): string {
	return isDarkStyle(styleKey) ? '#000000' : '#ffffff';
}

export function vectorDefaults(theme: Palette): VectorState {
	return toVectorState(osm.resolveOptions({ theme }));
}

export function satelliteDefaults(): SatelliteState {
	return toSatelliteState(satellite.resolveOptions());
}

/** The satellite overlay's defaults for a theme: its colours, plus the imagery treatment (bold fonts, …). */
export function overlayDefaults(theme: Palette): ResolvedSatelliteOverlay {
	return satellite.resolveOptions({ osmOverlay: { theme } }).osmOverlay as ResolvedSatelliteOverlay;
}

/**
 * The colours of a vector style after `key` is set to `value`.
 *
 * Some keys follow another until they are set: the POI categories follow `labelPoi`, for one. The state
 * holds every colour, which would count as setting them all, so the ones that only follow are left out
 * and resolved anew. A colour that was set on its own stays.
 */
export function editVectorColor(
	theme: Palette,
	colors: ResolvedColors,
	key: keyof ResolvedColors,
	value: string
): ResolvedColors {
	const own = osm.minimizeOptions({ theme, colors }).colors;
	return osm.resolveOptions({ theme, colors: { ...own, [key]: value } }).colors;
}

/** The same for the satellite overlay, whose label colours are not those of its theme. */
export function editOverlayColor(
	theme: Palette,
	colors: ResolvedColors,
	key: keyof ResolvedColors,
	value: string
): ResolvedColors {
	const { osmOverlay } = satellite.minimizeOptions({ osmOverlay: { theme, colors } });
	const own = typeof osmOverlay === 'object' ? osmOverlay.colors : undefined;
	const edited = { theme, colors: { ...own, [key]: value } };
	return (satellite.resolveOptions({ osmOverlay: edited }).osmOverlay as ResolvedSatelliteOverlay)
		.colors;
}

/**
 * What the `sun` of @versatiles/style v6 left unset, and `light` sets otherwise: its direction and
 * altitude, and its default anchor, 'viewport'.
 */
const V6_SUN = { direction: 210, altitude: 60, fixedToScreen: true };

/**
 * Options from a link shared before @versatiles/style v7, with `sun` and `features.hillshade.anchor`
 * translated to `light`, which v7 has in their place and which throws on both. `sun`'s own defaults
 * are written out, so that the link looks as it did. A link without either keeps the default light:
 * nothing tells it apart from a newer link that left `light` at its default.
 */
export function migrateConfig(
	config: Record<string, unknown> | null | undefined
): Record<string, unknown> | null | undefined {
	if (!config) return config;
	const { sun, ...rest } = config;
	const features = rest.features as Record<string, unknown> | undefined;
	const hillshade = features?.hillshade as Record<string, unknown> | undefined;
	const hillshadeAnchor = typeof hillshade === 'object' ? hillshade.anchor : undefined;
	if (sun === undefined && hillshadeAnchor === undefined) return config;

	if (hillshadeAnchor !== undefined) {
		const { anchor: _anchor, ...hillshadeRest } = hillshade as Record<string, unknown>;
		rest.features = { ...features, hillshade: hillshadeRest };
	}
	if (rest.light !== undefined) return rest;
	if (sun !== undefined) {
		const { anchor, ...values } = (sun === true ? {} : sun) as Record<string, unknown>;
		rest.light = {
			...V6_SUN,
			...values,
			...(anchor === undefined ? {} : { fixedToScreen: anchor === 'viewport' }),
		};
	} else {
		// `hillshade.anchor` alone: the light turns with the map, or not, as the hillshade did.
		rest.light = { fixedToScreen: hillshadeAnchor === 'viewport' };
	}
	return rest;
}

/**
 * The vector state for options stored in a URL hash. Options that do not resolve — v5 shapes from
 * an old link, or anything else invalid — fall back to the theme's defaults.
 */
export function vectorStateFromConfig(
	theme: Palette,
	config: Record<string, unknown> | null | undefined
): VectorState {
	try {
		const options = migrateConfig(config) as OsmOptions | null | undefined;
		return toVectorState(
			osm.resolveOptions({ ...options, theme }),
			options?.features?.landcover !== false
		);
	} catch (error) {
		console.warn('Ignoring invalid style options:', error);
		return vectorDefaults(theme);
	}
}

export function satelliteStateFromConfig(
	config: Record<string, unknown> | null | undefined
): SatelliteState {
	try {
		return toSatelliteState(satellite.resolveOptions(migrateConfig(config) as SatelliteOptions));
	} catch (error) {
		console.warn('Ignoring invalid style options:', error);
		return satelliteDefaults();
	}
}

/** The state for resolved options, with the land cover switched on unless `landcover` says not. */
function toVectorState(resolved: ResolvedOsm, landcover = true): VectorState {
	const { theme: _theme, urls: _urls, ...state } = resolved;
	return { ...state, features: { ...state.features, landcover } };
}

function toSatelliteState(resolved: ResolvedSatellite): SatelliteState {
	const { urls: _urls, ...state } = resolved;
	return state;
}

/**
 * What differs between the vector schemas: the function that builds the style, and with it the layers
 * the style has. The options are the same for all of them, so the state, its defaults and the URL hash
 * are those of `osm` whatever the schema.
 */
interface VectorBuilder {
	/** The builder's name, as a style's metadata records it. It is also the key of its tiles in `urls`. */
	readonly name: 'osm' | 'omt' | 'protomaps';
	readonly style: {
		(options: never): unknown;
		readonly layerGroups: LayerGroupMap;
		readonly textGroups: TextGroupMap;
		readonly colorKeys: readonly string[];
		toCode(options: never, codeOptions?: { target?: CodeTarget }): string;
	};
	/**
	 * The land cover these sources give, which sets `features.landcover`: `undefined` where the schema
	 * has no such option, a boolean where it has or lacks it by itself, and the TileJSON it comes from
	 * where that goes into `urls.landcover`.
	 */
	landcover(sources: StyleSources): boolean | TileJSONSpecification | undefined;
}

const VECTOR_BUILDERS: Record<VectorSchema, VectorBuilder> = {
	shortbread: {
		name: 'osm',
		style: osm,
		// A tileset of its own, which not every server has, or merged into the vector tiles.
		landcover: ({ vector, landcover }) =>
			vector !== undefined && osm.supportsLandcover(vector)
				? vector
				: landcover !== undefined && osm.supportsLandcover(landcover)
					? landcover
					: false,
	},
	openmaptiles: { name: 'omt', style: omt, landcover: () => undefined },
	// Part of the schema: every tileset has it.
	protomaps: { name: 'protomaps', style: protomaps, landcover: () => true },
};

/** The land cover a style draws: what the sources give, unless the state switches it off. */
function chosenLandcover(
	builder: VectorBuilder,
	state: VectorState,
	sources: StyleSources
): ReturnType<VectorBuilder['landcover']> {
	const found = builder.landcover(sources);
	return found === undefined || state.features.landcover ? found : false;
}

/** Whether a vector style can draw land cover from these sources: what its switch depends on. */
export function landcoverAvailable(sources: StyleSources): boolean {
	const found = VECTOR_BUILDERS[sources.schema ?? 'shortbread'].landcover(sources);
	return found !== undefined && found !== false;
}

/**
 * What the inspector and the panels need to name the layers of a style: its group maps and its colour
 * keys. The layers are those of the vector tiles' schema.
 */
export function inspectSources(
	styleKey: StyleKey,
	schema: VectorSchema = 'shortbread'
): {
	layerGroups: LayerGroupMap;
	textGroups: TextGroupMap;
	colorKeys: readonly string[];
} {
	const builder = styleKey === 'satellite' ? satellite : VECTOR_BUILDERS[schema].style;
	return {
		layerGroups: builder.layerGroups,
		textGroups: builder.textGroups,
		colorKeys: builder.colorKeys,
	};
}

/** Recolor with every effect at zero, which leaves a palette as it is. */
const NO_RECOLOR = osm.resolveOptions().recolor;

/**
 * The same options with the palette replaced by `colors` and recolor switched off. The styles built from
 * these say which key reaches which layer — see `colorIndex` in `inspect.ts`. Recolor goes because it
 * could make two palettes look alike (full desaturation, a full tint), and the key a color control
 * edits is the one before recolor anyway. A satellite style without its overlay has no palette to
 * probe, and comes back unchanged.
 */
export function probeVectorState(state: VectorState, colors: Record<string, string>): VectorState {
	return { ...state, colors: colors as ResolvedColors, recolor: NO_RECOLOR };
}

export function probeSatelliteState(
	state: SatelliteState,
	colors: Record<string, string>
): SatelliteState {
	if (!state.osmOverlay) return state;
	return {
		...state,
		osmOverlay: {
			...state.osmOverlay,
			colors: colors as ResolvedColors,
			recolor: NO_RECOLOR,
		},
	};
}

/** The TileJSONs a style is built from. A missing source is left out of the style. */
export interface StyleSources {
	vector?: TileJSONSpecification;
	/** The schema of the vector tiles. Default: `shortbread`. */
	schema?: VectorSchema;
	satellite?: TileJSONSpecification;
	elevation?: TileJSONSpecification;
	/** The land cover drawn under Shortbread tiles, which may also carry it themselves. */
	landcover?: TileJSONSpecification;
	/** The contour lines, which Shortbread tiles may also carry themselves. */
	contours?: TileJSONSpecification;
	/** The water depths, which Shortbread tiles may also carry themselves. */
	bathymetry?: TileJSONSpecification;
}

/**
 * Where these sources have a feature that is a layer of its own: in the Shortbread tiles, which may carry
 * it themselves, else in the tileset `own`.
 */
function featureSource(
	{ vector, schema = 'shortbread' }: StyleSources,
	own: TileJSONSpecification | undefined,
	supports: (tileJSON: TileJSONSpecification) => boolean
): TileJSONSpecification | undefined {
	if (schema === 'shortbread' && vector !== undefined && supports(vector)) return vector;
	return own !== undefined && supports(own) ? own : undefined;
}

/**
 * The contour lines these sources give a style. Of the vector styles only the one for Shortbread draws
 * them; satellite needs no vector tiles for it.
 */
function contoursSource(
	sources: StyleSources,
	isSatellite: boolean
): TileJSONSpecification | undefined {
	if (!isSatellite && (sources.schema ?? 'shortbread') !== 'shortbread') return undefined;
	return featureSource(sources, sources.contours, osm.supportsContours);
}

/** The water depths these sources give a vector style: only the one for Shortbread draws them. */
function bathymetrySource(sources: StyleSources): TileJSONSpecification | undefined {
	if ((sources.schema ?? 'shortbread') !== 'shortbread') return undefined;
	return featureSource(sources, sources.bathymetry, osm.supportsBathymetry);
}

/** Whether a vector style can draw water depths from these sources: what their switch depends on. */
export function bathymetryAvailable(sources: StyleSources): boolean {
	return bathymetrySource(sources) !== undefined;
}

/** Whether a style can draw contour lines from these sources: what their switch depends on. */
export function contoursAvailable(styleKey: StyleKey, sources: StyleSources): boolean {
	return contoursSource(sources, styleKey === 'satellite') !== undefined;
}

/** The elevation features of a state, switched off where there is no elevation source. */
function elevationFeatures<T extends { terrain: unknown; hillshade: unknown }>(
	features: T,
	sources: StyleSources
): T {
	if (sources.elevation !== undefined) return features;
	return { ...features, terrain: false, hillshade: false };
}

function elevationUrl(sources: StyleSources): { elevation?: TileJSONSpecification } {
	return sources.elevation ? { elevation: sources.elevation } : {};
}

/**
 * The full options for a theme and state, as built with the assets of `assetsBase` and these sources:
 * those of `osm`, `omt` or `protomaps`, whichever builds the schema of the vector tiles.
 */
export function vectorOptions(
	theme: Palette,
	state: VectorState,
	assetsBase: string,
	sources: StyleSources
): Record<string, unknown> {
	const builder = VECTOR_BUILDERS[sources.schema ?? 'shortbread'];
	const {
		landcover: _landcover,
		contours: wantsContours,
		bathymetry: wantsBathymetry,
		...shared
	} = elevationFeatures(state.features, sources);
	const lines = contoursSource(sources, false);
	const contours = lines !== undefined && wantsContours;
	const depths = bathymetrySource(sources);
	const bathymetry = depths !== undefined && wantsBathymetry;
	// `omt` and `protomaps` have neither contour lines nor water depths, and throw on the options.
	const features = builder.name === 'osm' ? { ...shared, contours, bathymetry } : shared;
	const landcover = chosenLandcover(builder, state, sources);
	return {
		...state,
		theme,
		features: landcover === undefined ? features : { ...features, landcover: landcover !== false },
		urls: {
			base: assetsBase,
			...(sources.vector ? { [builder.name]: sources.vector } : {}),
			...(typeof landcover === 'object' ? { landcover } : {}),
			...(contours ? { contours: lines } : {}),
			...(bathymetry ? { bathymetry: depths } : {}),
			...elevationUrl(sources),
		},
	};
}

/** Whether the satellite style can draw its overlay from vector tiles of this schema. */
export function overlaySupported(schema: VectorSchema = 'shortbread'): boolean {
	return schema === 'shortbread';
}

/**
 * The full `satellite` options for a state, as built with the assets of `assetsBase` and these sources.
 * The overlay is drawn from Shortbread tiles only: `satellite` has no layers for another schema.
 */
export function satelliteOptions(
	state: SatelliteState,
	assetsBase: string,
	sources: StyleSources
): SatelliteOptions {
	const overlay = sources.vector !== undefined && overlaySupported(sources.schema);
	const lines = contoursSource(sources, true);
	const contours = lines !== undefined && state.features.contours;
	return {
		...state,
		osmOverlay: overlay ? state.osmOverlay : false,
		features: { ...elevationFeatures(state.features, sources), contours },
		urls: {
			base: assetsBase,
			...(sources.satellite ? { satellite: sources.satellite } : {}),
			...(overlay ? { osm: sources.vector } : {}),
			...(contours ? { contours: lines } : {}),
			...elevationUrl(sources),
		},
	};
}

/**
 * A self-contained style: the TileJSONs are passed in already loaded, so `osm()` and `satellite()`
 * inline them and the style needs no `inlineSources`.
 */
export function buildVectorStyle(
	theme: Palette,
	state: VectorState,
	assetsBase: string,
	sources: StyleSources
): StyleSpecification {
	const builder = VECTOR_BUILDERS[sources.schema ?? 'shortbread'];
	return builder.style(
		vectorOptions(theme, state, assetsBase, sources) as never
	) as StyleSpecification;
}

export function buildSatelliteStyle(
	state: SatelliteState,
	assetsBase: string,
	sources: StyleSources
): StyleSpecification {
	return satellite(satelliteOptions(state, assetsBase, sources)) as StyleSpecification;
}

/**
 * The smallest options for the URL hash. Leaves out `theme` (the hash stores the style key) and `urls`
 * (the sources are not part of the hash). `features.landcover` is there only when it is switched off:
 * it is on by default in the state, and off in `osm`.
 */
export function minimalConfig(
	styleKey: StyleKey,
	vectorState: VectorState,
	satelliteState: SatelliteState
): Record<string, unknown> {
	if (styleKey === 'satellite') {
		return satellite.minimizeOptions(satelliteState) as Record<string, unknown>;
	}
	const state = { ...vectorState, features: { ...vectorState.features, landcover: false } };
	const { theme: _theme, ...config } = osm.minimizeOptions({ ...state, theme: styleKey });
	if (vectorState.features.landcover) return config as Record<string, unknown>;
	return { ...config, features: { ...config.features, landcover: false } };
}

/**
 * Whether a minimal config (see `minimalConfig`) sets anything under one of `paths`, e.g.
 * `['text', 'icon']`. It judges changes the way the URL hash stores them: a color in other letter
 * case, or a tint with no amount, is no change.
 */
export function configChanges(config: Record<string, unknown>, paths: readonly string[]): boolean {
	return configChangeCount(config, paths) > 0;
}

/**
 * How many settings a minimal config (see `minimalConfig`) changes under `paths`: its values, however
 * deeply nested — `{ text: { places: { scale: 1.5 } } }` is one change, and so is a group switched off
 * with `false`.
 */
export function configChangeCount(
	config: Record<string, unknown>,
	paths: readonly string[]
): number {
	const count = (node: unknown): number =>
		node === undefined
			? 0
			: node !== null && typeof node === 'object' && !Array.isArray(node)
				? Object.values(node).reduce<number>((sum, child) => sum + count(child), 0)
				: 1;
	return paths.reduce(
		(sum, path) =>
			sum +
			count(
				path
					.split('.')
					.reduce<unknown>(
						(node, key) =>
							node !== null && typeof node === 'object'
								? (node as Record<string, unknown>)[key]
								: undefined,
						config
					)
			),
		0
	);
}

/** The colors a theme card is drawn with. */
export interface ThemeSwatch {
	land: string;
	water: string;
	park: string;
	street: string;
	motorway: string;
}

/** The colors of a theme for its card in the theme picker. */
export function themeSwatch(theme: Palette): ThemeSwatch {
	const colors = osm.resolveOptions({ theme }).colors;
	return {
		land: colors.land,
		water: colors.water,
		park: colors.naturePark,
		street: colors.roadStreet,
		motorway: colors.roadMotorway,
	};
}

/**
 * Where a snippet for a style can run. Only `osm` and `satellite` are in the bundle a plain HTML page
 * loads, so tiles of another schema leave the npm form.
 */
export function codeTargets(
	styleKey: StyleKey,
	schema: VectorSchema = 'shortbread'
): readonly CodeTarget[] {
	return styleKey === 'satellite' || schema === 'shortbread' ? ['npm', 'browser'] : ['npm'];
}

/**
 * The `urls` a snippet names for these sources: the assets server as `base`, and every tile source that
 * is not the one a VersaTiles server at `base` would have.
 *
 * Vector tiles that carry the land cover, the contour lines or the water depths themselves are named as
 * those too: a URL does not say so, as their TileJSON does.
 */
function codeUrls(
	styleKey: StyleKey,
	vectorState: VectorState,
	satelliteState: SatelliteState,
	config: SourceConfig,
	sources: StyleSources
): Record<string, string> {
	const schema = sources.schema ?? 'shortbread';
	const defaults = versatilesSources(config.assets);
	const urls: Record<string, string> = { base: config.assets };
	const add = (key: string, name: SourceName) => {
		const url = config[name];
		if (url !== undefined && url !== defaults[name]) urls[key] = url;
	};
	if (styleKey === 'satellite') {
		add('satellite', 'satellite');
		if (overlaySupported(schema)) add('osm', 'vector');
	} else {
		const builder = VECTOR_BUILDERS[schema];
		add(builder.name, 'vector');
		const landcover = chosenLandcover(builder, vectorState, sources);
		if (typeof landcover === 'object') {
			if (landcover !== sources.vector) add('landcover', 'landcover');
			else if (config.vector !== undefined) urls.landcover = config.vector;
		}
	}
	const isSatellite = styleKey === 'satellite';
	const lines = contoursSource(sources, isSatellite);
	/** Names a feature that has a tileset of its own, or is in the vector tiles. */
	const addFeature = (name: 'contours' | 'bathymetry', found: TileJSONSpecification) => {
		if (found !== sources.vector) add(name, name);
		else if (config.vector !== undefined) urls[name] = config.vector;
	};
	if (lines !== undefined && (isSatellite ? satelliteState : vectorState).features.contours) {
		addFeature('contours', lines);
	}
	const depths = bathymetrySource(sources);
	if (depths !== undefined && !isSatellite && vectorState.features.bathymetry) {
		addFeature('bathymetry', depths);
	}
	add('elevation', 'elevation');
	return urls;
}

/**
 * A snippet for tiles from a PMTiles archive, with a note on the protocol the page has to register:
 * `inlineSources` leaves the archive for MapLibre to read.
 */
function withProtocolNote(code: string): string {
	return [
		'// The tiles come from a PMTiles archive, which MapLibre reads through a protocol:',
		"//   import { Protocol } from 'pmtiles';",
		"//   maplibregl.addProtocol('pmtiles', new Protocol().tile);",
		code,
	].join('\n');
}

/**
 * A runnable `@versatiles/style` snippet for the current style.
 *
 * `target` picks the form: an ES module for a project with a bundler, or the `<script>` tag and
 * `VersaTilesStyle` global that a plain HTML page needs.
 */
export function styleCode(
	styleKey: StyleKey,
	vectorState: VectorState,
	satelliteState: SatelliteState,
	config: SourceConfig,
	sources: StyleSources,
	target: CodeTarget = 'npm'
): string {
	const schema = sources.schema ?? 'shortbread';
	// `toCode` must see URLs only, never the loaded TileJSONs: the snippet loads its own.
	const urls = codeUrls(styleKey, vectorState, satelliteState, config, sources);
	const code =
		styleKey === 'satellite'
			? satellite.toCode(
					{ ...satelliteOptions(satelliteState, config.assets, sources), urls },
					{ target }
				)
			: VECTOR_BUILDERS[schema].style.toCode(
					{ ...vectorOptions(styleKey, vectorState, config.assets, sources), urls } as never,
					{ target }
				);
	return Object.values(urls).some(isPMTilesUrl) ? withProtocolNote(code) : code;
}

/** The key under which an exported style records the tile sources it was built for. */
export const METADATA_SOURCES_KEY = 'versatiles:sources';

/**
 * The style as it is exported: the built style, plus a record in its `metadata` of the options it came
 * from, so that importing it again restores exactly these settings.
 *
 * Without it, reading a style.json back means reconstructing the options from what the style draws —
 * what `@versatiles/style/migrate` does for foreign styles, and necessarily approximate. The options
 * written here are the minimal ones, the same few hundred bytes the URL hash carries.
 *
 * The options say nothing of where the tiles come from, so the sources are recorded next to them.
 */
export function styleForExport(
	style: StyleSpecification,
	styleKey: StyleKey,
	minimal: Record<string, unknown>,
	schema: VectorSchema = 'shortbread',
	sources?: ChosenSources
): StyleSpecification {
	const options = styleKey === 'satellite' ? minimal : { ...minimal, theme: styleKey };
	return {
		...style,
		metadata: styleMetadata(
			styleKey === 'satellite' ? 'satellite' : VECTOR_BUILDERS[schema].name,
			options,
			sources
				? { ...(style.metadata as object), [METADATA_SOURCES_KEY]: serializeSources(sources) }
				: style.metadata
		),
	} as StyleSpecification;
}
