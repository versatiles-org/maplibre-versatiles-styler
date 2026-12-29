import { describe, it, expect, vi, afterEach } from 'vitest';
import { osm, readStyleOptions, satellite } from '@versatiles/style';
import { omt } from '@versatiles/style/omt';
import { protomaps } from '@versatiles/style/protomaps';
import type { TileJSONSpecification } from '@versatiles/style';
import {
	PALETTES,
	toStyleKey,
	styleName,
	quickStyleKeys,
	themeRows,
	themeGroups,
	vectorDefaults,
	satelliteDefaults,
	overlayDefaults,
	editVectorColor,
	editOverlayColor,
	vectorStateFromConfig,
	migrateConfig,
	satelliteStateFromConfig,
	buildVectorStyle,
	buildSatelliteStyle,
	codeTargets,
	bathymetryAvailable,
	contoursAvailable,
	containerBackground,
	inspectSources,
	landcoverAvailable,
	minimalConfig,
	configChangeCount,
	configChanges,
	themeSwatch,
	styleCode,
	styleForExport,
	METADATA_SOURCES_KEY,
	type StyleSources,
} from './config';
import {
	openFreeMapSources,
	protomapsSources,
	versatilesSources,
	MAPTERHORN_TILES,
} from './sources';

const ORIGIN = 'https://tiles.example.org';
const CONFIG = versatilesSources(ORIGIN);

function tileJSON(name: string, extra: Partial<TileJSONSpecification> = {}): TileJSONSpecification {
	return {
		tilejson: '3.0.0',
		tiles: [`${ORIGIN}/tiles/${name}/{z}/{x}/{y}`],
		minzoom: 0,
		maxzoom: 14,
		...extra,
	} as TileJSONSpecification;
}

const osmTileJSON = tileJSON('osm-vector', {
	vector_layers: [{ id: 'land', fields: { kind: 'String' }, minzoom: 10, maxzoom: 14 }],
} as Partial<TileJSONSpecification>);
/** The land cover on its own, as a VersaTiles server has it in `landcover-vector`. */
const landcoverTileJSON = tileJSON('landcover-vector', {
	maxzoom: 10,
	vector_layers: [{ id: 'landcover', fields: { kind: 'String' }, minzoom: 0, maxzoom: 10 }],
} as Partial<TileJSONSpecification>);
/** Shortbread tiles that carry the land cover themselves. */
const mergedTileJSON = tileJSON('osm-vector', {
	vector_layers: [
		{ id: 'land', fields: { kind: 'String' }, minzoom: 10, maxzoom: 14 },
		{ id: 'landcover', fields: { kind: 'String' }, minzoom: 0, maxzoom: 7 },
	],
} as Partial<TileJSONSpecification>);
const omtTileJSON = tileJSON('omt', { vector_layers: [] } as Partial<TileJSONSpecification>);
const satelliteTileJSON = tileJSON('satellite-raster');
const elevationTileJSON = tileJSON('elevation-raster');

const allSources: StyleSources = {
	vector: osmTileJSON,
	satellite: satelliteTileJSON,
	elevation: elevationTileJSON,
};

afterEach(() => {
	vi.restoreAllMocks();
});

/**
 * The options recorded in an exported style. The style has MapLibre's type, and the library reads its
 * own, whose version of the style specification may be an older one.
 */
function recordedOptions(style: ReturnType<typeof styleForExport>) {
	return readStyleOptions(style as Parameters<typeof readStyleOptions>[0]);
}

describe('toStyleKey', () => {
	it('accepts every theme and satellite', () => {
		for (const key of [...PALETTES, 'satellite']) expect(toStyleKey(key)).toBe(key);
	});

	it('maps v5 style keys to their themes', () => {
		expect(toStyleKey('colorful')).toBe('colorful');
		expect(toStyleKey('eclipse')).toBe('colorful-dark');
		expect(toStyleKey('graybeard')).toBe('gray');
		expect(toStyleKey('neutrino')).toBe('muted');
		expect(toStyleKey('shadow')).toBe('gray-dark');
	});

	it('rejects anything else', () => {
		expect(toStyleKey('nonexistent')).toBeUndefined();
		expect(toStyleKey('toString')).toBeUndefined();
		expect(toStyleKey(null)).toBeUndefined();
		expect(toStyleKey(undefined)).toBeUndefined();
	});
});

describe('styleName', () => {
	it('reads the dark themes as two words', () => {
		expect(styleName('colorful')).toBe('colorful');
		expect(styleName('gray-dark')).toBe('gray dark');
		expect(styleName('satellite')).toBe('satellite');
	});
});

describe('quickStyleKeys', () => {
	afterEach(() => vi.restoreAllMocks());

	it('is no bar unless the page asks for one', () => {
		expect(quickStyleKeys(undefined)).toBeUndefined();
		expect(quickStyleKeys(false)).toBeUndefined();
	});

	it('offers light, dark and satellite for `true`', () => {
		expect(quickStyleKeys(true)).toEqual(['colorful', 'colorful-dark', 'satellite']);
	});

	it('keeps the order of a list, each style once, with the v5 names mapped', () => {
		expect(quickStyleKeys(['satellite', 'gray', 'shadow', 'gray'])).toEqual([
			'satellite',
			'gray',
			'gray-dark',
		]);
	});

	it('leaves out the names it does not know, with a warning', () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		expect(quickStyleKeys(['gray', 'nonexistent'])).toEqual(['gray']);
		expect(warn).toHaveBeenCalledWith('quickStyles: there is no style "nonexistent"');
		// a list with nothing to offer is no bar
		expect(quickStyleKeys(['nonexistent'])).toBeUndefined();
		expect(quickStyleKeys([])).toBeUndefined();
	});
});

