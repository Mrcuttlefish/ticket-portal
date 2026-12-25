import { test, expect } from './helpers.js';
import { CLOSABLE_TICKET, CLOSED_TICKET, GUILD_ID, OPEN_TICKET } from './fixtures.js';

const slug = BigInt(GUILD_ID).toString(36);
const ticketsPath = `/${slug}/tickets`;

test('the home page goes straight to the only server', async ({ page }) => {
	await page.goto('/');
	await expect(page).toHaveURL(new RegExp(`${ticketsPath}$`));
});

test('the server page redirects to tickets', async ({ page }) => {
	await page.goto(`/${slug}`);
	await expect(page).toHaveURL(new RegExp(`${ticketsPath}$`));
});

test.describe('ticket list', () => {
	test('shows open tickets by default', async ({ page, issues }) => {
		await page.goto(ticketsPath);
		const items = page.getByRole('list', { name: 'Tickets' }).getByRole('listitem');
		await expect(items).toHaveCount(2);
		await expect(items.first()).toContainText('#13');
		await expect(items.first()).toContainText('Open');
		expect(issues.errors).toEqual([]);
		expect(issues.csp).toEqual([]);
	});

	test('filters by status', async ({ page }) => {
		await page.goto(ticketsPath);
		await page.getByRole('tab', { name: 'Closed' }).click();
		await expect(page).toHaveURL(/status=closed/);
		const items = page.getByRole('list', { name: 'Tickets' }).getByRole('listitem');
		await expect(items).toHaveCount(1);
		// the topic is shown as text, not HTML
		await expect(items.first()).toContainText('Refund <img src=x onerror=alert(1)>');
		await expect(page.locator('img[src="x"]')).toHaveCount(0);
	});

	test('searches', async ({ page }) => {
		await page.goto(`${ticketsPath}?status=all`);
		await page.getByRole('searchbox', { name: 'Search tickets' }).fill('log in');
		await page.getByRole('button', { name: 'Search' }).click();
		await expect(page).toHaveURL(/q=log\+in/);
		await expect(page.getByRole('list', { name: 'Tickets' }).getByRole('listitem')).toHaveCount(1);
	});

	test('shows an empty state', async ({ page }) => {
		await page.goto(`${ticketsPath}?q=nothing-matches`);
		await expect(page.getByText('No open tickets matching "nothing-matches".')).toBeVisible();
	});
});

