import { fetchFontFaces, fetchTileJSON, guessSchema, osm } from '@versatiles/style';
import type { FontFaceInfo, TileJSONSpecification } from '@versatiles/style';
import { isPMTilesUrl, loadArchiveTileJSON, pmtilesUrl } from './pmtiles';

export type SourceName =
	'vector' | 'satellite' | 'elevation' | 'landcover' | 'contours' | 'bathymetry';

/**
 * Where a style gets its tiles and assets from. The tile sources are TileJSON URLs, or the `pmtiles://`
 * URLs of PMTiles archives; one that is left out is not available. `assets` is the base URL of the server
 * the glyphs, the sprites and the font list come from, which need not be the one serving the tiles.
 */
export interface SourceConfig {
	vector?: string;
	/** The schema of the vector tiles, for tiles whose layers do not tell it. */
	schema?: VectorSchema;
	satellite?: string;
	elevation?: string;
	/**
	 * The land cover drawn under Shortbread tiles at the zooms where they have little land. Shortbread
	 * tiles that carry it themselves need none.
	 */
	landcover?: string;
	/** The contour lines drawn over Shortbread tiles, which may carry them themselves, and imagery. */
	contours?: string;
	/** The water depths drawn in the ocean of Shortbread tiles, which may carry them themselves. */
	bathymetry?: string;
	assets: string;
}

/** The vector tile schemas the styler has a style for. */
export type VectorSchema = 'shortbread' | 'openmaptiles' | 'protomaps';

/**
 * The schema of a vector tileset, read from its layers; `undefined` when it is none the styler builds a
 * style for. Mapbox tiles are such a tileset, and so is the land cover on its own, which only goes under
 * Shortbread.
 */
export function vectorSchema(tileJSON: TileJSONSpecification): VectorSchema | undefined {
	const guess = guessSchema(tileJSON);
	return guess.type === 'vector' && isVectorSchema(guess.schema) ? guess.schema : undefined;
}

/** Whether a name is one of the schemas the styler has a style for. */
function isVectorSchema(name: string | undefined): name is VectorSchema {
	return name !== undefined && Object.prototype.hasOwnProperty.call(SCHEMA_LABELS, name);
}

/** A loaded TileJSON, or `null` when the source is not configured or its server does not provide it. */
export type LoadedTileJSON = TileJSONSpecification | null;

export interface LoadedSources {
	readonly config: SourceConfig;
	readonly vector: Promise<LoadedTileJSON>;
	readonly satellite: Promise<LoadedTileJSON>;
	readonly elevation: Promise<LoadedTileJSON>;
	readonly landcover: Promise<LoadedTileJSON>;
	readonly contours: Promise<LoadedTileJSON>;
	readonly bathymetry: Promise<LoadedTileJSON>;
	/** The font faces the assets server publishes; fetched on the first call only. */
	fontFaces(): Promise<FontFaceInfo[] | undefined>;
}

/** The VersaTiles server other providers get their glyphs and sprites from: they have none of their own. */
export const VERSATILES_ASSETS = 'https://tiles.versatiles.org';
export const OPENFREEMAP_TILES = 'https://tiles.openfreemap.org/planet';
export const MAPTERHORN_TILES = 'https://tiles.mapterhorn.com/tilejson.json';
/**
 * The mirror of the Protomaps basemap on Source Cooperative: the only build that any page may read.
 * Protomaps asks not to rely on it, so the archive is a field in the sidebar.
 */
export const PROTOMAPS_ARCHIVE = 'https://data.source.coop/protomaps/openstreetmap/v4.pmtiles';

/** Whose tiles a style is built from. */
export type Provider = 'versatiles' | 'openfreemap' | 'protomaps' | 'custom';

/**
 * The sources of OpenFreeMap: vector tiles in the OpenMapTiles schema and nothing else, so elevation
 * is another server's, if any, and the assets are those of VersaTiles.
 */
