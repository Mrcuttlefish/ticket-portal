import { test, expect } from './helpers.js';
import JSZip from 'jszip';
import { GUILD_ID, user } from './fixtures.js';

const path = `/settings/${GUILD_ID}`;

// these tests change the mock's server owner, so they run one at a time
test.describe.configure({ mode: 'serial' });

async function setOwner(request, ownerId) {
	await request.post('/__owner', { data: { ownerId } });
}

async function openData(page) {
	await page.goto(path);
	await page.waitForLoadState('networkidle');
	await page.getByRole('button', { name: 'Data' }).click();
	const dialog = page.getByRole('dialog');
	await expect(dialog).toBeVisible();
	return dialog;
}

test.afterAll(async ({ request }) => setOwner(request, null));

test('the server owner can download an export', async ({ page, request, issues }) => {
	await setOwner(request, user.id);
	const dialog = await openData(page);
	const download = page.waitForEvent('download');
	await dialog.getByRole('button', { name: /Export \(backup\)/ }).click();
	expect((await download).suggestedFilename()).toBe('tickets-export.zip');
	expect(issues.errors).toEqual([]);
});

test('other admins do not see export or import', async ({ page, request }) => {
	await setOwner(request, '999999999999999999');
	const dialog = await openData(page);
	await expect(dialog.getByRole('button', { name: /Export \(backup\)/ })).toHaveCount(0);
	await expect(dialog.getByRole('button', { name: /Import \(restore\)/ })).toHaveCount(0);
	await expect(
		dialog.getByText('Only the server owner can export or import server data.')
	).toBeVisible();
	// the reset warning doesn't offer a backup they can't make
	await dialog.getByRole('button', { name: /Reset/ }).click();
	await expect(page.getByText('Do you want to export a backup first?')).toHaveCount(0);
});

test('a refused export shows the reason instead of an error page', async ({ page, request }) => {
	await setOwner(request, null); // older bot: no ownerId, so the option is shown
	const dialog = await openData(page);
	await dialog.getByRole('button', { name: /Export \(backup\)/ }).click();
	await expect(dialog.getByRole('alert')).toHaveText("Only the server's owner can do this.");
	await expect(page).toHaveURL(new RegExp(`${path}$`));
});

test('an export zip is read in the browser before importing', async ({ page, request, issues }) => {
	await setOwner(request, user.id);
	const zip = new JSZip();
	zip.file('guild.json', '{}');
	zip.comment = JSON.stringify({
		exportedAt: '2026-11-14T12:00:00.000Z',
		exportedFromClientId: 'x',
		originalGuildId: GUILD_ID,
		version: '5.0.2'
	});
	const buffer = await zip.generateAsync({ type: 'nodebuffer' });
	const dialog = await openData(page);
	await dialog.getByRole('button', { name: /Import \(restore\)/ }).click();
	const input = page.locator('input#zip');
	await input.setInputFiles({ name: 'export.zip', mimeType: 'application/zip', buffer });
	await expect(page.getByText('Version 5.0.2')).toBeVisible();
	await expect(page.getByText("doesn't appear to be a valid export")).toHaveCount(0);
	const exportedAt = await page.evaluate(() =>
		new Intl.DateTimeFormat('default', { dateStyle: 'long', timeStyle: 'long' }).format(
			new Date('2026-11-14T12:00:00.000Z')
		)
	);
	await expect(dialog.getByText(exportedAt)).toBeVisible();

	await input.setInputFiles({
		name: 'bad.zip',
		mimeType: 'application/zip',
		buffer: Buffer.from('nope')
	});
	await expect(page.getByText("doesn't appear to be a valid export")).toBeVisible();
	// the previous file's date isn't shown for this one
	await expect(dialog.getByText(exportedAt)).toHaveCount(0);
	expect(issues.errors).toEqual([]);
	expect(issues.csp).toEqual([]);
});
