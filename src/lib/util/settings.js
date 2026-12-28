import ms from 'ms';

/** The bot never sends the webhook secret back, only this mask when one is set. */
export const WEBHOOK_SECRET_MASK = '********';

/**
 * Settings that decide where tickets go: the log and transcript channels, transcript DMs and the webhook. Only members
 * with Manage Server can change them (the bot refuses dashboard roles), because pointing one at a channel or server
 * you read would send you every ticket.
 */
export const DESTINATIONS = [
	'logChannel',
	'logExclude',
	'transcriptChannel',
	'transcriptDm',
	'webhookSecret',
	'webhookUrl'
];

/**
 * Category settings that decide who's added to thread tickets and where tickets are created. In a thread ticket, a
 * pinged role's members who can see the channel are added to it, so only Manage Server can change these (the bot
 * refuses dashboard roles).
 */
export const TICKET_ACCESS = ['channelType', 'pingRoleRules', 'pingRoles', 'threadParent'];

/**
 * Format a duration in milliseconds for a text input ("1h", "30m").
 * `null`/`undefined` → '' (not set); `0` → 'off' when `allowOff`.
 * @param {number | null | undefined} value
 * @param {{ allowOff?: boolean }} [options]
 */
export function durationToInput(value, { allowOff = false } = {}) {
	if (value === null || value === undefined) return '';
	if (value === 0) return allowOff ? 'off' : '';
	return ms(value);
}

/**
 * Parse a duration text input to milliseconds.
 * '' → null (not set / use the server setting); 'off' or '0' → 0 when `allowOff`.
 * @param {string | null | undefined} input
 * @param {{ allowOff?: boolean, field?: string }} [options]
 * @returns {number | null}
 */
export function inputToDuration(input, { allowOff = false, field = 'Duration' } = {}) {
	const text = String(input ?? '').trim();
	if (text === '') return null;
	if (allowOff && /^(off|0|none|disabled?)$/i.test(text)) return 0;
	const value = ms(text);
	if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
		throw new Error(`${field}: "${text}" is not a valid duration (e.g. 30m, 12h, 3d).`);
	}
	return value;
}

const OFF_DAY = ['00:00', '00:00'];

/**
 * Working hours from the API → form state. Days off (`null`, or the same start
 * and end time) become `[]` so the time inputs show empty.
 * @param {Array} workingHours `[timezone, sunday, ..., saturday]`
 */
export function workingHoursToForm(workingHours) {
	const [timezone = 'UTC', ...days] = Array.isArray(workingHours) ? workingHours : [];
	const out = [timezone];
	for (let i = 0; i < 7; i++) {
		const day = days[i];
		out.push(Array.isArray(day) && day.length === 2 && day[0] !== day[1] ? [...day] : []);
	}
	return out;
}

/**
 * Form state → working hours for the API. Days off are sent as `["00:00", "00:00"]`,
 * which the bot treats as a day off and which every version of its validation accepts.
 * @param {Array} form
 */
export function workingHoursFromForm(form) {
	const [timezone, ...days] = form;
	return [
		timezone,
		...days.map((day) => {
			if (!Array.isArray(day) || !day[0] || !day[1] || day[0] === day[1]) return [...OFF_DAY];
			return [day[0], day[1]];
		})
	];
}

/**
 * Holiday dates, sorted and de-duplicated, as `YYYY-MM-DD`.
 * @param {string[]} dates
 */
export function normaliseHolidays(dates) {
	return [...new Set((dates ?? []).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)))].sort();
}

/**
 * What to send for the webhook secret: the mask (unchanged), `null` (remove), or a new secret.
 * @param {{ input: string, hadSecret: boolean, remove: boolean }} state
 */
export function webhookSecretPayload({ input, hadSecret, remove }) {
	if (remove) return null;
	if (input) return input;
	return hadSecret ? WEBHOOK_SECRET_MASK : null;
}

/**
 * A webhook URL the bot will accept: empty (none) or https with no credentials.
 * @param {string} input
 * @returns {string | null}
 */
export function parseWebhookUrl(input) {
	const text = String(input ?? '').trim();
	if (!text) return null;
	let url;
	try {
		url = new URL(text);
	} catch {
		throw new Error('Webhook URL: not a valid URL.');
	}
	if (url.protocol !== 'https:') throw new Error('Webhook URL: must start with https://');
	if (url.username || url.password)
		throw new Error('Webhook URL: must not contain a username or password.');
	return url.href;
}

/**
 * Nullable boolean ⇄ select value, for per-category overrides of server settings.
 */
