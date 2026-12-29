<script lang="ts">
	import type { ResolvedColors } from '@versatiles/style';
	import { colorGroups } from '../../options/colors';
	import InputColor from '../inputs/InputColor.svelte';

	let {
		colors,
		defaults,
		onedit,
	}: {
		colors: ResolvedColors;
		defaults: ResolvedColors;
		/** Sets a color, and with it the ones that follow it. */
		onedit: (key: keyof ResolvedColors, value: string) => void;
	} = $props();

	let groups = $derived(colorGroups(Object.keys(defaults) as (keyof ResolvedColors & string)[]));
</script>

{#each groups as group (group.title)}
	<p class="subsection-title">{group.title}</p>
	{#each group.colors as { key, label } (key)}
		<InputColor
			{label}
			name={key}
			bind:value={() => colors[key], (value) => onedit(key, value)}
			defaultValue={defaults[key]}
		/>
	{/each}
{/each}
