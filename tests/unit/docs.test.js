import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
	CATEGORY_DOCS,
	CATEGORY_SECTIONS,
	DOCS,
	GENERAL_DOCS,
	GENERAL_SECTIONS,
	searchDocs
} from '../../src/lib/docs/settings.js';
import { errorMessage } from '../../src/lib/util/errors.js';
import { canOpen, settingsPages, setupSteps } from '../../src/lib/util/pages.js';

const settings = '../../src/routes/settings/[guild=snowflake]';
const read = (path) => readFileSync(new URL(`${settings}/${path}`, import.meta.url), 'utf8');

test('every setting is explained, and belongs to a section of its page', () => {
	for (const [docs, sections] of [
		[GENERAL_DOCS, GENERAL_SECTIONS],
		[CATEGORY_DOCS, CATEGORY_SECTIONS]
	]) {
		const ids = sections.map(({ id }) => id);
		for (const [key, doc] of Object.entries(docs)) {
			assert.ok(doc.label && doc.help, `${key} needs a label and help`);
			assert.ok(ids.includes(doc.section), `${key} is in an unknown section, "${doc.section}"`);
		}
		for (const id of ids) {
			assert.ok(
				Object.values(docs).some((doc) => doc.section === id),
				`the ${id} section has no settings`
			);
		}
	}
});

test('every explained setting is on its page, and every setting on the pages is explained', () => {
	for (const [name, path] of [
		['general', 'general/+page.svelte'],
		['category', 'categories/[category=category]/+page.svelte']
	]) {
		const used = [...read(path).matchAll(new RegExp(`name="${name}\\.(\\w+)"`, 'g'))].map(
			(match) => match[1]
		);
		// these three are listed in a loop
		if (name === 'general') used.push('primaryColour', 'successColour', 'errorColour');
		for (const field of used) assert.ok(DOCS[name][field], `${name}.${field} isn't explained`);
		for (const field of Object.keys(DOCS[name])) {
			// the questions editor has its own labels
			if (field === 'questions') continue;
			assert.ok(used.includes(field), `${name}.${field} is explained but not on the page`);
		}
	}
});

test('searchDocs: finds settings by name or explanation', () => {
	const keys = (results) =>
		[...results.general, ...results.category].flatMap((s) => s.settings.map(({ key }) => key));
	const all = Object.keys(GENERAL_DOCS).length + Object.keys(CATEGORY_DOCS).length;
	assert.equal(keys(searchDocs('')).length, all);
	assert.ok(keys(searchDocs('TRANSCRIPT channel')).includes('transcriptChannel'));
	assert.deepEqual(keys(searchDocs('zzzz')), []);
});

test('errorMessage: the part that says what to do, with the names on the page', () => {
	assert.equal(errorMessage(new Error('Close after: use a time')), 'Close after: use a time');
	assert.equal(errorMessage({ message: 'Nope' }), 'Nope');
	assert.equal(
		errorMessage({ message: 'Invalid value for "staleAfter": too short' }),
		`${GENERAL_DOCS.staleAfter.label}: too short`
	);
	// nothing a person can read, so the whole response is shown instead
	for (const error of [{}, null, undefined, '{"error":"x"}'])
		assert.equal(errorMessage(error), null);
});

test('settingsPages: only the pages someone can open', () => {
	const ids = (guild) => settingsPages({ id: '1', ...guild }).map(({ id }) => id);
	const all = ['general', 'categories', 'panels', 'tags', 'polls', 'statistics', 'history', 'help'];
	assert.deepEqual(ids({}), all);
	assert.deepEqual(ids({ dashboardPermissions: ['tags'], viaDashboardRole: true }), [
		'tags',
		'help'
	]);
	// a bot from before permissions
	assert.deepEqual(
		ids({ viaDashboardRole: true }),
		all.filter((id) => id !== 'statistics')
	);
	assert.equal(settingsPages({ id: '1' })[0].href, '/settings/1/general');
	assert.equal(canOpen({ dashboardPermissions: [], viaDashboardRole: true }, 'general'), false);
});

test('setupSteps: a category, then a panel', () => {
	const steps = (categories, tickets, panelSent) =>
		setupSteps({ stats: { categories, tickets } }, panelSent);
	assert.deepEqual(steps([], 0, false), { hasCategory: false, hasPanel: false, done: false });
	assert.deepEqual(steps([{}], 0, false), { hasCategory: true, hasPanel: false, done: false });
	assert.equal(steps([{}], 0, true).done, true);
	// tickets can be opened without a panel, with /new
	assert.equal(steps([{}], 3, false).done, true);
	assert.equal(steps([], 0, true).done, false);
});