export const override = {
	/** @param {boolean | null | undefined} value */
	toSelect: (value) => (value === true ? 'on' : value === false ? 'off' : 'inherit'),
	/** @param {string} value */
	fromSelect: (value) => (value === 'on' ? true : value === 'off' ? false : null)
};

/**
 * Clean role limit rows for the API: drop incomplete rows and duplicate roles (last wins).
 * @param {{ role: string, limit: number | string }[]} rows
 */
export function cleanRoleLimits(rows) {
	const byRole = new Map();
	for (const row of rows ?? []) {
		const limit = Number(row?.limit);
		if (
			!row?.role ||
			row.limit === '' ||
			row.limit === null ||
			!Number.isInteger(limit) ||
			limit < 0
		)
			continue;
		byRole.set(row.role, { role: row.role, limit: Math.min(limit, 100) });
	}
	return [...byRole.values()];
}

/**
 * Clean ping rules for the API: a rule needs at least one creator role; `ping` may be empty (ping nobody).
 * @param {{ roles: string[], ping: string[] }[]} rows
 */
export function cleanPingRoleRules(rows) {
	return (rows ?? [])
		.filter((row) => Array.isArray(row?.roles) && row.roles.length > 0)
		.map((row) => ({ roles: [...new Set(row.roles)], ping: [...new Set(row.ping ?? [])] }));
}

/**
 * What happens to a ticket's channel when it closes (the category's `keepClosedFor`) → form state.
 * null: the channel is deleted; 0: it's kept until staff delete it; otherwise it's kept for that long.
 * @param {number | null | undefined} keepClosedFor milliseconds
 * @returns {{ mode: 'delete' | 'keep' | 'timed', after: string }}
 */
export function closedChannelToForm(keepClosedFor) {
	if (keepClosedFor === null || keepClosedFor === undefined) return { mode: 'delete', after: '' };
	if (keepClosedFor === 0) return { mode: 'keep', after: '' };
	return { mode: 'timed', after: ms(keepClosedFor) };
}

/**
 * Form state → `keepClosedFor`.
 * @param {{ mode: string, after?: string }} form
 * @returns {number | null}
 */
export function closedChannelFromForm({ mode, after }) {
	if (mode === 'keep') return 0;
	if (mode !== 'timed') return null;
	const value = inputToDuration(after, { field: 'Delete closed channels after' });
	if (value === null) throw new Error('Delete closed channels after: enter a duration (e.g. 1d).');
	return value;
}

/** What the bot says when a server hasn't written its own text (`poll.message` and `dm.anonymous` in the bot's en-GB.yml) */
export const NORMAL_NOTICES = {
	poll: '🔒 Anonymous. Nobody in the server can see who voted. The bot keeps a private record for safety and legal reasons.',
	ticket:
		"Your account is stored privately with the ticket, so that you can be identified if it's ever needed for safety or legal reasons."
};

/** Events that can be left out of the log channel (the bot's `logExclude`) */
export const LOG_EVENTS = [
	['ticket.create', 'Tickets created'],
	['ticket.close', 'Tickets closed'],
	['ticket.reopen', 'Tickets reopened'],
	['ticket.delete', 'Closed ticket channels deleted'],
	['ticket.claim', 'Tickets claimed'],
	['ticket.unclaim', 'Tickets released'],
	['ticket.update', 'Tickets changed (topic, members, priority…)'],
	['message.update', 'Messages edited'],
	['message.delete', 'Messages deleted'],
	['poll', 'Polls created, closed and deleted'],
	['admin', 'Settings changes']
];

// Ticket Tool parity, P2 (bot PR #31)

/** Buttons whose label, emoji and colour can be changed, in the order they're shown. */
export const CUSTOM_BUTTONS = [
	['create', 'Create ticket (panels)'],
	['claim', 'Claim'],
	['unclaim', 'Release'],
	['close', 'Close'],
	['edit', 'Edit answers'],
	['reopen', 'Reopen'],
	['transcript', 'Transcript'],
	['delete', 'Delete']
];

export const BUTTON_STYLES = [
	['PRIMARY', 'Blurple'],
	['SECONDARY', 'Grey'],
	['SUCCESS', 'Green'],
	['DANGER', 'Red']
];

/** Events that can give or take the ticket creator's roles. */
export const CREATOR_ROLE_EVENTS = [
	['open', 'Ticket opened'],
	['claim', 'Ticket claimed'],
	['close', 'Ticket closed']
];

/**
 * Button customisation from the API → form state, with every button present.
 * @param {Record<string, {label?: string, emoji?: string, style?: string}> | null | undefined} buttons
 */