describe('containerBackground', () => {
	it('is white for light themes, black for dark themes and satellite', () => {
		expect(containerBackground('colorful')).toBe('#ffffff');
		expect(containerBackground('toner')).toBe('#ffffff');
		expect(containerBackground('colorful-dark')).toBe('#000000');
		expect(containerBackground('gray-dark')).toBe('#000000');
		expect(containerBackground('satellite')).toBe('#000000');
		expect(containerBackground('fnord')).toBe('#000000');
		expect(containerBackground('protozoa')).toBe('#ffffff');
	});
});

describe('themeRows', () => {
	it('pairs every light theme with its dark theme, in palette order', () => {
		expect(themeRows([...PALETTES, 'satellite']).slice(0, 5)).toEqual([
			{ name: 'colorful', light: 'colorful', dark: 'colorful-dark' },
			{ name: 'natural', light: 'natural', dark: 'natural-dark' },
			{ name: 'muted', light: 'muted', dark: 'muted-dark' },
			{ name: 'gray', light: 'gray', dark: 'gray-dark' },
			{ name: 'toner', light: 'toner', dark: 'toner-dark' },
		]);
	});

	it('leaves out satellite, and gives no rows without themes', () => {
		expect(themeRows(['satellite'])).toEqual([]);
		expect(themeRows([])).toEqual([]);
	});

	it('keeps a row whose light or dark theme is missing', () => {
		expect(themeRows(['gray-dark'])).toEqual([{ name: 'gray', dark: 'gray-dark' }]);
	});

	it('puts a dark theme without a light one in the dark column', () => {
		expect(themeRows(['fnord', 'protozoa'])).toEqual([
			{ name: 'fnord', dark: 'fnord' },
			{ name: 'protozoa', light: 'protozoa' },
		]);
	});
});

describe('themeGroups', () => {
	it('splits the themes into the own palettes, the lookalikes and satellite', () => {
		const groups = themeGroups([...PALETTES, 'satellite']);
		expect(groups.own.map((row) => row.name)).toEqual([
			'colorful',
			'natural',
			'muted',
			'gray',
			'toner',
		]);
		expect(groups.own[3]).toEqual({ name: 'gray', light: 'gray', dark: 'gray-dark' });
		expect(groups.lookalikes).toEqual(PALETTES.slice(10));
		expect(groups.lookalikes).toContain('positrino-dark');
		expect(groups.satellite).toBe(true);
	});

	it('is empty without style keys', () => {
		expect(themeGroups([])).toEqual({ own: [], lookalikes: [], satellite: false });
		expect(themeGroups(['satellite'])).toEqual({ own: [], lookalikes: [], satellite: true });
	});
});

describe('defaults', () => {
	it('vector defaults are the resolved options of the theme, without theme and urls', () => {
		const defaults = vectorDefaults('gray-dark');
		const { theme: _theme, urls: _urls, ...resolved } = osm.resolveOptions({ theme: 'gray-dark' });
		// The land cover is on wherever the tiles have one, which `osm` can't know.
		expect(defaults).toEqual({ ...resolved, features: { ...resolved.features, landcover: true } });
		expect(defaults).not.toHaveProperty('theme');
		expect(defaults).not.toHaveProperty('urls');
	});

	it('themes have their own colours', () => {
		expect(vectorDefaults('colorful').colors).not.toEqual(vectorDefaults('colorful-dark').colors);
	});

	it('satellite defaults are the resolved options without urls', () => {
		const { urls: _urls, ...resolved } = satellite.resolveOptions();
		expect(satelliteDefaults()).toEqual(resolved);
	});
});

describe('overlayDefaults', () => {
	it('gives the overlay of a theme, with the imagery treatment', () => {
		const gray = overlayDefaults('gray');
		expect(gray).toEqual(satelliteDefaults().osmOverlay);
		const colorful = overlayDefaults('colorful');
		expect(colorful.theme).toBe('colorful');
		expect(colorful.colors.water).toBe(vectorDefaults('colorful').colors.water);
		// The treatment lightens every label token for legibility over imagery — tinted from the
		// theme rather than flat white, so the basemap's dark ink is gone either way.
		expect(colorful.colors.label).toBe('#E2E2F8');
		expect(colorful.colors.label).not.toBe(vectorDefaults('colorful').colors.label);
		expect(colorful.text).toEqual(gray.text);
	});
});

