/**
 * What a dashboard role can be allowed to do, in the order they're shown. The bot checks these on every request; the
 * dashboard only uses them to leave out pages that wouldn't open.
 * @type {{ id: string, label: string, hint: string }[]}
 */
export const PERMISSIONS = [
	{
		id: 'general',
		label: 'General settings',
		hint: 'Everything on this page, except what only Manage Server can change'
	},
	{
		id: 'categories',
		label: 'Categories',
		hint: 'Create, edit and delete ticket categories and their questions'
	},
	{ id: 'panels', label: 'Panels', hint: 'Send and update the panels members open tickets from' },
	{ id: 'tags', label: 'Tags', hint: 'Create, edit and delete saved replies' },
	{ id: 'polls', label: 'Polls', hint: 'Post, close and delete polls, and see their results' },
	{ id: 'history', label: 'History', hint: 'See who changed which setting (view only)' }
];

// what a role from before permissions could do; new permissions aren't added here, because nobody gave them to it
const LEGACY_PERMISSIONS = ['general', 'categories', 'panels', 'tags', 'history'];

/**
 * Whether the signed-in member can use a part of a server's settings.
 * @param {{ dashboardPermissions?: string[] } | null | undefined} guild the server, from the bot's admin API
 * @param {string} permission
 * @returns {boolean}
 */
export function can(guild, permission) {
	// a bot from before permissions doesn't send them, and lets everyone who gets this far use every page
	return guild?.dashboardPermissions?.includes(permission) ?? true;
}

/**
 * Dashboard roles from the API → form state. A role ID on its own (from before permissions) can do what it
 * always could.
 * @param {(string | { id: string, permissions: string[] })[] | null | undefined} roles
 * @returns {{ id: string, permissions: string[] }[]}
 */
export function dashboardRolesToForm(roles) {
	return (roles ?? []).map((role) =>
		typeof role === 'string'
			? { id: role, permissions: [...LEGACY_PERMISSIONS] }
			: { id: role.id, permissions: [...role.permissions] }
	);
}

/**
 * Form state → what the API expects. Throws if a role has nothing ticked, which would do nothing.
 * @param {{ id: string, permissions: string[] }[]} form
 * @param {{ id: string, name: string }[]} roles the server's roles, to name the one that needs fixing
 */
export function dashboardRolesFromForm(form, roles) {
	for (const { id, permissions } of form) {
		if (permissions.length > 0) continue;
		const name = roles.find((role) => role.id === id)?.name ?? id;
		throw new Error(
			`Dashboard access: tick at least one thing ${name} can do, or remove the role from the list.`
		);
	}
	return form.map(({ id, permissions }) => ({ id, permissions: [...permissions] }));
}