test.describe('transcript', () => {
	test('renders messages safely', async ({ page, issues }) => {
		await page.goto(`${ticketsPath}/${OPEN_TICKET}`);
		const log = page.getByRole('log', { name: 'Messages' });
		await expect(log.getByRole('article')).toHaveCount(3);
		// markdown and mentions
		await expect(log.locator('strong', { hasText: 'cannot' })).toBeVisible();
		await expect(log).toContainText('@Helpful Staff');
		// embeds
		await expect(log).toContainText('Password reset');
		// raw HTML and javascript: links are not rendered
		await expect(log).toContainText('<script>alert(1)</script>');
		await expect(log.locator('script')).toHaveCount(0);
		await expect(log.locator('a[href^="javascript:"]')).toHaveCount(0);
		// attachments: image inline, expired file marked
		await expect(log.getByRole('img', { name: 'screenshot.png' })).toBeVisible();
		await expect(log).toContainText('log.txt');
		await expect(log).toContainText('(link expired)');
		// edited / deleted / via web
		await expect(log).toContainText('(edited)');
		await expect(log).toContainText('(deleted)');
		await expect(log).toContainText('Web');
		// sidebar
		await expect(page.getByText('me@example.com')).toBeVisible();
		await expect(page.locator('aside')).toContainText('Helpful Staff');
		expect(issues.dialogs).toEqual([]);
		expect(issues.errors).toEqual([]);
		expect(issues.csp).toEqual([]);
	});

	test('closed tickets are read-only', async ({ page }) => {
		await page.goto(`${ticketsPath}/${CLOSED_TICKET}`);
		await expect(page.getByTestId('ticket-status')).toHaveText('Closed');
		await expect(page.getByLabel('Reply')).toHaveCount(0);
		await expect(page.getByText('This is the archived transcript.')).toBeVisible();
	});

	test("the bot's own messages are in the transcript", async ({ page, issues }) => {
		await page.goto(`${ticketsPath}/${CLOSED_TICKET}`);
		const log = page.getByRole('log', { name: 'Messages' });
		// layout components (Components V2 opening message)
		const opening = log.locator('[data-message-id="400000000000000008"]');
		await expect(opening).toContainText('Tickets');
		await expect(opening).toContainText('Bot');
		await expect(opening.getByRole('heading', { name: 'Welcome to your ticket' })).toBeVisible();
		await expect(opening).toContainText('Staff will be with you soon.');
		await expect(opening.locator('strong', { hasText: 'Order number' })).toBeVisible();
		await expect(opening).toContainText('<script>alert(2)</script> 1234');
		await expect(opening.getByTestId('component-button')).toHaveText([/Close/, /Help centre/]);
		// a javascript: link button is shown as text, not a link
		await expect(opening.getByText('Help centre')).toBeVisible();
		await expect(log.locator('a[href^="javascript:"]')).toHaveCount(0);
		// embeds: author, fields and footer
		const claimed = log.locator('[data-message-id="400000000000000009"]');
		await expect(claimed.getByTestId('embed')).toContainText('Ticket claimed');
		await expect(claimed).toContainText('Staff has claimed this ticket.');
		await expect(claimed).toContainText('Priority');
		await expect(claimed).toContainText('Discord Tickets');
		expect(issues.dialogs).toEqual([]);
		expect(issues.errors).toEqual([]);
		expect(issues.csp).toEqual([]);
	});

	test('the portal links to transcripts like the settings pages link to tickets', async ({
		page
	}) => {
		await page.goto(ticketsPath);
		const nav = page.getByRole('navigation', { name: 'Portal' });
		await expect(nav.getByRole('link', { name: 'Open tickets' })).toHaveAttribute(
			'aria-current',
			'page'
		);
		await nav.getByRole('link', { name: 'Transcripts' }).click();
		await expect(page).toHaveURL(/status=closed/);
		await expect(page.getByRole('heading', { name: 'Transcripts', level: 1 })).toBeVisible();
		await expect(nav.getByRole('link', { name: 'Transcripts' })).toHaveAttribute(
			'aria-current',
			'page'
		);
		// staff without Manage Server don't get a settings link
		await expect(nav.getByRole('link', { name: 'Settings' })).toHaveCount(0);
	});

	test('anonymous staff and the close reason are shown', async ({ page }) => {
		await page.goto(`${ticketsPath}/${CLOSED_TICKET}`);
		const log = page.getByRole('log', { name: 'Messages' });
		await expect(log).toContainText('Done, refund issued.');
		await expect(log).toContainText('Staff');
		const aside = page.locator('aside');
		await expect(aside).toContainText('Closed by');
		await expect(aside).toContainText('Staff');
		await expect(aside).toContainText('Refund issued');
		// the creator is named from their messages (the ticket endpoint has no users map)
		await expect(aside).toContainText('Admin');
	});

	test('unknown tickets 404', async ({ page }) => {
		const response = await page.goto(`${ticketsPath}/399999999999999999`);
		expect(response.status()).toBe(404);
	});

	test('non-ID ticket paths do not match', async ({ request }) => {
		expect((await request.get(`${ticketsPath}/abc`)).status()).toBe(404);
	});
});