describe('state from hash config', () => {
	it('applies valid options on top of the theme', () => {
		const state = vectorStateFromConfig('muted', { colors: { water: '#ff0000' } });
		expect(state.colors.water).toBe('#ff0000');
		expect(state.colors.land).toBe(vectorDefaults('muted').colors.land);
	});

	it('falls back to the theme defaults for v5 options', () => {
		vi.spyOn(console, 'warn').mockImplementation(() => {});
		const state = vectorStateFromConfig('gray', { textScale: 2, fonts: { regular: 'x' } });
		expect(state).toEqual(vectorDefaults('gray'));
		expect(console.warn).toHaveBeenCalled();
	});

	it('falls back to the theme defaults for pre-release v6 text and layout options', () => {
		vi.spyOn(console, 'warn').mockImplementation(() => {});
		expect(vectorStateFromConfig('gray', { text: { fonts: 'fira_sans_regular' } })).toEqual(
			vectorDefaults('gray')
		);
		expect(vectorStateFromConfig('gray', { layout: { scale: 2 } })).toEqual(vectorDefaults('gray'));
	});

	it('never takes theme or urls from the config', () => {
		const state = vectorStateFromConfig('gray', {
			theme: 'toner',
			urls: { base: 'https://evil.example' },
		});
		expect(state.colors).toEqual(vectorDefaults('gray').colors);
		expect(state).not.toHaveProperty('urls');
	});

	it('takes the land cover from the config only when it switches it off', () => {
		const landcover = (config: Record<string, unknown> | null) =>
			vectorStateFromConfig('gray', config).features.landcover;
		expect(landcover(null)).toBe(true);
		expect(landcover({})).toBe(true);
		expect(landcover({ features: { landcover: true } })).toBe(true);
		expect(landcover({ features: { landcover: false } })).toBe(false);
	});

	it('falls back to satellite defaults for v5 options', () => {
		vi.spyOn(console, 'warn').mockImplementation(() => {});
		expect(satelliteStateFromConfig({ rasterOpacity: 0.5 })).toEqual(satelliteDefaults());
		expect(satelliteStateFromConfig({ raster: { opacity: 0.5 } }).raster.opacity).toBe(0.5);
		expect(satelliteStateFromConfig(null)).toEqual(satelliteDefaults());
	});

	it('reads the sun of a v6 link as a light with the values of that sun', () => {
		expect(vectorStateFromConfig('gray', { sun: true }).light).toEqual({
			direction: 210,
			altitude: 60,
			fixedToScreen: true,
			color: '#ffffff',
			intensity: 0.5,
		});
		expect(
			satelliteStateFromConfig({ sun: { direction: 90, anchor: 'map', intensity: 0.8 } }).light
		).toMatchObject({ direction: 90, altitude: 60, fixedToScreen: false, intensity: 0.8 });
	});

	it('reads the hillshade anchor of a v6 link as a light that turns with the map, or not', () => {
		const state = vectorStateFromConfig('gray', {
			features: { hillshade: { anchor: 'map', shadowColor: '#ff0000' } },
		});
		expect(state.light).toMatchObject({ direction: 315, fixedToScreen: false });
		expect(
			vectorStateFromConfig('gray', { features: { hillshade: { anchor: 'viewport' } } }).light
		).toMatchObject({ fixedToScreen: true });
		expect(state.features.hillshade).toMatchObject({ shadowColor: '#ff0000' });
		expect(state.features.hillshade).not.toHaveProperty('anchor');

		const both = vectorStateFromConfig('gray', {
			sun: { anchor: 'viewport' },
			features: { hillshade: { anchor: 'map' } },
		});
		expect(both.light).toMatchObject({ fixedToScreen: true });
	});

	it('leaves a link without sun or hillshade anchor alone', () => {
		const config = { light: false, features: { hillshade: true } };
		expect(migrateConfig(config)).toBe(config);
		expect(vectorStateFromConfig('gray', config).light).toBe(false);
	});
});

