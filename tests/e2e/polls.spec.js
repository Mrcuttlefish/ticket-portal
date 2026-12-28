import { test, expect } from './helpers.js';
import { GUILD_ID } from './fixtures.js';

const path = `/settings/${GUILD_ID}/polls`;
const api = `/api/admin/guilds/${GUILD_ID}/polls`;
const requests = async (request) => (await request.get('/__requests')).json();

test.beforeEach(async ({ page }) => {
	await page.goto(path);
	await page.waitForLoadState('networkidle');
});

test('a new poll must be named or anonymous, and is posted', async ({ page, request, issues }) => {
	const form = page.getByRole('form', { name: 'New poll' });
	const before = (await requests(request)).length;
	const posts = async () =>
		(await requests(request))
			.slice(before)
			.filter((r) => r.method === 'POST' && r.path === api)
			.map((r) => JSON.parse(r.body));
	await form.getByLabel('Question').fill('Move the event?');
	await form.getByLabel('Option 1', { exact: true }).fill('Yes');
	await form.getByLabel('Option 2', { exact: true }).fill('No');
	await form.getByRole('button', { name: 'Add option' }).click();
	await form.getByLabel('Option 3', { exact: true }).fill('Maybe');
	await form.getByRole('button', { name: 'Remove option 2' }).click();
	await form.getByLabel('Channel').selectOption('3');
	await form.getByLabel('Open for').selectOption('1 day');
	await form.getByRole('button', { name: 'Post poll' }).click();
	expect(await posts()).toEqual([]);

	await form.getByRole('radio', { name: /^Anonymous/ }).check();
	await form.getByRole('button', { name: 'Post poll' }).click();
	const card = page.getByRole('article', { name: 'Move the event?' });
	await expect(card.getByText('Anonymous')).toBeVisible();
	expect(await posts()).toEqual([
		{
			anonymous: true,
			channel: '3',
			duration: 24 * 60 * 60 * 1000,
			maxChoices: 1,
			options: ['Yes', 'Maybe'],
			question: 'Move the event?',
			results: null
		}
	]);
	await expect(form.getByLabel('Question')).toHaveValue('');
	expect(issues.errors).toEqual([]);
	expect(issues.csp).toEqual([]);
});

test('named polls show who voted, anonymous polls never do', async ({ page, request, issues }) => {
	const named = page.getByRole('article', { name: 'What should we eat?' });
	await expect(named.getByText('100% (1)')).toBeVisible();
	await expect(named.getByText('<b>Pasta</b>')).toBeVisible();
	await named.getByRole('button', { name: 'See who voted' }).click();
	await expect(named.getByText('Alex', { exact: true })).toBeVisible();

	const anonymous = page.getByRole('article', { name: /new rules/ });
	await expect(anonymous.getByText('Results are shown when the poll closes.')).toBeVisible();
	await expect(anonymous.getByText('%')).toHaveCount(0);
	await expect(anonymous.getByText(/· by/)).toHaveCount(0);
	await expect(anonymous.getByRole('button', { name: 'See who voted' })).toHaveCount(0);

	await anonymous.getByRole('button', { name: 'Close' }).click();
	await anonymous.getByRole('button', { name: 'Yes, close it' }).click();
	await expect(anonymous.getByText('75% (3)')).toBeVisible();
	const close = (await requests(request)).findLast(
		(r) => r.path.endsWith('/close') && r.path.includes('/polls/')
	);
	expect(close.body, 'some proxies break a POST without a body').toBe('{}');
	await expect(anonymous.getByText('Closed', { exact: true })).toBeVisible();
	await expect(anonymous.getByRole('button', { name: 'See who voted' })).toHaveCount(0);
	expect(issues.errors).toEqual([]);
});

test('deleting a poll asks first', async ({ page, request }) => {
	const card = page.getByRole('article', { name: 'What should we eat?' });
	const before = (await requests(request)).length;
	const deletes = async () =>
		(await requests(request)).slice(before).filter((r) => r.method === 'DELETE').length;
	await card.getByRole('button', { name: 'Delete' }).click();
	await card.getByRole('button', { name: 'Cancel' }).click();
	expect(await deletes()).toBe(0);
	await card.getByRole('button', { name: 'Delete' }).click();
	await card.getByRole('button', { name: 'Yes, delete it' }).click();
	await expect(card).toHaveCount(0);
	expect(await deletes()).toBe(1);
});