export function buttonsToForm(buttons) {
	return Object.fromEntries(
		CUSTOM_BUTTONS.map(([name]) => [
			name,
			{
				emoji: buttons?.[name]?.emoji ?? '',
				label: buttons?.[name]?.label ?? '',
				style: buttons?.[name]?.style ?? ''
			}
		])
	);
}

/**
 * Form state → button customisation for the API. Buttons left on the defaults are left out.
 * @param {ReturnType<typeof buttonsToForm>} form
 * @param {ReturnType<typeof buttonRolesToForm>} [roles] which roles can (allow) and can't (deny) use each button
 */
export function buttonsFromForm(form, roles = {}) {
	const out = {};
	for (const [name] of CUSTOM_BUTTONS) {
		const button = form?.[name] ?? {};
		const clean = {};
		const allow = [...new Set(roles?.[name]?.allow ?? [])];
		const deny = [...new Set(roles?.[name]?.deny ?? [])];
		if (allow.length) clean.allow = allow;
		if (deny.length) clean.deny = deny;
		const label = String(button.label ?? '').trim();
		const emoji = String(button.emoji ?? '').trim();
		if (label) {
			if (label.length > 80) throw new Error(`The ${name} button label is too long (max 80).`);
			clean.label = label;
		}
		if (emoji) clean.emoji = emoji;
		if (button.style) clean.style = button.style;
		if (Object.keys(clean).length) out[name] = clean;
	}
	return out;
}

/**
 * Creator roles from the API → form state, with every event present.
 * @param {Record<string, {add?: string[], remove?: string[]}> | null | undefined} creatorRoles
 */
export function creatorRolesToForm(creatorRoles) {
	return Object.fromEntries(
		CREATOR_ROLE_EVENTS.map(([event]) => [
			event,
			{
				add: [...(creatorRoles?.[event]?.add ?? [])],
				remove: [...(creatorRoles?.[event]?.remove ?? [])]
			}
		])
	);
}

/**
 * Form state → creator roles for the API. Events with no roles are left out.
 * @param {ReturnType<typeof creatorRolesToForm>} form
 */
export function creatorRolesFromForm(form) {
	const out = {};
	for (const [event, label] of CREATOR_ROLE_EVENTS) {
		const add = [...new Set(form?.[event]?.add ?? [])];
		const remove = [...new Set(form?.[event]?.remove ?? [])].filter((id) => !add.includes(id));
		if (add.length + remove.length > 10)
			throw new Error(`${label}: at most 10 roles can be given or taken.`);
		if (add.length || remove.length) out[event] = { add, remove };
	}
	return out;
}

/**
 * An optional message: blank becomes null (off).
 * @param {string | null | undefined} value
 */
export const optionalText = (value) => String(value ?? '').trim() || null;

// Ticket Tool parity, P3 (bot PR #32)

const MIN_AUTOMATION = 15 * 60 * 1000;
const MAX_AUTOMATION = 90 * 24 * 60 * 60 * 1000;

/**
 * Automation rules from the API → form state (durations as text).
 * @param {{ waitingOn: string, after: number, action: string, tag?: string }[] | null | undefined} rules
 */
export function automationsToForm(rules) {
	return (Array.isArray(rules) ? rules : []).map((rule) => ({
		action: rule.action ?? 'TAG',
		after: durationToInput(rule.after) || '',
		tag: rule.tag ?? '',
		waitingOn: rule.waitingOn ?? 'STAFF'
	}));
}

/**
 * Form state → automation rules for the API.
 * @param {ReturnType<typeof automationsToForm>} form
 */
export function automationsFromForm(form) {
	return (form ?? []).map((rule, i) => {
		const field = `Automation ${i + 1}`;
		const after = inputToDuration(rule.after, { field });
		if (after === null) throw new Error(`${field}: how long to wait is required (e.g. 4h).`);
		if (after < MIN_AUTOMATION || after > MAX_AUTOMATION)
			throw new Error(`${field}: wait between 15 minutes and 90 days.`);
		const clean = { action: rule.action, after, waitingOn: rule.waitingOn };
		if (rule.action === 'TAG') {
			if (!rule.tag) throw new Error(`${field}: choose a tag to send.`);
			clean.tag = rule.tag;
		}
		return clean;
	});
}

/**
 * Button role limits from the API → form state: `{ allow: [], deny: [] }` for every button.
 * @param {Record<string, { allow?: string[], deny?: string[] }> | null | undefined} buttons
 */
export function buttonRolesToForm(buttons) {
	return Object.fromEntries(
		CUSTOM_BUTTONS.map(([name]) => [
			name,
			{ allow: [...(buttons?.[name]?.allow ?? [])], deny: [...(buttons?.[name]?.deny ?? [])] }
		])
	);
}