describe('buildVectorStyle', () => {
	it('builds the theme with inlined sources — no TileJSON url left for MapLibre', () => {
		const style = buildVectorStyle('muted', vectorDefaults('muted'), ORIGIN, allSources);
		expect(style.name).toBe('versatiles-muted');
		const source = style.sources['versatiles-shortbread'] as { url?: string; tiles?: string[] };
		expect(source.url).toBeUndefined();
		expect(source.tiles).toEqual(osmTileJSON.tiles);
	});

	it('resolves glyphs and sprites against the origin', () => {
		const style = buildVectorStyle('colorful', vectorDefaults('colorful'), ORIGIN, allSources);
		expect(style.glyphs).toContain(ORIGIN);
		expect(JSON.stringify(style.sprite)).toContain(ORIGIN);
	});

	it('draws the land cover from a tileset of its own', () => {
		const state = vectorDefaults('colorful');
		const style = buildVectorStyle('colorful', state, ORIGIN, {
			vector: osmTileJSON,
			landcover: landcoverTileJSON,
		});
		expect(style).toEqual(
			osm({
				...state,
				features: { ...state.features, landcover: true },
				urls: { base: ORIGIN, osm: osmTileJSON, landcover: landcoverTileJSON },
			})
		);
		expect(style.sources['versatiles-landcover']).toBeDefined();
		expect(style.layers.some((layer) => layer.id.startsWith('landcover-'))).toBe(true);
	});

	it('draws the land cover that the vector tiles carry themselves', () => {
		const state = vectorDefaults('colorful');
		const style = buildVectorStyle('colorful', state, ORIGIN, {
			vector: mergedTileJSON,
			landcover: landcoverTileJSON,
		});
		expect(style).toEqual(
			osm({
				...state,
				features: { ...state.features, landcover: true },
				urls: { base: ORIGIN, osm: mergedTileJSON, landcover: mergedTileJSON },
			})
		);
		expect(style.sources['versatiles-landcover']).toBeUndefined();
	});

	it('draws no land cover where the tiles have none, though the state switches it on', () => {
		const state = vectorDefaults('colorful');
		const plain = { ...state, features: { ...state.features, landcover: false } };
		const expected = osm({ ...plain, urls: { base: ORIGIN, osm: osmTileJSON } });
		expect(buildVectorStyle('colorful', state, ORIGIN, { vector: osmTileJSON })).toEqual(expected);
		// A tileset in place of the land cover that is none.
		expect(
			buildVectorStyle('colorful', state, ORIGIN, { vector: osmTileJSON, landcover: osmTileJSON })
		).toEqual(expected);
	});

	it('draws no land cover where the state switches it off', () => {
		const state = vectorDefaults('colorful');
		state.features.landcover = false;
		const expected = osm({ ...state, urls: { base: ORIGIN, osm: osmTileJSON } });
		const sources = { vector: osmTileJSON, landcover: landcoverTileJSON };
		expect(buildVectorStyle('colorful', state, ORIGIN, sources)).toEqual(expected);
		const merged = buildVectorStyle('colorful', state, ORIGIN, { vector: mergedTileJSON });
		expect(merged.layers.some((layer) => layer.id.startsWith('landcover-'))).toBe(false);
	});

	it('tells whether there is land cover to switch', () => {
		expect(landcoverAvailable({ vector: osmTileJSON })).toBe(false);
		expect(landcoverAvailable({ vector: osmTileJSON, landcover: landcoverTileJSON })).toBe(true);
		expect(landcoverAvailable({ vector: mergedTileJSON })).toBe(true);
		expect(landcoverAvailable({ vector: omtTileJSON, schema: 'openmaptiles' })).toBe(false);
		expect(landcoverAvailable({ vector: omtTileJSON, schema: 'protomaps' })).toBe(true);
	});

	it('leaves terrain and hillshade out while there is no elevation source', () => {
		const state = vectorDefaults('colorful');
		state.features.terrain = { exaggeration: 1 };
		const without = buildVectorStyle('colorful', state, ORIGIN, { vector: osmTileJSON });
		const withElevation = buildVectorStyle('colorful', state, ORIGIN, allSources);
		expect(without.terrain).toBeUndefined();
		expect(withElevation.terrain).toBeDefined();
		expect(withElevation.sources.elevation).not.toHaveProperty('url');
	});
});

describe('vector tiles of another schema', () => {
	const state = vectorDefaults('colorful');
	state.features.landcover = true;

	/** The features of a state that `omt` and `protomaps` know: they throw on the others. */
	function sharedFeatures({ features }: typeof state) {
		const { contours: _contours, bathymetry: _bathymetry, ...shared } = features;
		return shared;
	}

	it('builds OpenMapTiles tiles with omt, which has no landcover', () => {
		const sources: StyleSources = {
			...allSources,
			vector: omtTileJSON,
			schema: 'openmaptiles',
			landcover: landcoverTileJSON,
		};
		const { landcover: _landcover, ...features } = sharedFeatures(state);
		expect(buildVectorStyle('gray', state, ORIGIN, sources)).toEqual(
			omt({
				...state,
				theme: 'gray',
				features,
				urls: { base: ORIGIN, omt: omtTileJSON, elevation: elevationTileJSON },
			})
		);
	});

	it('builds Protomaps tiles without their land cover where the state switches it off', () => {
		const off = vectorDefaults('gray');
		off.features.landcover = false;
		const sources: StyleSources = { vector: omtTileJSON, schema: 'protomaps' };
		expect(buildVectorStyle('gray', off, ORIGIN, sources)).toEqual(
			protomaps({
				...off,
				theme: 'gray',
				features: sharedFeatures(off),
				urls: { base: ORIGIN, protomaps: omtTileJSON },
			})
		);
	});

	it('builds Protomaps tiles with protomaps, which always has landcover', () => {
		const sources: StyleSources = {
			vector: omtTileJSON,
			schema: 'protomaps',
			landcover: landcoverTileJSON,
		};
		expect(buildVectorStyle('gray', vectorDefaults('gray'), ORIGIN, sources)).toEqual(
			protomaps({
				...vectorDefaults('gray'),
				theme: 'gray',
				features: { ...sharedFeatures(vectorDefaults('gray')), landcover: true },
				urls: { base: ORIGIN, protomaps: omtTileJSON },
			})
		);
	});

	it('carries the zoom range of the elevation tiles into the style', () => {
		const { hillshade } = osm.resolveOptions({ features: { hillshade: true } }).features;
		const shaded = { ...state, features: { ...state.features, hillshade } };
		const style = buildVectorStyle('gray', shaded, ORIGIN, {
			vector: omtTileJSON,
			schema: 'openmaptiles',
			elevation: tileJSON('elevation-raster', { maxzoom: 12 }),
		});
		expect(style.sources.elevation).toMatchObject({ type: 'raster-dem', maxzoom: 12 });
	});

	it('has a snippet for an npm project only: the browser bundle builds Shortbread tiles', () => {
		expect(codeTargets('gray')).toEqual(['npm', 'browser']);
		expect(codeTargets('gray', 'openmaptiles')).toEqual(['npm']);
		expect(codeTargets('gray', 'protomaps')).toEqual(['npm']);
		expect(codeTargets('satellite', 'openmaptiles')).toEqual(['npm', 'browser']);
		const sources: StyleSources = { vector: omtTileJSON, schema: 'openmaptiles' };
		expect(styleCode('gray', state, satelliteDefaults(), CONFIG, sources)).toContain(
			"import { omt } from '@versatiles/style/omt';"
		);
	});

	it('names the layers of the schema', () => {
		expect(inspectSources('colorful').layerGroups).toBe(osm.layerGroups);
		expect(inspectSources('colorful', 'openmaptiles').layerGroups).toBe(omt.layerGroups);
		expect(inspectSources('colorful', 'protomaps').textGroups).toBe(protomaps.textGroups);
		expect(inspectSources('satellite', 'protomaps').layerGroups).toBe(satellite.layerGroups);
	});

	it('records the builder of the schema in an exported style', () => {
		const style = buildVectorStyle('gray', state, ORIGIN, allSources);
		expect(recordedOptions(styleForExport(style, 'gray', {}))?.builder).toBe('osm');
		expect(recordedOptions(styleForExport(style, 'gray', {}, 'openmaptiles'))?.builder).toBe('omt');
		expect(recordedOptions(styleForExport(style, 'satellite', {}, 'protomaps'))?.builder).toBe(
			'satellite'
		);
	});

	it('leaves the overlay out of the satellite style: it is drawn from Shortbread tiles only', () => {
		const style = buildSatelliteStyle(satelliteDefaults(), ORIGIN, {
			...allSources,
			vector: omtTileJSON,
			schema: 'openmaptiles',
		});
		expect(style.sources['versatiles-shortbread']).toBeUndefined();
		expect(style.layers.some((layer) => layer.type === 'symbol')).toBe(false);
	});
});

