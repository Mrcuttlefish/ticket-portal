import { test, expect, openSettings } from './helpers.js';
import { GUILD_ID, CATEGORY_ID, guild } from './fixtures.js';

const base = `/settings/${GUILD_ID}`;

async function open(page, path) {
	await page.goto(path);
	await page.waitForLoadState('networkidle');
}

test.describe('Help', () => {
	test('settings can be searched, and a result opens the setting', async ({ page, issues }) => {
		await open(page, `${base}/help`);
		await page.getByRole('searchbox', { name: 'Search settings' }).fill('ping rules');
		await expect(page.getByRole('status')).toContainText('found');
		await expect(page.getByRole('link', { name: 'Log channel' })).toHaveCount(0);
		await page.getByRole('searchbox', { name: 'Search settings' }).fill('overflow');
		await page.getByRole('link', { name: 'Overflow categories' }).click();
		// it's in a section that starts closed
		await expect(page).toHaveURL(
			new RegExp(`/categories/${CATEGORY_ID}#setting-fallbackCategories`)
		);
		await expect(page.getByLabel('Overflow categories', { exact: true }).last()).toBeVisible();
		expect(issues.errors).toEqual([]);
	});

	test('a search with no results says so', async ({ page }) => {
		await open(page, `${base}/help`);
		await page.getByRole('searchbox', { name: 'Search settings' }).fill('zzzz');
		await expect(page.getByRole('status')).toHaveText(/Nothing found/);
	});

	test('dashboard roles only get help and links for pages they can open', async ({
		page,
		context,
		baseURL
	}) => {
		await context.addCookies([
			{ name: 'e2e_dashboard_role', value: '1', url: baseURL },
			{ name: 'e2e_permissions', value: 'categories', url: baseURL }
		]);
		await open(page, `${base}/help`);
		await expect(page.getByRole('heading', { name: 'Category settings' })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'General settings' })).toHaveCount(0);
		for (const path of ['general', 'panels', 'tags']) {
			await expect(page.locator(`a[href*="/${path}"]`)).toHaveCount(0);
		}
	});
});

test.describe('a server that is not set up yet', () => {
	test.beforeEach(async ({ context, baseURL }) => {
		await context.addCookies([{ name: 'e2e_new_server', value: '1', url: baseURL }]);
	});

	test('the overview says what to do first', async ({ page, issues }) => {
		await open(page, base);
		await expect(page.getByRole('heading', { name: 'Finish setting up' })).toBeVisible();
		await page.getByRole('link', { name: 'Create a category' }).click();
		await expect(page).toHaveURL(/\/categories\/new$/);
		expect(issues.errors).toEqual([]);
	});

	test('a dashboard role that can only edit tags is not told to create a category', async ({
		page,
		context,
		baseURL
	}) => {
		await context.addCookies([
			{ name: 'e2e_dashboard_role', value: '1', url: baseURL },
			{ name: 'e2e_permissions', value: 'tags', url: baseURL }
		]);
		await open(page, base);
		await expect(page.getByRole('link', { name: /Tags/ }).first()).toBeVisible();
		await expect(page.getByText('Finish setting up')).toHaveCount(0);
	});

	test('a category needs only a name, description and staff, then a panel is next', async ({
		page,
		request
	}) => {
		await open(page, `${base}/categories/new`);
		await page.getByRole('textbox', { name: /^Name/ }).fill('Billing');
		await page.getByRole('textbox', { name: /^Description/ }).fill('Questions about payments');
		await page.getByRole('listbox', { name: 'Staff roles' }).getByRole('option').first().click();
		const before = (await (await request.get('/__requests')).json()).length;
		await page.getByRole('button', { name: 'Create category' }).click();
		await expect(page.getByText('Billing was created.')).toBeVisible();
		const sent = (await (await request.get('/__requests')).json())
			.slice(before)
			.find((r) => r.method === 'POST' && r.path.endsWith('/categories'));
		expect(JSON.parse(sent.body)).toMatchObject({
			channelName: 'ticket-{num}',
			name: 'Billing',
			openingMessage: expect.stringMatching(/\S/)
		});
		await expect(page.getByRole('link', { name: 'send a panel' })).toHaveAttribute(
			'href',
			`${base}/panels`
		);
	});
});

