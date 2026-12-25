import { test, expect } from './helpers.js';
import { GUILD_ID, CATEGORY_ID } from './fixtures.js';

/** Submit the page's form and return the parsed body of the request it sends. */
async function submitAndCapture(page, request, pathSuffix, button, method = 'PATCH') {
	const before = (await (await request.get('/__requests')).json()).length;
	await page.getByRole('button', { name: button }).click();
	let sent;
	await expect
		.poll(async () => {
			const requests = (await (await request.get('/__requests')).json()).slice(before);
			sent ??= requests.find((r) => r.method === method && r.path.endsWith(pathSuffix));
			return !!sent;
		})
		.toBe(true);
	return JSON.parse(sent.body);
}

test.describe('Ticket Tool parity (P3)', () => {
	test('category: thread tickets, what happens when the creator leaves, and automations', async ({
		page,
		request,
		issues
	}) => {
		await page.goto(`/settings/${GUILD_ID}/categories/${CATEGORY_ID}`);
		await page.waitForLoadState('networkidle');
		await expect(page.getByLabel('Thread channel')).toHaveCount(0);
		await page.getByLabel('Tickets are').selectOption('THREAD');
		await page.getByLabel('Thread channel').selectOption('3');
		await page.getByLabel('When the creator leaves the server').selectOption('KEEP');
		await page.getByRole('button', { name: 'Add automation' }).click();
		await page.getByLabel('Automation 1: after').fill('2h');
		await page.getByLabel('Automation 1: tag').selectOption('refunds');
		await page.getByRole('button', { name: 'Add automation' }).click();
		await page.getByLabel('Automation 2: waiting for').selectOption('CREATOR');
		await page.getByLabel('Automation 2: after').fill('3d');
		await page.getByLabel('Automation 2: action').selectOption('CLOSE');
		const body = await submitAndCapture(
			page,
			request,
			`/categories/${CATEGORY_ID}`,
			'Save category'
		);
		expect(body).toMatchObject({
			automations: [
				{ action: 'TAG', after: 7_200_000, tag: 'refunds', waitingOn: 'STAFF' },
				{ action: 'CLOSE', after: 3 * 86_400_000, waitingOn: 'CREATOR' }
			],
			channelType: 'THREAD',
			onCreatorLeave: 'KEEP',
			threadParent: '3'
		});
		expect(body.automations[1]).not.toHaveProperty('tag');
		expect(issues.errors).toEqual([]);
	});

	test('category: the defaults keep the old behaviour', async ({ page, request }) => {
		await page.goto(`/settings/${GUILD_ID}/categories/${CATEGORY_ID}`);
		await page.waitForLoadState('networkidle');
		const body = await submitAndCapture(
			page,
			request,
			`/categories/${CATEGORY_ID}`,
			'Save category'
		);
		expect(body).toMatchObject({
			automations: [],
			channelType: 'CHANNEL',
			onCreatorLeave: 'CLOSE',
			threadParent: null
		});
	});

	test('general: dashboard roles and who can use each button', async ({ page, request }) => {
		await page.goto(`/settings/${GUILD_ID}/general`);
		await page.waitForLoadState('networkidle');
		const access = page.locator('#dashboard');
		await expect(access.getByText('No roles yet')).toBeVisible();
		await access.getByLabel('Add a role').selectOption('11');
		await access.getByLabel('Add a role').selectOption('10');
		const vip = access.getByRole('group', { name: 'What VIP can do' });
		await vip.getByRole('checkbox', { name: /^Panels/ }).check();
		await vip.getByRole('checkbox', { name: /^Tags/ }).check();
		await access.getByRole('button', { name: 'Remove Staff' }).click();
		// each role can only be added once
		await expect(access.getByLabel('Add a role').locator('option')).toHaveText([
			/Choose a role/,
			/Muted/,
			/Staff/
		]);
		await page.getByText('Who can use it').nth(3).click(); // close
		await page.getByLabel('Close button: not these roles').selectOption(['12']);
		const body = await submitAndCapture(page, request, '/settings', 'Save changes');
		expect(body.dashboardRoles).toEqual([{ id: '11', permissions: ['panels', 'tags'] }]);
		expect(body.buttons).toEqual({ close: { deny: ['12'] } });
	});

	test('general: a dashboard role with nothing ticked is explained, not saved', async ({
		page
	}) => {
		await page.goto(`/settings/${GUILD_ID}/general`);
		await page.waitForLoadState('networkidle');
		await page.locator('#dashboard').getByLabel('Add a role').selectOption('11');
		await expect(page.getByText('Tick at least one thing this role can do.')).toBeVisible();
		await page.getByRole('button', { name: 'Save changes' }).click();
		await expect(page.locator('#error')).toContainText('tick at least one thing VIP can do');
	});

	test('dashboard roles: only the pages the role can use are shown', async ({
		page,
		context,
		baseURL,
		issues
	}) => {
		await context.addCookies([
			{ name: 'e2e_dashboard_role', value: '1', url: baseURL },
			{ name: 'e2e_permissions', value: 'tags.history', url: baseURL }
		]);
		await page.goto(`/settings/${GUILD_ID}`);
		await page.waitForLoadState('networkidle');
		const hidden = async () => {
			for (const path of ['general', 'categories', 'panels', 'statistics']) {
				await expect(page.locator(`a[href$="/${path}"]`)).toHaveCount(0);
			}
		};
		await expect(page.locator('a[href$="/tags"]')).toBeVisible();
		await hidden();
		await page.goto(`/settings/${GUILD_ID}/tags`);
		await page.waitForLoadState('networkidle');
		const nav = page.getByRole('navigation', { name: 'Server settings' });
		for (const name of ['Overview', 'Tags', 'History']) {
			await expect(nav.getByRole('link', { name })).toBeVisible();
		}
		await hidden();
		expect(issues.errors).toEqual([]);
	});

	test('dashboard roles: no Statistics tab and no choosing staff roles', async ({
		page,
		context,
		baseURL
	}) => {
		await context.addCookies([{ name: 'e2e_dashboard_role', value: '1', url: baseURL }]);
		await page.goto(`/settings/${GUILD_ID}/categories/${CATEGORY_ID}`);
		await page.waitForLoadState('networkidle');
		const nav = page.getByRole('navigation', { name: 'Server settings' });
		await expect(nav.getByRole('link', { name: 'History' })).toBeVisible();
		await expect(nav.getByRole('link', { name: 'Statistics' })).toHaveCount(0);
		await expect(page.getByLabel(/^Staff roles/)).toBeDisabled();
		await expect(
			page.getByText(
				'Roles that will be able to view tickets. Only members with Manage Server can change this.'
			)
		).toBeVisible();
	});

	test("dashboard roles: where transcripts, logs and webhook events go is read-only and isn't sent", async ({
		page,
		request,
		context,
		baseURL,
		issues
	}) => {
		await context.addCookies([{ name: 'e2e_dashboard_role', value: '1', url: baseURL }]);
		await page.goto(`/settings/${GUILD_ID}/general`);
		await page.waitForLoadState('networkidle');
		await expect(page.getByTestId('destinations-locked')).toContainText(
			'Only members with Manage Server can change the log and transcript settings'
		);
		await expect(page.getByTestId('webhook-locked')).toContainText(
			'Only members with Manage Server can change the webhook'
		);
		await expect(page.getByLabel('Log channel')).toBeDisabled();
		await expect(page.getByLabel('Transcript channel')).toBeDisabled();
		await expect(
			page.getByRole('checkbox', { name: /Send the transcript to the member/ })
		).toBeDisabled();
		// they can see the webhook URL, but not change it or the secret
		await expect(page.getByRole('textbox', { name: /^URL/ })).toHaveValue(
			'https://example.com/hook'
		);
		await expect(page.getByRole('textbox', { name: /^URL/ })).toBeDisabled();
		await expect(page.getByRole('textbox', { name: 'Secret' })).toBeDisabled();
		await expect(page.getByRole('checkbox', { name: 'Remove the saved secret' })).toHaveCount(0);

		// everything else still saves, without the settings the bot would refuse to change (the footer finds this
		// test's request among those of tests running at the same time)
		const footer = `Saved with a dashboard role ${Date.now()}`;
		await page.getByRole('textbox', { name: /^Footer/ }).fill(footer);
		await page.getByRole('button', { name: 'Save changes' }).click();
		await expect(page.getByRole('status')).toContainText('Saved');
		const requests = await (await request.get('/__requests')).json();
		const sent = requests.find(
			(r) => r.method === 'PATCH' && r.path.endsWith('/settings') && r.body?.includes(footer)
		);
		const body = JSON.parse(sent.body);
		expect(body.footer).toBe(footer);
		await expect(page.locator('#dashboard').getByLabel('Add a role')).toHaveCount(0);
		for (const field of [
			'dashboardRoles',
			'logChannel',
			'logExclude',
			'transcriptChannel',
			'transcriptDm',
			'webhookSecret',
			'webhookUrl'
		]) {
			expect(body).not.toHaveProperty(field);
		}
		expect(issues.errors).toEqual([]);
	});

	test('without a dashboard role, the transcript, log and webhook settings can be changed', async ({
		page
	}) => {
		await page.goto(`/settings/${GUILD_ID}/general`);
		await page.waitForLoadState('networkidle');
		await expect(page.getByTestId('destinations-locked')).toHaveCount(0);
		await expect(page.getByTestId('webhook-locked')).toHaveCount(0);
		await expect(page.getByLabel('Log channel')).toBeEnabled();
		await expect(page.getByLabel('Transcript channel')).toBeEnabled();
		await expect(page.getByRole('textbox', { name: /^URL/ })).toBeEnabled();
		await expect(page.getByRole('textbox', { name: 'Secret' })).toBeEnabled();
		await expect(page.getByRole('checkbox', { name: 'Remove the saved secret' })).toBeEnabled();
	});

	test("dashboard roles: ping roles, ping rules and the ticket type are read-only and aren't sent", async ({
		page,
		request,
		context,
		baseURL,
		issues
	}) => {
		await context.addCookies([{ name: 'e2e_dashboard_role', value: '1', url: baseURL }]);
		await page.goto(`/settings/${GUILD_ID}/categories/${CATEGORY_ID}`);
		await page.waitForLoadState('networkidle');
		await expect(page.getByLabel('Tickets are')).toBeDisabled();
		await expect(page.getByLabel(/^Ping roles/)).toBeDisabled();
		await expect(
			page.getByText('In thread tickets, pinged roles are added to the thread.')
		).toBeVisible();
		await page.getByText('More options').click();
		await expect(page.getByText('Ping rules')).toBeVisible();
		await expect(page.getByRole('button', { name: 'Add ping rule' })).toHaveCount(0);

		// the rest still saves, without the settings the bot would refuse to change (the description finds this
		// test's request among those of tests running at the same time)
		const description = `Saved with a dashboard role ${Date.now()}`;
		await page.getByLabel('Description').fill(description);
		await page.getByRole('button', { name: 'Save category' }).click();
		await page.waitForURL(/\/categories\/?$/);
		const requests = await (await request.get('/__requests')).json();
		const sent = requests.find(
			(r) =>
				r.method === 'PATCH' &&
				r.path.endsWith(`/categories/${CATEGORY_ID}`) &&
				r.body?.includes(description)
		);
		const body = JSON.parse(sent.body);
		expect(body.description).toBe(description);
		for (const field of ['channelType', 'pingRoleRules', 'pingRoles', 'threadParent']) {
			expect(body).not.toHaveProperty(field);
		}
		expect(issues.errors).toEqual([]);
	});

	test('dashboard roles: no ticket statistics on the overview or the categories list', async ({
		page,
		context,
		baseURL,
		issues
	}) => {
		await context.addCookies([{ name: 'e2e_dashboard_role', value: '1', url: baseURL }]);
		await page.goto(`/settings/${GUILD_ID}`);
		await page.waitForLoadState('networkidle');
		await expect(page.getByRole('heading', { name: 'Tags', exact: true })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Response time' })).toHaveCount(0);
		await expect(page.getByRole('heading', { name: 'Tickets', exact: true })).toHaveCount(0);
		await page.goto(`/settings/${GUILD_ID}/categories`);
		await page.waitForLoadState('networkidle');
		await expect(page.getByText('Get help')).toBeVisible();
		await expect(page.getByText(/response$/)).toHaveCount(0);
		expect(issues.errors).toEqual([]);
	});

	test('without a dashboard role, the overview and categories list show statistics', async ({
		page
	}) => {
		await page.goto(`/settings/${GUILD_ID}`);
		await page.waitForLoadState('networkidle');
		await expect(page.getByRole('heading', { name: 'Response time' })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Tickets', exact: true })).toBeVisible();
		await page.goto(`/settings/${GUILD_ID}/categories`);
		await page.waitForLoadState('networkidle');
		await expect(page.getByText(/5m\s+response/)).toBeVisible();
	});

	test('without a dashboard role, Statistics and staff roles are there', async ({ page }) => {
		await page.goto(`/settings/${GUILD_ID}/categories/${CATEGORY_ID}`);
		await page.waitForLoadState('networkidle');
		const nav = page.getByRole('navigation', { name: 'Server settings' });
		await expect(nav.getByRole('link', { name: 'Statistics' })).toBeVisible();
		await expect(page.getByLabel(/^Staff roles/)).toBeEnabled();
		await expect(page.getByLabel('Tickets are')).toBeEnabled();
		await expect(page.getByLabel(/^Ping roles/)).toBeEnabled();
		await page.getByText('More options').click();
		await expect(page.getByRole('button', { name: 'Add ping rule' })).toBeVisible();
	});

	test('tags: wildcard triggers and DMs are saved', async ({ page, request }) => {
		await page.goto(`/settings/${GUILD_ID}/tags`);
		await page.waitForLoadState('networkidle');
		await page.getByText('Click to expand').first().click();
		const form = page.locator('form#\\31 ');
		await form.getByLabel('Trigger type').selectOption('WILDCARD');
		await form.getByRole('checkbox', { name: /Send in a DM/ }).check();
		const before = (await (await request.get('/__requests')).json()).length;
		await form.evaluate((f) => f.requestSubmit());
		let patch;
		await expect
			.poll(async () => {
				const requests = (await (await request.get('/__requests')).json()).slice(before);
				patch ??= requests.find((r) => r.method === 'PATCH' && r.path.endsWith('/tags/1'));
				return !!patch;
			})
			.toBe(true);
		const body = JSON.parse(patch.body);
		expect(body.matchType).toBe('WILDCARD');
		expect(body.autoDm).toBe(true);
	});

	test('statistics: totals, a chart with a hover tooltip and a table, and staff counts', async ({
		page,
		issues
	}) => {
		await page.goto(`/settings/${GUILD_ID}/statistics`);
		await expect(page.getByRole('heading', { name: 'Statistics' })).toBeVisible();
		await expect(page.getByText('Opened', { exact: true }).first()).toBeVisible();
		await expect(page.getByText('21', { exact: true }).first()).toBeVisible();
		await expect(page.getByText('12m')).toBeVisible();
		await expect(
			page.getByRole('img', { name: 'Tickets opened and closed per day' })
		).toBeVisible();
		const chart = page.getByRole('img', { name: 'Tickets opened and closed per day' });
		const box = await chart.boundingBox();
		await page.mouse.move(box.x + box.width - 20, box.y + box.height / 2);
		await expect(page.getByText('Opened: 6')).toBeVisible();
		await page.getByText('Show as a table').click();
		await expect(page.getByRole('cell', { name: '2026-11-14' })).toBeVisible();
		await expect(page.getByRole('cell', { name: 'Alex' })).toBeVisible();
		await expect(page.getByRole('cell', { name: 'Deleted category' })).toBeVisible();
		await page.getByRole('link', { name: '90 days' }).click();
		await expect(page).toHaveURL(/days=90/);
		expect(issues.errors).toEqual([]);
	});

	test('history: changes are listed (escaped), filtered and paged', async ({ page, issues }) => {
		await page.goto(`/settings/${GUILD_ID}/history`);
		await expect(page.getByText('changed category')).toBeVisible();
		await page.getByText('1 change').click();
		// values are shown as text, never as HTML
		await expect(page.getByRole('cell', { name: '<b>Help</b>' })).toBeVisible();
		await page.getByRole('link', { name: 'Older changes' }).click();
		await expect(page.getByText('changed the settings')).toBeVisible();
		await page.goto(`/settings/${GUILD_ID}/history?type=settings`);
		await expect(page.getByText('changed the settings')).toBeVisible();
		await expect(page.getByText('changed category')).toHaveCount(0);
		expect(issues.errors).toEqual([]);
	});
});