describe('buildSatelliteStyle', () => {
	it('builds imagery with the overlay and inlined sources', () => {
		const style = buildSatelliteStyle(satelliteDefaults(), ORIGIN, allSources);
		const raster = style.sources.satellite as { url?: string; tiles?: string[] };
		expect(raster.url).toBeUndefined();
		expect(raster.tiles).toEqual(satelliteTileJSON.tiles);
		expect(style.sources['versatiles-shortbread']).toBeDefined();
	});

	it('drops the overlay when there is no OSM source', () => {
		const style = buildSatelliteStyle(satelliteDefaults(), ORIGIN, {
			satellite: satelliteTileJSON,
		});
		expect(style.sources['versatiles-shortbread']).toBeUndefined();
	});
});

describe('minimalConfig', () => {
	it('is empty for defaults', () => {
		expect(minimalConfig('colorful', vectorDefaults('colorful'), satelliteDefaults())).toEqual({});
		expect(minimalConfig('gray-dark', vectorDefaults('gray-dark'), satelliteDefaults())).toEqual(
			{}
		);
		expect(minimalConfig('satellite', vectorDefaults('colorful'), satelliteDefaults())).toEqual({});
	});

	it('keeps changes, without theme, urls or landcover', () => {
		const state = vectorDefaults('muted');
		state.colors.water = '#ff0000';
		state.text.places.cities.scale = 2;
		state.icon.scale = 2;
		state.features.landcover = true;
		expect(minimalConfig('muted', state, satelliteDefaults())).toEqual({
			colors: { water: '#ff0000' },
			text: { places: { cities: { scale: 2 } } },
			icon: { scale: 2 },
		});
	});

	it('round-trips through the hash config', () => {
		const state = vectorDefaults('natural-dark');
		state.recolor.tint = { color: '#00ff00', amount: 0 };
		state.text.language = 'user';
		state.features.hillshade = { ...state.features.hillshade, exaggeration: 0.1 } as never;
		state.layers.labels.water.rivers = false;
		state.layers.boundaries.state = { opacity: 0.5, dashed: [4, 2], width: 2 };
		state.layers.roads.footway.dashed = false;
		state.features.landcover = false;
		const config = minimalConfig('natural-dark', state, satelliteDefaults());
		expect(config.features).toMatchObject({ landcover: false });
		expect(config.layers).toEqual({
			labels: { water: { rivers: false } },
			boundaries: { state: { opacity: 0.5, dashed: [4, 2], width: 2 } },
			roads: { footway: { dashed: false } },
		});
		const restored = vectorStateFromConfig('natural-dark', config);
		expect(buildVectorStyle('natural-dark', restored, ORIGIN, allSources)).toEqual(
			buildVectorStyle('natural-dark', state, ORIGIN, allSources)
		);
	});

	it('round-trips satellite options with a full overlay and map options', () => {
		const state = satelliteDefaults();
		const overlay = overlayDefaults('toner');
		overlay.colors.labelWater = '#00ff00';
		overlay.text.places.cities.font = 'fira_sans_regular';
		overlay.text.streets.names.haloWidth = 3;
		overlay.layers.roads.motorways = 0.5;
		state.osmOverlay = overlay;
		state.projection = 'mercator';
		state.sky = { ...(state.sky as object), skyColor: '#123456' } as typeof state.sky;
		state.light = {
			direction: 90,
			altitude: 45,
			fixedToScreen: false,
			color: '#ffffff',
			intensity: 0.8,
		};
		const config = minimalConfig('satellite', vectorDefaults('colorful'), state);
		expect(config).toEqual({
			osmOverlay: {
				theme: 'toner',
				colors: { labelWater: '#00ff00' },
				text: {
					places: { cities: { font: 'fira_sans_regular' } },
					streets: { names: { haloWidth: 3 } },
				},
				layers: { roads: { motorways: 0.5 } },
			},
			projection: 'mercator',
			sky: { skyColor: '#123456' },
			light: { direction: 90, intensity: 0.8 },
		});
		const restored = satelliteStateFromConfig(config);
		expect(buildSatelliteStyle(restored, ORIGIN, allSources)).toEqual(
			buildSatelliteStyle(state, ORIGIN, allSources)
		);
	});

	it('minimises satellite options', () => {
		const state = satelliteDefaults();
		state.raster.opacity = 0.5;
		state.osmOverlay = false;
		expect(minimalConfig('satellite', vectorDefaults('colorful'), state)).toEqual({
			raster: { opacity: 0.5 },
			osmOverlay: false,
		});
	});
});

