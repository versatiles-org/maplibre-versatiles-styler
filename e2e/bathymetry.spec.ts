import { test, expect } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { getMapStyle, selectStyle } from './helpers';

const tiles = ['https://example.com/tiles/{z}/{x}/{y}'];
const land = { id: 'land', fields: { kind: 'String' }, minzoom: 10, maxzoom: 14 };
const bathymetry = { id: 'bathymetry', fields: { min_depth: 'Number' }, maxzoom: 10 };

/** Serves stand-ins: vector tiles, which carry water depths or not, and a tileset of them or a 404. */
async function serve(page: Page, merged: boolean, own: boolean) {
	await page.route('https://example.com/tiles/**', (route) => route.fulfill({ status: 204 }));
	await page.route('**/tiles/osm-vector/tiles.json', (route) =>
		route.fulfill({
			json: { tilejson: '3.0.0', tiles, vector_layers: merged ? [land, bathymetry] : [land] },
		})
	);
	await page.route('**/tiles/bathymetry-vector/tiles.json', (route) =>
		own
			? route.fulfill({
					json: { tilejson: '3.0.0', tiles, maxzoom: 10, vector_layers: [bathymetry] },
				})
			: route.fulfill({ status: 404 })
	);
	await page.goto('/#panel=open');
	await page.waitForSelector('.maplibregl-versatiles-styler', { state: 'attached' });
}

/** The source of the water depths, or `undefined` while the style has none. */
async function depthSource(page: Page): Promise<unknown> {
	const layer = (await getMapStyle(page)).layers.find(({ id }) => id === 'water-bathymetry');
	return (layer as { source?: unknown } | undefined)?.source;
}

/** A switch of the Layers section, opened. */
async function layersSwitch(page: Page, label: string): Promise<Locator> {
	const layers = page.locator(
		'.maplibregl-versatiles-styler details:has(summary:has-text("Layers"))'
	);
	if (!(await layers.evaluate((el) => (el as HTMLDetailsElement).open))) {
		await layers.locator('summary').click();
	}
	return layers
		.locator('.entry', { has: page.locator(`label:text-is("${label}")`) })
		.locator('input[type="checkbox"]');
}

function status(page: Page): Locator {
	return page.locator('.source-found', { hasText: 'Water depths' });
}

async function hashConfig(page: Page): Promise<unknown> {
	const match = page.url().match(/config=([^&]+)/);
	if (!match) return {};
	return JSON.parse(atob(match[1].replace(/-/g, '+').replace(/_/g, '/')));
}

test.describe('water depths', () => {
	test('are drawn from the tileset of the server once switched on, and kept in the link', async ({
		page,
	}) => {
		await serve(page, false, true);
		await expect(status(page)).toContainText('zoom 0–10');
		const toggle = await layersSwitch(page, 'Water depths');
		await expect(toggle).not.toBeChecked();
		expect(await depthSource(page)).toBeUndefined();

		await toggle.check();
		await expect.poll(() => depthSource(page)).toBe('versatiles-bathymetry');
		await expect.poll(() => hashConfig(page)).toEqual({ features: { bathymetry: true } });

		await page.reload();
		await expect.poll(() => depthSource(page)).toBe('versatiles-bathymetry');
		await expect(await layersSwitch(page, 'Water depths')).toBeChecked();
	});

	test('are drawn from the vector tiles that carry them', async ({ page }) => {
		await serve(page, true, false);
		await (await layersSwitch(page, 'Water depths')).check();
		await expect.poll(() => depthSource(page)).toBe('versatiles-shortbread');
	});

	test('come back after a visit to satellite, which has none', async ({ page }) => {
		await serve(page, false, true);
		await (await layersSwitch(page, 'Water depths')).check();
		await expect.poll(() => depthSource(page)).toBe('versatiles-bathymetry');
		await selectStyle(page, 'satellite');
		await expect.poll(() => depthSource(page)).toBeUndefined();
		await selectStyle(page, 'gray');
		await expect.poll(() => depthSource(page)).toBe('versatiles-bathymetry');
	});

	test('have no switch where there are none', async ({ page }) => {
		await serve(page, false, false);
		await expect(status(page)).toContainText('Not on this server');
		await expect(await layersSwitch(page, '3D buildings')).toHaveCount(1);
		await expect(await layersSwitch(page, 'Water depths')).toHaveCount(0);
	});
});