test.describe('replying', () => {
	test('staff can reply anonymously', async ({ page }) => {
		await page.goto(`${ticketsPath}/${OPEN_TICKET}`);
		await page.waitForLoadState('networkidle');
		const text = `Anonymous reply ${Date.now()}`;
		await page.getByLabel('Reply').fill(text);
		await page.getByLabel('Send anonymously').check();
		const posted = page.waitForRequest(
			(r) => r.method() === 'POST' && r.url().endsWith('/messages')
		);
		await page.getByRole('button', { name: 'Send' }).click();
		expect((await posted).postDataJSON()).toEqual({ anonymous: true, content: text });
		const message = page.getByRole('article', { name: 'Message from Staff' });
		await expect(message.filter({ hasText: text })).toBeVisible();
	});

	test('sends a reply as JSON and shows it', async ({ page, request }) => {
		await page.goto(`${ticketsPath}/${OPEN_TICKET}`);
		await expect(page.getByText('Live')).toBeVisible();
		const text = `Hello from the web ${Date.now()}`;
		await page.getByLabel('Reply').fill(text);
		await page.getByRole('button', { name: 'Send' }).click();
		const log = page.getByRole('log', { name: 'Messages' });
		// shown once, even though it also arrives over the live stream
		await expect(log.getByText(text)).toHaveCount(1);
		await expect(page.getByLabel('Reply')).toHaveValue('');

		const requests = await (await request.get('/__requests')).json();
		const post = requests.find((r) => r.method === 'POST' && r.body?.includes(text));
		expect(post.path).toBe(`/api/guilds/${GUILD_ID}/tickets/${OPEN_TICKET}/messages`);
		expect(JSON.parse(post.body)).toEqual({ content: text });
	});

	test('Ctrl+Enter sends', async ({ page }) => {
		await page.goto(`${ticketsPath}/${OPEN_TICKET}`);
		const text = `Keyboard ${Date.now()}`;
		await page.getByLabel('Reply').fill(text);
		await page.getByLabel('Reply').press('Control+Enter');
		await expect(page.getByRole('log', { name: 'Messages' }).getByText(text)).toHaveCount(1);
	});

	test('the send button is disabled for empty replies', async ({ page }) => {
		await page.goto(`${ticketsPath}/${OPEN_TICKET}`);
		await expect(page.getByRole('button', { name: 'Send' })).toBeDisabled();
		await page.getByLabel('Reply').fill('   ');
		await expect(page.getByRole('button', { name: 'Send' })).toBeDisabled();
	});

	test('live messages from Discord appear', async ({ page, request }) => {
		await page.goto(`${ticketsPath}/${OPEN_TICKET}`);
		await expect(page.getByText('Live')).toBeVisible();
		const text = `From Discord ${Date.now()}`;
		await request.post('/__emit', {
			data: {
				ticket: OPEN_TICKET,
				event: 'message',
				data: {
					id: String(Date.now()) + '0000',
					author: { id: '200000000000000001', username: 'helper', displayName: 'Helpful Staff' },
					content: text,
					embeds: [],
					attachments: [],
					createdAt: new Date().toISOString(),
					editedAt: null,
					deleted: false,
					viaWeb: false
				}
			}
		});
		await expect(page.getByRole('log', { name: 'Messages' }).getByText(text)).toBeVisible();
	});

	test('one live stream per user: another tab takes it over, and this one can take it back', async ({
		page,
		request
	}) => {
		await page.goto(`${ticketsPath}/${OPEN_TICKET}`);
		await expect(page.getByText('Live')).toBeVisible();
		// the bot sends this to the old stream when the same user opens a new one
		await request.post('/__emit', { data: { ticket: OPEN_TICKET, event: 'replaced', data: {} } });
		await expect(page.getByTestId('live-paused')).toHaveText(
			'Live updates are open in another tab.'
		);
		await page.getByRole('button', { name: 'Use this tab' }).click();
		await expect(page.getByText('Live', { exact: true })).toBeVisible();
	});

	test('"Use this tab" shows the messages sent while another tab had the live stream', async ({
		page,
		request
	}) => {
		await page.goto(`${ticketsPath}/${OPEN_TICKET}`);
		await expect(page.getByText('Live', { exact: true })).toBeVisible();
		await request.post('/__emit', { data: { ticket: OPEN_TICKET, event: 'replaced', data: {} } });
		await expect(page.getByTestId('live-paused')).toBeVisible();
		// a reply while this tab is paused: its stream is closed, so the message isn't sent to it
		const text = `Sent while paused ${Date.now()}`;
		const res = await request.post(`/api/guilds/${GUILD_ID}/tickets/${OPEN_TICKET}/messages`, {
			data: { content: text }
		});
		expect(res.status()).toBe(201);
		const log = page.getByRole('log', { name: 'Messages' });
		await expect(log.getByText(text)).toHaveCount(0);
		await page.getByRole('button', { name: 'Use this tab' }).click();
		await expect(page.getByText('Live', { exact: true })).toBeVisible();
		await expect(log.getByText(text)).toBeVisible();
	});

	test('the live stream stops when access is revoked', async ({ page, request }) => {
		await page.goto(`${ticketsPath}/${OPEN_TICKET}`);
		await expect(page.getByText('Live')).toBeVisible();
		await request.post('/__emit', {
			data: { ticket: OPEN_TICKET, event: 'access-revoked', data: {} }
		});
		await expect(page.getByTestId('live-revoked')).toBeVisible();
		await expect(page.getByRole('button', { name: 'Use this tab' })).toHaveCount(0);
	});
});

test('closing a ticket', async ({ page }) => {
	await page.goto(`${ticketsPath}/${CLOSABLE_TICKET}`);
	await page.getByRole('button', { name: 'Close ticket…' }).click();
	await page.getByLabel('Close this ticket?').fill('Solved');
	await page.getByRole('button', { name: 'Close ticket', exact: true }).click();
	await expect(page.getByTestId('ticket-status')).toHaveText('Closed');
	await expect(page.getByLabel('Reply')).toHaveCount(0);
	await expect(page.locator('aside')).toContainText('Solved');
});