describe('styleCode', () => {
	it('emits a runnable snippet with the origin as base', () => {
		const state = vectorDefaults('toner');
		state.colors.water = '#ff0000';
		const code = styleCode('toner', state, satelliteDefaults(), CONFIG, allSources);
		expect(code).toContain("import { osm, inlineSources } from '@versatiles/style';");
		expect(code).toContain('theme: "toner"');
		expect(code).toContain('water: "#ff0000"');
		expect(code).toContain(`base: "${ORIGIN}"`);
		// never the loaded TileJSON
		expect(code).not.toContain('/{z}/{x}/{y}');
	});

	it('carries the detected landcover flag', () => {
		const code = styleCode('colorful', vectorDefaults('colorful'), satelliteDefaults(), CONFIG, {
			vector: osmTileJSON,
			landcover: landcoverTileJSON,
		});
		expect(code).toContain('landcover: true');
		// The server's own land cover is the one `osm` reads by default.
		expect(code).not.toContain('landcover: "');
	});

	it('leaves the land cover out where the state switches it off', () => {
		const state = vectorDefaults('colorful');
		state.features.landcover = false;
		const code = styleCode('colorful', state, satelliteDefaults(), CONFIG, {
			vector: mergedTileJSON,
		});
		expect(code).not.toContain('landcover');
	});

	it('names land cover from elsewhere', () => {
		const landcover = 'https://landcover.example.org/tiles.json';
		const code = styleCode(
			'colorful',
			vectorDefaults('colorful'),
			satelliteDefaults(),
			{ ...CONFIG, landcover },
			{ vector: osmTileJSON, landcover: landcoverTileJSON }
		);
		expect(code).toContain(`landcover: "${landcover}"`);
	});

	it('names the vector tiles as the land cover they carry', () => {
		const code = styleCode('colorful', vectorDefaults('colorful'), satelliteDefaults(), CONFIG, {
			vector: mergedTileJSON,
		});
		expect(code).toContain('landcover: true');
		expect(code).toContain(`landcover: "${CONFIG.vector}"`);
	});

	it('emits a satellite snippet', () => {
		const state = satelliteDefaults();
		state.raster.opacity = 0.5;
		const code = styleCode('satellite', vectorDefaults('colorful'), state, CONFIG, allSources);
		expect(code).toContain("import { satellite, inlineSources } from '@versatiles/style';");
		expect(code).toContain('opacity: 0.5');
	});
});

describe('styleCode for other sources', () => {
	const state = vectorDefaults('gray');

	it('names every source that is not the assets server\u2019s own', () => {
		const config = { ...CONFIG, satellite: 'https://imagery.example.org/tiles.json' };
		const code = styleCode('satellite', state, satelliteDefaults(), config, allSources);
		expect(code).toContain(`base: "${ORIGIN}"`);
		expect(code).toContain('satellite: "https://imagery.example.org/tiles.json"');
		expect(code).not.toContain('osm:');
		expect(code).not.toContain('elevation:');
	});

	it('names the elevation tiles added to OpenFreeMap', () => {
		const code = styleCode(
			'gray',
			state,
			satelliteDefaults(),
			openFreeMapSources(MAPTERHORN_TILES),
			{
				vector: omtTileJSON,
				elevation: elevationTileJSON,
				schema: 'openmaptiles',
			}
		);
		expect(code).toContain("import { omt } from '@versatiles/style/omt';");
		expect(code).toContain(`elevation: "${MAPTERHORN_TILES}"`);
	});

	it('says what MapLibre needs to read a PMTiles archive', () => {
		const code = styleCode('gray', state, satelliteDefaults(), protomapsSources(), {
			vector: omtTileJSON,
			schema: 'protomaps',
		});
		expect(code).toContain("maplibregl.addProtocol('pmtiles', new Protocol().tile);");
		expect(code).toContain("import { protomaps } from '@versatiles/style/protomaps';");
		expect(code).toContain('const style = await inlineSources(protomaps({');
		expect(code).toContain(
			'protomaps: "pmtiles://https://data.source.coop/protomaps/openstreetmap/v4.pmtiles"'
		);
	});
});

