import { test, expect } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { getMapStyle, selectStyle } from './helpers';

const tiles = ['https://example.com/tiles/{z}/{x}/{y}'];
const land = { id: 'land', fields: { kind: 'String' }, minzoom: 10, maxzoom: 14 };
const contours = { id: 'contours', fields: { ele: 'Number', level: 'Number' }, maxzoom: 13 };

/** Serves stand-ins: vector tiles, which carry contour lines or not, and a tileset of them or a 404. */
async function serve(page: Page, merged: boolean, own: boolean) {
	await page.route('https://example.com/tiles/**', (route) => route.fulfill({ status: 204 }));
	await page.route('**/tiles/osm-vector/tiles.json', (route) =>
		route.fulfill({
			json: { tilejson: '3.0.0', tiles, vector_layers: merged ? [land, contours] : [land] },
		})
	);
	await page.route('**/tiles/contour-vector/tiles.json', (route) =>
		own
			? route.fulfill({
					json: { tilejson: '3.0.0', tiles, maxzoom: 13, vector_layers: [contours] },
				})
			: route.fulfill({ status: 404 })
	);
	await page.goto('/#panel=open');
	await page.waitForSelector('.maplibregl-versatiles-styler', { state: 'attached' });
}

/** The source of the contour lines, or `undefined` while the style has none. */
async function contourSource(page: Page): Promise<unknown> {
	const layer = (await getMapStyle(page)).layers.find(({ id }) => id === 'contour');
	return (layer as { source?: unknown } | undefined)?.source;
}

function section(page: Page): Locator {
	return page.locator(
		'.maplibregl-versatiles-styler details:has(summary:has-text("Terrain & hillshade"))'
	);
}

function checkbox(page: Page, label: string): Locator {
	return section(page)
		.locator('.entry', { has: page.locator(`label:text-is("${label}")`) })
		.locator('input[type="checkbox"]');
}

function status(page: Page): Locator {
	return page.locator('.source-found', { hasText: 'Contour lines' });
}

async function hashConfig(page: Page): Promise<unknown> {
	const match = page.url().match(/config=([^&]+)/);
	if (!match) return {};
	return JSON.parse(atob(match[1].replace(/-/g, '+').replace(/_/g, '/')));
}

test.describe('contour lines', () => {
	test('are drawn from the tileset of the server once switched on, and kept in the link', async ({
		page,
	}) => {
		await serve(page, false, true);
		await expect(status(page)).toContainText('zoom 0–13');
		await section(page).locator('summary').click();
		await expect(checkbox(page, 'Contour lines')).not.toBeChecked();
		expect(await contourSource(page)).toBeUndefined();

		await checkbox(page, 'Contour lines').check();
		await expect.poll(() => contourSource(page)).toBe('versatiles-contours');
		await expect.poll(() => hashConfig(page)).toEqual({ features: { contours: true } });

		await page.reload();
		await expect.poll(() => contourSource(page)).toBe('versatiles-contours');
		await section(page).locator('summary').click();
		await checkbox(page, 'Heights').uncheck();
		await expect
			.poll(async () => (await getMapStyle(page)).layers.some(({ id }) => id === 'contour-label'))
			.toBe(false);
		await expect
			.poll(() => hashConfig(page))
			.toEqual({ features: { contours: { labels: false } } });
	});

	test('are drawn from the vector tiles that carry them', async ({ page }) => {
		await serve(page, true, false);
		await section(page).locator('summary').click();
		await checkbox(page, 'Contour lines').check();
		await expect.poll(() => contourSource(page)).toBe('versatiles-shortbread');
	});

	test('stay on when the style changes to satellite', async ({ page }) => {
		await serve(page, false, true);
		await section(page).locator('summary').click();
		await checkbox(page, 'Contour lines').check();
		await expect.poll(() => contourSource(page)).toBe('versatiles-contours');

		await selectStyle(page, 'satellite');
		await expect
			.poll(async () => (await getMapStyle(page)).layers.some(({ type }) => type === 'raster'))
			.toBe(true);
		expect(await contourSource(page)).toBe('versatiles-contours');
	});

	test('have no switch where there are none', async ({ page }) => {
		await serve(page, false, false);
		await expect(status(page)).toContainText('Not on this server');
		await section(page).locator('summary').click();
		await expect(checkbox(page, 'Hillshade')).toHaveCount(1);
		await expect(checkbox(page, 'Contour lines')).toHaveCount(0);
	});
});
