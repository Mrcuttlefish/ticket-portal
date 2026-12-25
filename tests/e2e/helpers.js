import { test as base, expect } from '@playwright/test';

/**
 * A page that records uncaught errors, CSP violations and any dialog (alert/confirm),
 * so tests can assert the page ran cleanly and no injected script fired.
 */
export const test = base.extend({
	context: async ({ context, baseURL }, use) => {
		// skip the first-visit welcome modal and cookie banner
		await context.addCookies([
			{ name: 'welcomed', value: 'true', url: baseURL },
			{ name: 'dismissedCookies', value: 'true', url: baseURL }
		]);
		await use(context);
	},
	issues: async ({ page }, use) => {
		const issues = { errors: [], csp: [], dialogs: [] };
		page.on('pageerror', (e) => issues.errors.push(e.message));
		page.on('console', (m) => {
			if (/Content Security Policy/i.test(m.text())) issues.csp.push(m.text());
		});
		page.on('dialog', (d) => {
			issues.dialogs.push(d.message());
			d.dismiss();
		});
		await use(issues);
	}
});

/** Open a settings page with its collapsed sections open, so every setting can be used. */
export async function openSettings(page, path) {
	await page.goto(path);
	await page.waitForLoadState('networkidle');
	await page
		.locator('form > details:not([open]) > summary')
		.evaluateAll((summaries) => summaries.forEach((summary) => summary.click()));
	await expect(page.locator('form > details:not([open])')).toHaveCount(0);
}

export { expect };