describe('contour lines', () => {
	const layer = { id: 'contours', fields: { ele: 'Number', level: 'Number' } };
	const own = tileJSON('contour-vector', {
		vector_layers: [layer],
	} as Partial<TileJSONSpecification>);
	const merged = tileJSON('osm-vector', {
		vector_layers: [{ id: 'land', fields: { kind: 'String' } }, layer],
	} as Partial<TileJSONSpecification>);
	const { contours } = osm.resolveOptions({ features: { contours: true } }).features;
	const vector = vectorDefaults('gray');
	vector.features.contours = contours;
	const imagery = satelliteDefaults();
	imagery.features.contours = contours;
	const lineSource = (style: ReturnType<typeof buildVectorStyle>) =>
		(style.layers.find(({ id }) => id === 'contour') as { source?: string } | undefined)?.source;

	it('are available from a tileset of their own or in Shortbread tiles', () => {
		const omtSources: StyleSources = { vector: omtTileJSON, schema: 'openmaptiles', contours: own };
		expect(contoursAvailable('gray', { vector: osmTileJSON })).toBe(false);
		expect(contoursAvailable('gray', { vector: osmTileJSON, contours: own })).toBe(true);
		expect(contoursAvailable('gray', { vector: merged })).toBe(true);
		expect(contoursAvailable('gray', omtSources)).toBe(false);
		expect(contoursAvailable('satellite', omtSources)).toBe(true);
	});

	it('are drawn from where they are, and only if switched on', () => {
		const build = (state: typeof vector, sources: StyleSources) =>
			lineSource(buildVectorStyle('gray', state, ORIGIN, sources));
		const sources = { vector: osmTileJSON, contours: own };
		expect(build(vectorDefaults('gray'), sources)).toBeUndefined();
		expect(build(vector, sources)).toBe('versatiles-contours');
		expect(build(vector, { vector: merged })).toBe('versatiles-shortbread');
		expect(build(vector, { vector: osmTileJSON })).toBeUndefined();
	});

	it('are drawn over satellite imagery, with or without the overlay', () => {
		const build = (state: typeof imagery, sources: StyleSources) =>
			lineSource(buildSatelliteStyle(state, ORIGIN, { satellite: satelliteTileJSON, ...sources }));
		const bare = { ...imagery, osmOverlay: false as const };
		expect(build(imagery, { vector: osmTileJSON, contours: own })).toBe('versatiles-contours');
		expect(build(bare, { contours: own })).toBe('versatiles-contours');
		expect(build(imagery, { vector: merged })).toBe('versatiles-shortbread');
		expect(build(bare, { vector: merged })).toBe('versatiles-contours');
		expect(build(imagery, { vector: osmTileJSON })).toBeUndefined();
	});

	it('are named in the code where the server has none under the usual name', () => {
		const code = (key: 'gray' | 'satellite', url: string | undefined, sources: StyleSources) =>
			styleCode(key, vector, imagery, { ...CONFIG, ...(url ? { contours: url } : {}) }, sources);
		const url = 'https://contours.example.org/tiles.json';
		for (const key of ['gray', 'satellite'] as const) {
			const usual = code(key, undefined, { vector: osmTileJSON, contours: own });
			expect(usual).toContain('contours: true');
			expect(usual).not.toContain('contours: "');
			const other = code(key, url, { vector: osmTileJSON, contours: own });
			expect(other).toContain(`contours: "${url}"`);
			const inVector = code(key, undefined, { vector: merged });
			expect(inVector).toContain(`contours: "${CONFIG.vector}"`);
			expect(code(key, undefined, { vector: osmTileJSON })).not.toContain('contours');
		}
	});
});

describe('water depths', () => {
	const layer = { id: 'bathymetry', fields: { min_depth: 'Number' } };
	const own = tileJSON('bathymetry-vector', {
		vector_layers: [layer],
	} as Partial<TileJSONSpecification>);
	const merged = tileJSON('osm-vector', {
		vector_layers: [{ id: 'land', fields: { kind: 'String' } }, layer],
	} as Partial<TileJSONSpecification>);
	const state = vectorDefaults('gray');
	state.features.bathymetry = true;
	const depthSource = (options: typeof state, sources: StyleSources) => {
		const { layers } = buildVectorStyle('gray', options, ORIGIN, sources);
		const found = layers.find(({ id }) => id === 'water-bathymetry');
		return (found as { source?: string } | undefined)?.source;
	};

	it('are available from a tileset of their own or in the tiles, with Shortbread only', () => {
		expect(bathymetryAvailable({ vector: osmTileJSON })).toBe(false);
		expect(bathymetryAvailable({ vector: osmTileJSON, bathymetry: own })).toBe(true);
		expect(bathymetryAvailable({ vector: merged })).toBe(true);
		const omtSources: StyleSources = { vector: omtTileJSON, schema: 'openmaptiles' };
		expect(bathymetryAvailable({ ...omtSources, bathymetry: own })).toBe(false);
	});

	it('are drawn from where they are, and only if switched on', () => {
		const sources = { vector: osmTileJSON, bathymetry: own };
		expect(depthSource(vectorDefaults('gray'), sources)).toBeUndefined();
		expect(depthSource(state, sources)).toBe('versatiles-bathymetry');
		expect(depthSource(state, { vector: merged })).toBe('versatiles-shortbread');
		expect(depthSource(state, { vector: osmTileJSON })).toBeUndefined();
	});

	it('are named in the code where the server has none under the usual name', () => {
		const code = (url: string | undefined, sources: StyleSources) =>
			styleCode(
				'gray',
				state,
				satelliteDefaults(),
				{ ...CONFIG, ...(url ? { bathymetry: url } : {}) },
				sources
			);
		const url = 'https://bathymetry.example.org/tiles.json';
		const usual = code(undefined, { vector: osmTileJSON, bathymetry: own });
		expect(usual).toContain('bathymetry: true');
		expect(usual).not.toContain('bathymetry: "');
		expect(code(url, { vector: osmTileJSON, bathymetry: own })).toContain(`bathymetry: "${url}"`);
		expect(code(undefined, { vector: merged })).toContain(`bathymetry: "${CONFIG.vector}"`);
		expect(code(undefined, { vector: osmTileJSON })).not.toContain('bathymetry');
	});
});

