<script lang="ts">
	import type { FontFaceInfo, LayerGroupMap, Palette, TextGroupMap } from '@versatiles/style';
	import { configChangeCount, editVectorColor, type VectorState } from '../style/config';
	import SidebarSection from './SidebarSection.svelte';
	import ColorOptions from './sections/ColorOptions.svelte';
	import RecolorOptions from './sections/RecolorOptions.svelte';
	import LabelOptions from './sections/LabelOptions.svelte';
	import IconOptions from './sections/IconOptions.svelte';
	import ElevationOptions from './sections/ElevationOptions.svelte';
	import LayerOptions from './sections/LayerOptions.svelte';
	import MapOptions from './sections/MapOptions.svelte';
	import InputCheckbox from './inputs/InputCheckbox.svelte';

	let {
		options = $bindable(),
		theme,
		defaults,
		layerGroups,
		textGroups,
		config,
		assetsBase,
		hasElevation,
		hasContours,
		hasLandcover,
		hasBathymetry,
		fontFaces,
		languages,
	}: {
		options: VectorState;
		theme: Palette;
		defaults: VectorState;
		/** Which layer groups and label topics the style has: those of the vector tiles' schema. */
		layerGroups: LayerGroupMap;
		textGroups: TextGroupMap;
		/** The minimal config of the current options, to tell which sections have changes. */
		config: Record<string, unknown>;
		/** The server the font previews load their glyphs from. */
		assetsBase: string;
		hasElevation: boolean;
		/** Whether the tiles give the style contour lines to draw. */
		hasContours: boolean;
		/** Whether the tiles give the style land cover to draw. */
		hasLandcover: boolean;
		/** Whether the tiles give the style water depths to draw. */
		hasBathymetry: boolean;
		fontFaces: Promise<FontFaceInfo[] | undefined>;
		languages: Record<string, string>;
	} = $props();

	const changes = (...paths: string[]) => configChangeCount(config, paths);

	function resetColorAdjustments() {
		options.recolor = structuredClone(defaults.recolor);
	}
	function resetIndividualColors() {
		options.colors = structuredClone(defaults.colors);
	}
	function resetLabels() {
		options.text = structuredClone(defaults.text);
	}
	function resetIcons() {
		options.icon = structuredClone(defaults.icon);
	}
	function resetLayers() {
		options.layers = structuredClone(defaults.layers);
		options.features.buildings = defaults.features.buildings;
		options.features.landcover = defaults.features.landcover;
		options.features.bathymetry = defaults.features.bathymetry;
	}
	function resetElevation() {
		options.features.terrain = defaults.features.terrain;
		options.features.hillshade = defaults.features.hillshade;
		options.features.contours = defaults.features.contours;
	}
	function resetMap() {
		options.projection = defaults.projection;
		options.sky = structuredClone(defaults.sky);
		options.light = structuredClone(defaults.light);
	}
</script>

<h4 class="section-group">Content</h4>
<SidebarSection
	title="Layers"
	description="Show, hide or fade groups of map features."
	onReset={resetLayers}
	changes={changes('layers', 'features.buildings', 'features.landcover', 'features.bathymetry')}
>
	<InputCheckbox
		label="3D buildings"
		hint="Draw buildings as blocks of their height. They show once the map is tilted. To tilt the map, drag with the right mouse button or Ctrl + drag; on a touch screen, drag up or down with two fingers."
		bind:value={
			() => options.features.buildings === 'extruded',
			(v) => (options.features.buildings = v ? 'extruded' : 'flat')
		}
		defaultValue={defaults.features.buildings === 'extruded'}
	/>
	<InputCheckbox
		label="Land cover"
		hint={hasLandcover
			? 'Forest, fields, ice and other land at the zooms where the map data has little of its own. It follows the land groups below: hiding forest hides its land cover too.'
			: 'Unavailable — these tiles come with no land cover.'}
		disabled={!hasLandcover}
		bind:value={options.features.landcover}
		defaultValue={defaults.features.landcover}
	/>
	{#if hasBathymetry}
		<InputCheckbox
			label="Water depths"
			hint="Shade the ocean darker the deeper it is. It fades out when zoomed in close, and is hidden together with the ocean."
			bind:value={options.features.bathymetry}
			defaultValue={defaults.features.bathymetry}
		/>
	{/if}
	<LayerOptions bind:layers={options.layers} defaults={defaults.layers} {layerGroups} />
</SidebarSection>
<h4 class="section-group">Appearance</h4>
<SidebarSection
	title="Individual colors"
	description="Override the color of individual map features."
	onReset={resetIndividualColors}
	changes={changes('colors')}
>
	<ColorOptions
		colors={options.colors}
		defaults={defaults.colors}
		onedit={(key, value) => (options.colors = editVectorColor(theme, options.colors, key, value))}
	/>
</SidebarSection>
<SidebarSection
	title="Color adjustments"
	description="Transformations applied to every color in the style, from top to bottom."
	onReset={resetColorAdjustments}
	changes={changes('recolor')}
>
	<RecolorOptions bind:recolor={options.recolor} defaults={defaults.recolor} />
</SidebarSection>
<SidebarSection
	title="Labels"
	description="Language, fonts and the look of labels."
	onReset={resetLabels}
	changes={changes('text')}
>
	<LabelOptions
		bind:text={options.text}
		defaults={defaults.text}
		{textGroups}
		{fontFaces}
		{languages}
		{assetsBase}
	/>
</SidebarSection>
<SidebarSection
	title="Icons"
	description="Size and spacing of POI icons, shields and road markings."
	onReset={resetIcons}
	changes={changes('icon')}
>
	<IconOptions bind:icon={options.icon} defaults={defaults.icon} />
</SidebarSection>
<h4 class="section-group">Scene</h4>
<SidebarSection
	title="Terrain & hillshade"
	description={hasElevation
		? '3D elevation features rendered from an elevation source.'
		: hasContours
			? 'Terrain and hillshade are unavailable — this server provides no elevation tiles.'
			: 'Unavailable — this server provides no elevation tiles.'}
	onReset={hasElevation || hasContours ? resetElevation : undefined}
	changes={changes('features.terrain', 'features.hillshade', 'features.contours')}
>
	<ElevationOptions
		bind:features={options.features}
		lit={options.light !== false}
		{hasContours}
		disabled={!hasElevation}
	/>
</SidebarSection>
<SidebarSection
	title="Map"
	description="Projection, sky and light."
	onReset={resetMap}
	changes={changes('projection', 'sky', 'light')}
>
	<MapOptions
		bind:projection={options.projection}
		bind:sky={options.sky}
		bind:light={options.light}
		skyColorFallback={options.colors.water}
	/>
</SidebarSection>
