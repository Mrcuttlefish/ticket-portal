import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
	can,
	dashboardRolesFromForm,
	dashboardRolesToForm
} from '../../src/lib/util/permissions.js';

test('can: what the bot sent, or everything from a bot without permissions', () => {
	assert.equal(can({ dashboardPermissions: ['tags'] }, 'tags'), true);
	assert.equal(can({ dashboardPermissions: ['tags'] }, 'general'), false);
	assert.equal(can({ dashboardPermissions: [] }, 'tags'), false);
	assert.equal(can({}, 'general'), true);
});

test('dashboardRolesToForm: a role ID on its own can do what it always could', () => {
	assert.deepEqual(dashboardRolesToForm(undefined), []);
	assert.deepEqual(dashboardRolesToForm(['1', { id: '2', permissions: ['tags'] }]), [
		{ id: '1', permissions: ['general', 'categories', 'panels', 'tags', 'history'] },
		{ id: '2', permissions: ['tags'] }
	]);
});

test('dashboardRolesFromForm: names the role that has nothing ticked', () => {
	const roles = [{ id: '1', name: 'Helpers' }];
	assert.deepEqual(dashboardRolesFromForm([{ id: '1', permissions: ['tags'] }], roles), [
		{ id: '1', permissions: ['tags'] }
	]);
	assert.throws(
		() => dashboardRolesFromForm([{ id: '1', permissions: [] }], roles),
		/tick at least one thing Helpers can do/
	);
});
