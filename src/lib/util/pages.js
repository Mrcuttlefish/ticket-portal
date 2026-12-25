import { can } from './permissions.js';

/** The settings pages of a server, in the order they're shown in the tab bar and on the overview. */
const PAGES = [
	{
		id: 'general',
		label: 'General',
		icon: 'fa-solid fa-gears',
		description: 'Closing, reminders, working hours, logs and language'
	},
	{
		id: 'categories',
		label: 'Categories',
		icon: 'fa-solid fa-list',
		description: 'The kinds of ticket members can open, and who answers them'
	},
	{
		id: 'panels',
		label: 'Panels',
		icon: 'fa-solid fa-sliders',
		description: 'The message members click to open a ticket'
	},
	{
		id: 'tags',
		label: 'Tags',
		icon: 'fa-solid fa-tags',
		description: 'Saved answers staff can send, or the bot can send for you'
	},
	{
		id: 'polls',
		label: 'Polls',
		icon: 'fa-solid fa-square-poll-horizontal',
		description: 'Ask your server a question, and see the results'
	},
	{
		id: 'statistics',
		label: 'Statistics',
		icon: 'fa-solid fa-chart-column',
		description: 'How many tickets you get, how fast they are answered, and ratings'
	},
	{
		id: 'history',
		label: 'History',
		icon: 'fa-solid fa-clock-rotate-left',
		description: 'Who changed what in this dashboard'
	},
	{
		id: 'help',
		label: 'Help',
		icon: 'fa-solid fa-circle-question',
		description: 'What every setting does, in plain words'
	}
];

/**
 * Whether someone can open a settings page. The bot checks access itself; this only leaves out links that wouldn't work.
 * @param {{ viaDashboardRole?: boolean, dashboardPermissions?: string[] }} guild
 * @param {string} id the page's ID, e.g. `general`
 */
export function canOpen(guild, id) {
	if (id === 'help') return true;
	// statistics are for Manage Server only (the bot refuses dashboard roles)
	if (id === 'statistics') return !guild.viaDashboardRole;
	return can(guild, id);
}

/**
 * The pages someone can open, for the tab bar and the overview.
 * @param {{ id: string, viaDashboardRole?: boolean }} guild
 * @returns {{ id: string, label: string, icon: string, description: string, href: string }[]}
 */
export function settingsPages(guild) {
	return PAGES.filter((page) => canOpen(guild, page.id)).map((page) => ({
		...page,
		href: `/settings/${guild.id}/${page.id}`
	}));
}

/**
 * What's left to do before members can open tickets.
 * @param {{ stats?: { categories?: any[], tickets?: number } }} guild
 * @param {boolean} panelSent whether the change history has a panel
 */
export function setupSteps(guild, panelSent) {
	const hasCategory = (guild.stats?.categories?.length ?? 0) > 0;
	// members can also open tickets with /new, so a server with tickets is set up
	const hasPanel = panelSent || (guild.stats?.tickets ?? 0) > 0;
	return { hasCategory, hasPanel: hasCategory && hasPanel, done: hasCategory && hasPanel };
}