test('a server that is set up is not told to set up', async ({ page }) => {
	await open(page, base);
	await expect(page.getByRole('heading', { name: guild.name })).toBeVisible();
	await expect(page.getByText('Finish setting up')).toHaveCount(0);
});

test('choosing a role keeps the ones already chosen', async ({ page }) => {
	await openSettings(page, `${base}/categories/${CATEGORY_ID}`);
	const roles = page.getByRole('listbox', { name: 'Blocked roles' });
	const chosen = () =>
		roles.evaluate((select) => [...select.selectedOptions].map((option) => option.value));
	await roles.locator('option[value="11"]').click();
	await roles.locator('option[value="12"]').click();
	expect((await chosen()).sort()).toEqual(['11', '12']);
	await expect(page.getByText('You have unsaved changes')).toBeVisible();
	await roles.locator('option[value="11"]').click();
	expect(await chosen()).toEqual(['12']);
	await page.getByRole('button', { name: /^Remove .* from Blocked roles$/ }).click();
	expect(await chosen()).toEqual([]);
});

test('a problem in a closed section opens it', async ({ page }) => {
	await open(page, `${base}/categories/${CATEGORY_ID}`);
	await page.locator('#limits > summary').click();
	await page.getByRole('spinbutton', { name: /^Open tickets per member/ }).fill('99');
	await page.locator('#limits > summary').click();
	await expect(page.locator('#limits')).not.toHaveAttribute('open');
	await page.getByRole('button', { name: 'Save category' }).click();
	await expect(page.getByRole('spinbutton', { name: /^Open tickets per member/ })).toBeVisible();
});

test("resetting needs the server's name", async ({ page }) => {
	await open(page, base);
	await page.getByRole('button', { name: 'Data' }).click();
	await page.getByRole('dialog').getByRole('button', { name: /Reset/ }).click();
	const reset = page.getByRole('dialog').getByRole('button', { name: 'Reset this server' });
	await expect(reset).toBeDisabled();
	await page.getByLabel("Type the server's name to confirm").fill('something else');
	await expect(reset).toBeDisabled();
	await page.getByLabel("Type the server's name to confirm").fill(guild.name);
	await expect(reset).toBeEnabled();
});

test('the old feedback page goes to the statistics', async ({ page }) => {
	await open(page, `${base}/feedback`);
	await expect(page).toHaveURL(new RegExp(`${base}/statistics$`));
});

test('the server list opens a server', async ({ page }) => {
	await open(page, '/settings');
	await expect(page.getByRole('heading', { name: 'Choose a server' })).toBeVisible();
	await page.getByRole('link', { name: guild.name }).click();
	await expect(page).toHaveURL(new RegExp(`${base}$`));
});

test('the current tab is in view on a phone', async ({ page }) => {
	await page.setViewportSize({ width: 375, height: 800 });
	await open(page, `${base}/help`);
	const nav = page.getByRole('navigation', { name: 'Server settings' });
	await expect(nav.getByRole('link', { name: 'Help' })).toBeInViewport({ ratio: 1 });
});

test('pages fit on a phone', async ({ page }) => {
	test.slow(); // many pages
	await page.setViewportSize({ width: 375, height: 800 });
	for (const path of [
		'/settings',
		base,
		`${base}/general`,
		`${base}/categories`,
		`${base}/categories/${CATEGORY_ID}`,
		`${base}/panels`,
		`${base}/tags`,
		`${base}/polls`,
		`${base}/help`
	]) {
		await openSettings(page, path);
		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth - document.documentElement.clientWidth
		);
		expect(overflow, path).toBe(0);
	}
});
