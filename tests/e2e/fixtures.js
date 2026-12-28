// Minimal stand-in for the bot's HTTP API, shaped like the real responses.
export const GUILD_ID = '451745464480432129';
export const CATEGORY_ID = 7;

export const user = { id: '319467558166069248', username: 'admin', avatar: null, locale: 'en-GB' };

export const client = {
	id: '451745464480432130',
	username: 'Tickets',
	discriminator: '0',
	avatar: 'https://cdn.discordapp.com/embed/avatars/0.png',
	public: false,
	version: '4.0.52',
	stats: {
		activatedUsers: 3,
		archivedMessages: 120,
		avgResolutionTime: '1h',
		avgResponseTime: '5m',
		categories: 1,
		guilds: 1,
		members: 10,
		tags: 2,
		tickets: 4
	}
};

export const guild = {
	id: GUILD_ID,
	name: 'Test Server',
	logo: null,
	icon: null,
	createdAt: '2024-01-01T00:00:00.000Z',
	stats: {
		avgResolutionTime: '1h',
		avgResponseTime: '5m',
		categories: [{ id: CATEGORY_ID, name: 'Support', tickets: 4 }],
		tags: 2,
		tickets: 4
	}
};

export const channels = [
	{ id: '1', name: 'Tickets', type: 4 },
	{ id: '2', name: 'Tickets overflow', type: 4 },
	{ id: '3', name: 'logs', type: 0 }
];
export const roles = [
	{ id: GUILD_ID, name: '@everyone', color: 0, rawPosition: 0 },
	{ id: '10', name: 'Staff', color: 3447003, rawPosition: 1 },
	{ id: '11', name: 'VIP', color: 0, rawPosition: 2 },
	{ id: '12', name: 'Muted', color: 0, rawPosition: 3 }
];

export const settings = () => ({
	id: GUILD_ID,
	anonymousPollNotice: null,
	anonymousTicketNotice: null,
	archive: true,
	componentsV2: false,
	autoClose: 0,
	autoTag: [],
	blocklist: [],
	claimButton: false,
	closeButton: true,
	closeRequests: true,
	errorColour: 'Red',
	footer: 'Discord Tickets',
	ghostPing: false,
	holidays: ['2026-12-25'],
	locale: 'en-GB',
	logChannel: null,
	primaryColour: '#009999',
	staleAfter: null,
	successColour: 'Green',
	ticketNumberOffset: 0,
	webhookSecret: '********',
	webhookUrl: 'https://example.com/hook',
	// days off from older dashboards are null
	workingHours: [
		'Europe/London',
		null,
		['09:00', '17:00'],
		['09:00', '17:00'],
		null,
		null,
		null,
		null
	]
});

export const category = () => ({
	id: CATEGORY_ID,
	name: 'Support',
	channelName: 'ticket-{num}',
	anonymous: false,
	anonymousCreator: false,
	suggestTags: false,
	claiming: false,
	cooldown: null,
	createdAt: '2024-01-01T00:00:00.000Z',
	customTopic: null,
	description: 'Get help',
	discordCategory: '1',
	emoji: '🎫',
	enableFeedback: false,
	image: '',
	memberLimit: 1,
	openingMessage: 'Hi {username}',
	pingRoles: [],
	ratelimit: null,
	requiredRoles: [],
	requireTopic: false,
	staffRoles: ['10'],
	totalLimit: 50,
	questions: [
		{
			id: 'q1',
			label: 'Pick one',
			type: 'MENU',
			maxLength: 1,
			minLength: 1,
			order: 0,
			placeholder: '',
			required: true,
			style: 2,
			value: '',
			// stored before options had ids
			options: [
				{ label: 'Alpha', description: '', emoji: '', value: 'a' },
				{ label: 'Beta', description: '', emoji: '', value: 'b' }
			]
		}
	]
});

// ---- portal (archive / replies) ----
export const STAFF_ID = '200000000000000001';
export const OPEN_TICKET = '300000000000000001';
export const CLOSED_TICKET = '300000000000000002';
export const CLOSABLE_TICKET = '300000000000000003';

export const portalGuild = { id: GUILD_ID, name: 'Test Server', logo: null, privilegeLevel: 1 };

export const portalUsers = {
	[user.id]: { username: 'admin', displayName: 'Admin', avatar: null },
	[STAFF_ID]: { username: 'helper', displayName: 'Helpful Staff', avatar: null }
};

const supportCategory = { id: CATEGORY_ID, name: 'Support', emoji: '🎫' };