export function openFreeMapSources(elevation?: string): SourceConfig {
	return {
		vector: OPENFREEMAP_TILES,
		...(elevation ? { elevation } : {}),
		assets: VERSATILES_ASSETS,
	};
}

/**
 * The sources of a Protomaps basemap: a PMTiles archive of vector tiles in the Protomaps schema. As with
 * OpenFreeMap, everything else comes from elsewhere.
 */
export function protomapsSources(archive: string = PROTOMAPS_ARCHIVE): SourceConfig {
	return { vector: pmtilesUrl(archive), assets: VERSATILES_ASSETS };
}

/**
 * The provider whose sources a config is: a VersaTiles server, or the vector tiles of OpenFreeMap or of a
 * Protomaps archive with nothing but elevation added. Anything else is a custom set of sources.
 */
export function providerOf(config: SourceConfig): Provider {
	if (same(config, versatilesSources(config.assets))) return 'versatiles';
	const { vector, elevation: _elevation, ...rest } = config;
	if (vector !== undefined && same(rest, { assets: VERSATILES_ASSETS })) {
		if (vector === OPENFREEMAP_TILES) return 'openfreemap';
		if (isPMTilesUrl(vector)) return 'protomaps';
	}
	return 'custom';
}

function same(a: unknown, b: unknown): boolean {
	return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * A source address as someone types it: the address of a TileJSON, or of a PMTiles archive, which is
 * told by its file name and gets the `pmtiles://` scheme. Empty text is no source.
 */
export function sourceUrl(text: string): string | undefined {
	const url = text.trim();
	if (url === '') return undefined;
	return /\.pmtiles([?#]|$)/i.test(url) ? pmtilesUrl(url) : url;
}

/**
 * What the TileJSON of a known source leaves out.
 *
 * Mapterhorn names no `maxzoom`, and covers the world to zoom 12 only: deeper tiles exist where it has
 * finer data, and are a 404 everywhere else. Without a `maxzoom` MapLibre asks for them.
 */
const TILEJSON_DEFAULTS: Record<string, Partial<TileJSONSpecification>> = {
	[MAPTERHORN_TILES]: { maxzoom: 12 },
};

/** The addresses of tile sources, by what they are used for. */
export type SourceUrls = Partial<Record<SourceName, string>>;

/**
 * The tilesets of a VersaTiles server: what each name starts with, as a pattern, and the name it has by
 * default.
 */
const TILESETS: Record<SourceName, { base: string; name: string }> = {
	vector: { base: 'osm', name: 'osm-vector' },
	satellite: { base: 'satellite', name: 'satellite-raster' },
	elevation: { base: 'elevation', name: 'elevation-raster' },
	landcover: { base: 'landcover', name: 'landcover-vector' },
	contours: { base: 'contours?', name: 'contour-vector' },
	bathymetry: { base: 'bathymetry', name: 'bathymetry-vector' },
};

/**
 * The sources of a VersaTiles server: its tilesets `osm-vector`, `satellite-raster`,
 * `elevation-raster`, `landcover-vector`, `contour-vector` and `bathymetry-vector`, and its assets.
 * A server that has a tileset under another name says so in `tilesets`, by the address of its TileJSON,
 * which may be relative to the origin. An origin that is no URL has no tiles.
 */
export function versatilesSources(origin: string, tilesets: SourceUrls = {}): SourceConfig {
	try {
		new URL(origin);
	} catch {
		return { assets: origin };
	}
	const tileJSON = (name: SourceName) => {
		const url = tilesets[name] ?? `/tiles/${TILESETS[name].name}/tiles.json`;
		return isPMTilesUrl(url) ? url : new URL(url, origin).href;
	};
	return {
		vector: tileJSON('vector'),
		satellite: tileJSON('satellite'),
		elevation: tileJSON('elevation'),
		landcover: tileJSON('landcover'),
		contours: tileJSON('contours'),
		bathymetry: tileJSON('bathymetry'),
		assets: origin,
	};
}

/**
 * The tilesets in a VersaTiles server's list of names, by what they are used for, as paths of their
 * TileJSON. A name may carry the format or not, in the plural or not, and a version after a dot:
 * `osm`, `osm-vector`, `osm-vectors` and `osm-vector.20251201` are all vector tiles. Of several, the
 * default name is taken, else the last in sort order, which is the newest version. A tileset the list
 * has no name for is left out.
 */
export function tilesetsFromIndex(names: readonly string[]): SourceUrls {
	const urls: SourceUrls = {};
	for (const source of Object.keys(TILESETS) as SourceName[]) {
		const { base, name } = TILESETS[source];
		const pattern = new RegExp(`^${base}(-(vector|raster)s?)?(\\..+)?$`);
		const matches = names.filter((candidate) => pattern.test(candidate)).sort();
		const picked = matches.includes(name) ? name : matches[matches.length - 1];
		if (picked !== undefined) urls[source] = `/tiles/${encodeURIComponent(picked)}/tiles.json`;
	}
	return urls;
}

/**
 * The tilesets the VersaTiles server at an origin lists in `/tiles/index.json`, as `tilesetsFromIndex`
 * picks them. A server that has no such list, or not one of names, lists none.
 */
export async function fetchTilesetIndex(origin: string): Promise<SourceUrls> {
	try {
		const response = await fetch(new URL('/tiles/index.json', origin));
		if (!response.ok) return {};
		const names: unknown = await response.json();
		if (!Array.isArray(names)) return {};
		return tilesetsFromIndex(names.filter((name): name is string => typeof name === 'string'));
	} catch {
		return {};
	}
}

/**
 * Starts loading everything the styler needs from its sources.
 *
 * The TileJSONs are fetched in parallel right away: they decide which styles are available, and the
 * first style can only be built once its TileJSON is in (VersaTiles servers publish relative tile URLs,
 * which MapLibre cannot resolve). A source that fails to load counts as unavailable, and so does one
 * that holds the wrong kind of tiles: imagery where vector tiles belong, or the other way round, or
 * anything but land cover, contour lines or water depths where those belong.
 * Repeated requests for the same URL are served from `@versatiles/style`'s response cache.
 *
 * `settled` is the config these sources end up as while that is still being found out: a VersaTiles
 * server's list of tilesets may give a source another address. A source that fails waits for it, and
 * counts as unavailable only if it keeps its address; otherwise it stays loading, as the sources at the
 * other address replace these.
 */
export function loadSources(config: SourceConfig, settled?: Promise<SourceConfig>): LoadedSources {
	const fits = (name: SourceName, tileJSON: TileJSONSpecification): boolean => {
		if (name === 'landcover') return osm.supportsLandcover(tileJSON);
		if (name === 'contours') return osm.supportsContours(tileJSON);
		if (name === 'bathymetry') return osm.supportsBathymetry(tileJSON);
		return 'vector_layers' in tileJSON === (name === 'vector');
	};
	const load = (name: SourceName): Promise<LoadedTileJSON> => {
		const url = config[name];
		if (url === undefined) return Promise.resolve(null);
		return (isPMTilesUrl(url) ? loadArchiveTileJSON(url) : fetchTileJSON(url))
			.then((tileJSON) =>
				fits(name, tileJSON)
					? ({ ...TILEJSON_DEFAULTS[url], ...tileJSON } as TileJSONSpecification)
					: null
			)
			.catch(() => null)
			.then((tileJSON) => (tileJSON === null && settled ? missing(name, url, settled) : tileJSON));
	};
	/** A failed source, once it is known to stay at its address; one that moves never settles here. */
	const missing = async (
		name: SourceName,
		url: string,
		final: Promise<SourceConfig>
	): Promise<LoadedTileJSON> => {
		const settledConfig = await final.catch(() => config);
		return settledConfig[name] === url ? null : new Promise<never>(() => {});
	};

	let fontFaces: Promise<FontFaceInfo[] | undefined> | undefined;

	return {
		config,
		vector: load('vector'),
		satellite: load('satellite'),
		elevation: load('elevation'),
		landcover: load('landcover'),
		contours: load('contours'),
		bathymetry: load('bathymetry'),
		fontFaces: () => (fontFaces ??= fetchFontFaces({ base: config.assets }).catch(() => undefined)),
	};
}

/** What a row of the tile sources says about its source. */
export interface SourceStatus {
	state: 'none' | 'loading' | 'ok' | 'error';
	text: string;
}

const SCHEMA_LABELS: Record<VectorSchema, string> = {
	shortbread: 'Shortbread',
	openmaptiles: 'OpenMapTiles',
	protomaps: 'Protomaps',
};

/** The schemas as options of a select. */
export const SCHEMA_OPTIONS = Object.entries(SCHEMA_LABELS).map(([value, label]) => ({
	value,
	label,
}));

/**
 * The state of a source, from its address and what loading it gave: `undefined` while it loads, `null`
 * when it failed. A loaded source is described by its zoom range, and vector tiles by their schema
 * and languages as well.
 */
export function sourceStatus(
	name: SourceName,
	url: string | undefined,
	tileJSON: LoadedTileJSON | undefined,
	schema?: VectorSchema
): SourceStatus {
	if (url === undefined) return { state: 'none', text: 'None' };
	if (tileJSON === undefined) return { state: 'loading', text: 'Loading…' };
	if (tileJSON === null) {
		const kind = {
			vector: 'vector',
			satellite: 'image',
			elevation: 'elevation',
			landcover: 'land cover',
			contours: 'contour',
			bathymetry: 'water depth',
		}[name];
		return { state: 'error', text: `No ${kind} tiles could be loaded from this address.` };
	}
	const parts: string[] = [];
	if (name === 'vector') {
		const known = schema ?? vectorSchema(tileJSON);
		parts.push(known ? SCHEMA_LABELS[known] : 'Unknown schema');
	}
	if (tileJSON.maxzoom !== undefined) {
		parts.push(`zoom ${tileJSON.minzoom ?? 0}–${tileJSON.maxzoom}`);
	}
	if (name === 'vector') {
		const languages = osm.languages(tileJSON).length;
		if (languages > 0) parts.push(`${languages} language${languages === 1 ? '' : 's'}`);
	}
	return { state: 'ok', text: parts.join(' · ') || 'Available' };
}

/** The sources in use and the provider they were chosen as. */
export interface ChosenSources {
	provider: Provider;
	config: SourceConfig;
}

const PROVIDER_NAMES: readonly Provider[] = ['versatiles', 'openfreemap', 'protomaps', 'custom'];

/**
 * The chosen sources as plain data, for a link and for the record in an exported style. A VersaTiles
 * server is its origin alone: its tilesets follow from it.
 */
export function serializeSources({ provider, config }: ChosenSources): Record<string, unknown> {
	if (provider === 'versatiles') return { provider, origin: config.assets };
	return { provider, ...config };
}

/**
 * The chosen sources from data that may come from anywhere: a link, a file. `undefined` for anything
 * that is not a set of sources.
 */
export function parseSources(value: unknown): ChosenSources | undefined {
	if (value === null || typeof value !== 'object' || Array.isArray(value)) return undefined;
	const data = value as Record<string, unknown>;
	const text = (key: string) => (typeof data[key] === 'string' ? (data[key] as string) : undefined);

	if (data.provider === 'versatiles') {
		const origin = text('origin');
		return origin ? { provider: 'versatiles', config: versatilesSources(origin) } : undefined;
	}

	const assets = text('assets');
	if (!assets) return undefined;
	const config: SourceConfig = { assets };
	for (const name of Object.keys(TILESETS) as SourceName[]) {
		const url = text(name);
		if (url) config[name] = url;
	}
	const schema = text('schema');
	if (schema && isVectorSchema(schema)) config.schema = schema;
	const provider = PROVIDER_NAMES.find((name) => name === data.provider);
	return { provider: provider ?? providerOf(config), config };
}
