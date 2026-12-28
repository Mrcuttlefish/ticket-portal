import { test, expect } from './helpers.js';
import { GUILD_ID } from './fixtures.js';

test('the texts about anonymity can be changed, and emptied to get the normal ones back', async ({
	page,
	request,
	issues
}) => {
	await page.goto(`/settings/${GUILD_ID}/general`);
	await page.waitForLoadState('networkidle');
	const poll = page.getByRole('textbox', { name: 'Text on anonymous polls' });
	const ticket = page.getByRole('textbox', { name: 'Text for anonymous members' });
	await expect(poll).toHaveValue('');
	await expect(poll).toHaveAttribute('placeholder', /private record/);
	await expect(ticket).toHaveAttribute('placeholder', /stored privately/);

	// finds this test's requests among those of tests running at the same time
	const text = `Votes are secret ${Date.now()}`;
	const lastSaved = async (marker) => {
		const sent = await (await request.get('/__requests')).json();
		const found = sent.findLast(
			(r) => r.method === 'PATCH' && r.path.endsWith('/settings') && r.body?.includes(marker)
		);
		return JSON.parse(found.body);
	};
	await poll.fill(text);
	await ticket.fill('Only the owner can look you up.');
	await page.getByRole('button', { name: 'Save changes' }).click();
	await expect(page.getByRole('status')).toContainText('Saved');
	expect(await lastSaved(text)).toMatchObject({
		anonymousPollNotice: text,
		anonymousTicketNotice: 'Only the owner can look you up.'
	});

	const again = `${text} again`;
	await poll.fill('');
	await ticket.fill(again);
	await page.getByRole('button', { name: 'Save changes' }).click();
	await expect
		.poll(async () => (await lastSaved(again).catch(() => null))?.anonymousPollNotice)
		.toBe('');
	expect(issues.errors).toEqual([]);
	expect(issues.csp).toEqual([]);
});