export const portalTickets = () => [
	{
		id: OPEN_TICKET,
		number: 12,
		topic: 'Cannot log in',
		open: true,
		category: supportCategory,
		createdById: user.id,
		claimedById: STAFF_ID,
		createdAt: '2026-11-01T10:00:00.000Z',
		closedAt: null,
		messageCount: 3
	},
	{
		id: CLOSED_TICKET,
		number: 11,
		topic: 'Refund <img src=x onerror=alert(1)>',
		open: false,
		category: supportCategory,
		createdById: user.id,
		claimedById: null,
		createdAt: '2026-10-01T10:00:00.000Z',
		closedAt: '2026-10-02T10:00:00.000Z',
		// an anonymous category: members see staff as user "0"
		closedById: '0',
		closedReason: 'Refund issued',
		messageCount: 2
	},
	{
		id: CLOSABLE_TICKET,
		number: 13,
		topic: 'Close me',
		open: true,
		category: supportCategory,
		createdById: user.id,
		claimedById: null,
		createdAt: '2026-11-02T10:00:00.000Z',
		closedAt: null,
		messageCount: 0
	}
];

const author = (id, extra = {}) => ({
	id,
	username: portalUsers[id].username,
	displayName: portalUsers[id].displayName,
	avatar: null,
	bot: false,
	roleColour: id === STAFF_ID ? '#3498db' : null,
	...extra
});

const botAuthor = {
	id: client.id,
	username: 'tickets',
	displayName: 'Tickets',
	avatar: null,
	bot: true,
	roleColour: null
};

export const portalMessages = () => ({
	[OPEN_TICKET]: [
		{
			id: '400000000000000001',
			author: author(user.id),
			content: 'I **cannot** log in, see <@' + STAFF_ID + '>',
			embeds: [],
			attachments: [
				{
					name: 'screenshot.png',
					url: 'https://cdn.discordapp.com/attachments/1/2/screenshot.png',
					contentType: 'image/png',
					size: 1024
				},
				{
					name: 'log.txt',
					url: 'https://cdn.discordapp.com/attachments/1/3/log.txt',
					contentType: 'text/plain',
					size: 2048,
					expired: true
				}
			],
			createdAt: '2026-11-01T10:01:00.000Z',
			editedAt: null,
			deleted: false,
			viaWeb: false
		},
		{
			id: '400000000000000002',
			author: author(STAFF_ID),
			content: 'Try resetting your password. <script>alert(1)</script> [x](javascript:alert(1))',
			embeds: [{ title: 'Password reset', description: 'Go to *settings*' }],
			attachments: [],
			createdAt: '2026-11-01T10:05:00.000Z',
			editedAt: '2026-11-01T10:06:00.000Z',
			deleted: false,
			viaWeb: false
		},
		{
			id: '400000000000000003',
			author: author(user.id),
			content: 'this was deleted',
			embeds: [],
			attachments: [],
			createdAt: '2026-11-01T10:07:00.000Z',
			editedAt: null,
			deleted: true,
			viaWeb: true
		}
	],
	[CLOSED_TICKET]: [
		// the bot's opening message with layout components (Components V2): no content or embeds
		{
			id: '400000000000000008',
			author: botAuthor,
			content: '',
			embeds: [],
			components: [
				{
					type: 'container',
					accentColor: 0x5865f2,
					spoiler: false,
					items: [
						{
							type: 'section',
							items: [
								{ type: 'text', content: '## Welcome to your ticket\nStaff will be with you soon.' }
							],
							accessory: {
								type: 'thumbnail',
								url: 'https://cdn.discordapp.com/embed/avatars/1.png',
								description: null
							}
						},
						{ type: 'separator', divider: true, spacing: 'small' },
						{ type: 'text', content: '**Order number**\n<script>alert(2)</script> 1234' }
					]
				},
				{
					type: 'row',
					items: [
						{
							type: 'button',
							label: 'Close',
							style: 4,
							disabled: false,
							emoji: { name: '🔒', id: null, animated: false },
							url: null
						},
						{
							type: 'button',
							label: 'Help centre',
							style: 5,
							disabled: false,
							emoji: null,
							url: 'javascript:alert(3)'
						}
					]
				}
			],
			attachments: [],
			createdAt: '2026-10-01T10:00:30.000Z',
			editedAt: null,
			deleted: false,
			viaWeb: false
		},
		// a bot message with an embed (what the bot sends without Components V2)
		{
			id: '400000000000000009',
			author: botAuthor,
			content: '',
			embeds: [
				{
					author: { name: 'Ticket claimed', iconURL: null, url: null },
					color: 0x2ecc71,
					description: 'Staff has claimed this ticket.',
					fields: [{ name: 'Priority', value: 'High', inline: true }],
					footer: { text: 'Discord Tickets', iconURL: null },
					image: null,
					thumbnail: null,
					timestamp: null,
					title: null,
					url: null
				}
			],
			components: [],
			attachments: [],
			createdAt: '2026-10-01T10:00:40.000Z',
			editedAt: null,
			deleted: false,
			viaWeb: false
		},
		{
			id: '400000000000000010',
			author: author(user.id),
			content: 'Refund please',
			embeds: [],
			attachments: [],
			createdAt: '2026-10-01T10:01:00.000Z',
			editedAt: null,
			deleted: false,
			viaWeb: false
		},
		{
			id: '400000000000000011',
			author: {
				id: '0',
				username: 'staff',
				displayName: 'Staff',
				avatar: null,
				bot: false,
				roleColour: null
			},
			content: 'Done, refund issued.',
			embeds: [],
			attachments: [],
			createdAt: '2026-10-02T09:00:00.000Z',
			editedAt: null,
			deleted: false,
			viaWeb: false
		}
	],
	[CLOSABLE_TICKET]: []
});