describe('styleForExport', () => {
	it('records the sources next to the options', () => {
		const style = buildVectorStyle('gray', vectorDefaults('gray'), ORIGIN, allSources);
		const chosen = { provider: 'openfreemap' as const, config: openFreeMapSources() };
		const exported = styleForExport(style, 'gray', {}, 'openmaptiles', chosen);
		const metadata = exported.metadata as Record<string, unknown>;
		expect(metadata[METADATA_SOURCES_KEY]).toEqual({ provider: 'openfreemap', ...chosen.config });
		expect(recordedOptions(exported)?.options).toEqual({ theme: 'gray' });
	});
});

describe.each([
	['editVectorColor', editVectorColor, vectorDefaults('colorful').colors],
	['editOverlayColor', editOverlayColor, overlayDefaults('colorful').colors],
] as const)('%s', (_name, edit, defaults) => {
	it('takes the colors along that follow the edited one, every time', () => {
		const once = edit('colorful', defaults, 'labelPoi', '#FF0000');
		expect(once).toEqual({
			...defaults,
			labelPoi: '#FF0000',
			labelPoiFood: '#FF0000',
			labelPoiShop: '#FF0000',
			labelPoiHealth: '#FF0000',
			labelPoiCulture: '#FF0000',
			labelPoiNature: '#FF0000',
		});
		const twice = edit('colorful', once, 'labelPoi', '#0000FF');
		expect(twice.labelPoiFood).toBe('#0000FF');
		expect(edit('colorful', twice, 'labelPoi', defaults.labelPoi)).toEqual(defaults);
	});

	it('keeps a color that was set on its own', () => {
		const food = edit('colorful', defaults, 'labelPoiFood', '#123456');
		expect(food).toEqual({ ...defaults, labelPoiFood: '#123456' });
		const both = edit('colorful', food, 'labelPoi', '#FF0000');
		expect(both.labelPoiFood).toBe('#123456');
		expect(both.labelPoiShop).toBe('#FF0000');
	});
});

describe('configChangeCount', () => {
	it('counts the values set under the paths', () => {
		const config = {
			text: { language: 'de', places: { cities: { scale: 1.5, font: 'fira_sans_bold' } } },
			layers: { labels: false },
			colors: { water: '#FF0000' },
		};
		expect(configChangeCount(config, ['text'])).toBe(3);
		expect(configChangeCount(config, ['text.places'])).toBe(2);
		expect(configChangeCount(config, ['layers', 'colors'])).toBe(2);
		expect(configChangeCount(config, ['icon', 'sky'])).toBe(0);
		expect(configChangeCount({ osmOverlay: false }, ['osmOverlay'])).toBe(1);
	});
});

describe('themeSwatch', () => {
	it('takes the colors of a card from the theme', () => {
		const colorful = themeSwatch('colorful');
		expect(colorful).toEqual({
			land: vectorDefaults('colorful').colors.land,
			water: vectorDefaults('colorful').colors.water,
			park: vectorDefaults('colorful').colors.naturePark,
			street: vectorDefaults('colorful').colors.roadStreet,
			motorway: vectorDefaults('colorful').colors.roadMotorway,
		});
		expect(themeSwatch('colorful-dark').land).not.toBe(colorful.land);
	});
});

describe('configChanges', () => {
	it('finds set paths, at any depth', () => {
		const config = { recolor: { rotateHue: 90 }, text: { font: 'fira_sans_regular' } };
		expect(configChanges(config, ['recolor'])).toBe(true);
		expect(configChanges(config, ['text.font', 'icon'])).toBe(true);
		expect(configChanges(config, ['text.language'])).toBe(false);
		expect(configChanges(config, ['colors', 'layers'])).toBe(false);
		expect(configChanges({}, ['recolor'])).toBe(false);
	});

	it('sees a switched-off overlay, but nothing below it', () => {
		const config = { osmOverlay: false };
		expect(configChanges(config, ['osmOverlay'])).toBe(true);
		expect(configChanges(config, ['osmOverlay.colors'])).toBe(false);
	});

	it('follows the hash: changes without effect are no changes', () => {
		const state = vectorDefaults('colorful');
		state.colors.water = state.colors.water.toLowerCase();
		state.recolor.tint = { color: '#00ff00', amount: 0 };
		const config = minimalConfig('colorful', state, satelliteDefaults());
		expect(configChanges(config, ['colors', 'recolor'])).toBe(false);
	});
});