export const tags = () => [
	{ id: 1, name: 'password', content: 'Reset it here.', regex: 'password', preventedCount: 4 },
	{ id: 2, name: 'refunds', content: 'See the refund policy.', regex: null, preventedCount: 0 }
];

export const polls = () => [
	{
		id: 'named',
		anonymous: false,
		channel: { id: '3', name: 'logs' },
		closedAt: null,
		closesAt: '2030-01-01T10:00:00.000Z',
		createdAt: '2026-12-25T10:00:00.000Z',
		createdBy: { id: '50', displayName: 'Alex', avatar: null },
		maxChoices: 1,
		options: [
			{ label: 'Pizza', votes: 1 },
			{ label: '<b>Pasta</b>', votes: 0 }
		],
		question: 'What should we eat?',
		results: 'LIVE',
		url: `https://discord.com/channels/${GUILD_ID}/3/600000000000000001`,
		voters: 1
	},
	{
		id: 'anonymous',
		anonymous: true,
		channel: { id: '3', name: 'logs' },
		closedAt: null,
		closesAt: null,
		createdAt: '2026-12-24T10:00:00.000Z',
		createdBy: null,
		maxChoices: 1,
		options: [
			{ label: 'Happy', votes: null },
			{ label: 'Not happy', votes: null }
		],
		question: 'How do you feel about the new rules?',
		results: 'CLOSED',
		url: `https://discord.com/channels/${GUILD_ID}/3/600000000000000002`,
		voters: 4
	}
];

// Ticket Tool parity, P3: statistics and the change history
export const statistics = () => ({
	categories: [
		{ id: 1, name: 'Support', created: 5, closed: 4 },
		{ id: null, name: null, created: 1, closed: 0 }
	],
	days: Array.from({ length: 7 }, (_, i) => ({
		date: `2026-11-${String(8 + i).padStart(2, '0')}`,
		created: i,
		closed: i > 0 ? i - 1 : 0
	})),
	open: 2,
	staff: [{ id: '50', claimed: 3, closed: 4, displayName: 'Alex', username: 'alex', avatar: null }],
	totals: {
		avgRating: 4.5,
		avgResolutionTime: '3h',
		avgResponseTime: '12m',
		closed: 15,
		created: 21
	}
});

export const history = (params) => {
	const entries = [
		{
			id: 3,
			action: 'update',
			changes: [{ field: 'name', from: 'Support', to: '<b>Help</b>' }],
			createdAt: '2026-11-14T10:00:00.000Z',
			target: { id: '1', name: 'Help', type: 'category' },
			user: { id: '50', displayName: 'Alex', username: 'alex', avatar: null }
		},
		{
			id: 2,
			action: 'update',
			changes: [{ field: 'primaryColour', from: '#009999', to: '#123456' }],
			createdAt: '2026-11-13T10:00:00.000Z',
			target: { id: GUILD_ID, name: 'Test server', type: 'settings' },
			user: { id: '50', displayName: 'Alex', username: 'alex', avatar: null }
		}
	];
	const type = params.get('type');
	const before = Number(params.get('before')) || Infinity;
	const shown = entries.filter((e) => (!type || e.target.type === type) && e.id < before);
	return { entries: shown.slice(0, 1), next: shown.length > 1 ? shown[0].id : null };
};
