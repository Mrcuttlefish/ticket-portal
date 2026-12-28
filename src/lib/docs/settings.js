/**
 * What every setting does, in plain words. This is the only place setting names and help are written: the settings
 * pages show `help` under each setting (and `more` when it's opened), the Help page lists all of them, and the
 * History page uses `label` for field names.
 *
 * Keys are the bot's field names. Text in `backticks` is shown as code. Check the bot's code before changing a claim.
 *
 * @typedef {Object} SettingDoc
 * @property {string} label the setting's name on the page
 * @property {string} help one or two short sentences: what happens when you change it
 * @property {string[]} [more] details, examples and things that catch people out
 * @property {string} section the id of the section it's in
 */

/** Sections of General settings, in the order they're shown. */
export const GENERAL_SECTIONS = [
	{
		id: 'tickets',
		title: 'Tickets',
		icon: 'fa-solid fa-ticket',
		description: 'How tickets open, close and are saved.'
	},
	{
		id: 'automation',
		title: 'Reminders and auto-close',
		icon: 'fa-solid fa-clock',
		description: 'What happens when nobody replies to a ticket.'
	},
	{
		id: 'working-hours',
		title: 'Working hours and holidays',
		icon: 'fa-solid fa-business-time',
		description:
			'When your staff are around. Members who open a ticket outside these hours are told when staff are back.'
	},
	{
		id: 'channels',
		title: 'Logs and transcripts',
		icon: 'fa-solid fa-hashtag',
		description: 'Where the bot keeps a record of what happened.'
	},
	{
		id: 'auto-replies',
		title: 'Automatic replies',
		icon: 'fa-solid fa-reply',
		description: 'Where the bot can answer messages with a tag by itself.'
	},
	{
		id: 'anonymous',
		title: 'Anonymous polls and tickets',
		icon: 'fa-solid fa-user-secret',
		description: 'What members are told about their privacy.'
	},
	{
		id: 'appearance',
		title: 'Language and appearance',
		icon: 'fa-solid fa-palette',
		description: "How the bot's messages look."
	},
	{
		id: 'dashboard',
		title: 'Dashboard access',
		icon: 'fa-solid fa-user-gear',
		description: 'Let people without the Manage Server permission change settings here.'
	},
	{
		id: 'buttons',
		title: 'Buttons',
		icon: 'fa-solid fa-hand-pointer',
		description: "Change the text, emoji and colour of the bot's buttons, and who can use them.",
		advanced: true
	},
	{
		id: 'webhook',
		title: 'Webhook',
		icon: 'fa-solid fa-plug',
		description: 'For developers: tell another app when a ticket opens or closes.',
		advanced: true
	}
];

/** Sections of a category's settings, in the order they're shown. */
export const CATEGORY_SECTIONS = [
	{
		id: 'basics',
		title: 'Basics',
		icon: 'fa-solid fa-circle-info',
		description: 'What members see when they choose what kind of ticket to open.'
	},
	{
		id: 'access',
		title: 'Staff and access',
		icon: 'fa-solid fa-user-shield',
		description: 'Who answers these tickets, and who gets pinged.'
	},
	{
		id: 'opening',
		title: 'Opening message',
		icon: 'fa-solid fa-message',
		description: 'The first message in every new ticket.'
	},
	{
		id: 'questions',
		title: 'Questions',
		icon: 'fa-solid fa-circle-question',
		description:
			'Ask members up to 5 questions before their ticket opens. The answers are shown in the ticket.'
	},
	{
		id: 'openers',
		title: 'Who can open tickets',
		icon: 'fa-solid fa-user-check',
		description: 'Everyone can, unless you choose roles here.',
		advanced: true
	},
	{
		id: 'channels',
		title: 'Ticket channels',
		icon: 'fa-solid fa-hashtag',
		description: 'Where ticket channels are made and what they are called.',
		advanced: true
	},
	{
		id: 'claiming',
		title: 'Claiming',
		icon: 'fa-solid fa-hand',
		description: 'Let one staff member take charge of a ticket.',
		advanced: true
	},
	{
		id: 'closing',
		title: 'Closing',
		icon: 'fa-solid fa-lock',
		description: 'What happens to a ticket when it closes.',
		advanced: true
	},
	{
		id: 'limits',
		title: 'Limits and working hours',
		icon: 'fa-solid fa-gauge',
		description: 'How many tickets can be open, and when.',
		advanced: true
	},
	{
		id: 'automations',
		title: 'Reminders and automations',
		icon: 'fa-solid fa-robot',
		description: 'Send a tag or close the ticket when nobody replies.',
		advanced: true
	},
	{
		id: 'extras',
		title: 'Extras',
		icon: 'fa-solid fa-toggle-on',
		description: 'Anonymous staff, tag suggestions, private staff threads and creator roles.',
		advanced: true
	}
];

const DURATIONS =
	'Write a number and a unit: `30m` is 30 minutes, `12h` is 12 hours, `2d` is 2 days, `1w` is a week.';
const EVERY_15 =
	'The bot checks every 15 minutes, so it can happen up to 15 minutes late. Anything shorter than 15 minutes is too short to work.';

/** @type {Record<string, SettingDoc>} */
export const GENERAL_DOCS = {
	closeRequests: {
		section: 'tickets',
		label: 'Ask before closing',
		help: 'When staff close a ticket, the member is asked to confirm. When a member closes one, staff are asked.',
		more: [
			'Turn it off to close tickets straight away.',
			'If nobody answers the question, the ticket closes by itself after the time in "Close after".'
		]
	},
	closeButton: {
		section: 'tickets',
		label: 'Show a Close button',
		help: 'Adds a Close button to the first message of every ticket. `/close` always works.'
	},
	claimButton: {
		section: 'tickets',
		label: 'Show a Claim button',
		help: 'Adds a Claim button to the first message, so one staff member can take charge of the ticket.',
		more: ['It only shows in categories that have claiming turned on.']
	},
	archive: {
		section: 'tickets',
		label: 'Save messages',
		help: 'Keeps a copy of ticket messages, so you can read the ticket after it closes.',
		more: ['Transcripts need this. If you turn it off, new messages are lost when a ticket closes.']
	},
	userLimit: {
		section: 'tickets',
		label: 'Open tickets per member',
		help: 'The most tickets one member can have open at once, in all categories together. 0 means no limit.',
		more: ['Each category also has its own limit, which still counts.']
	},
	blocklist: {
		section: 'tickets',
		label: 'Blocked roles',
		help: "Members with any of these roles can't open tickets.",
		more: ['You can also block roles in just one category, in that category’s settings.']
	},
	ticketNumberOffset: {
		section: 'tickets',
		label: 'Continue numbering from',
		help: 'Only needed if you are moving from another ticket bot. If your last ticket was 250, enter 250 and the next one is 251.',
		more: ['Ticket numbers never go down, so a number lower than your newest ticket does nothing.']
	},
	moveRelease: {
		section: 'tickets',
		label: 'Unclaim tickets when they are moved',
		help: 'When staff use `/move` on a claimed ticket, it becomes free for the new category’s staff to claim.'
	},
	moveResend: {
		section: 'tickets',
		label: 'Send the new opening message when moved',
		help: 'When staff use `/move`, the new category’s opening message is sent in the ticket.'
	},
	staleAfter: {
		section: 'automation',
		label: 'Remind after',
		help: 'If nobody writes in a ticket for this long, the bot posts a reminder and pings whoever should reply next. Leave empty for no reminders.',
		more: [DURATIONS, EVERY_15]
	},
	autoClose: {
		section: 'automation',
		label: 'Close after',
		help: 'If there is still no reply this long after the reminder, the ticket closes. Leave empty to never close tickets automatically.',
		more: [
			'Example: remind after `2d` and close after `12h` closes a ticket after 2 and a half days of silence. Any new message starts the count again.',
			'Members are warned halfway. Requests to close that nobody answers also close after this time.',
			DURATIONS
		]
	},
	ghostPing: {
		section: 'automation',
		label: 'Ping members when staff reply',
		help: 'When staff reply and the member has not written for 5 minutes, the bot pings the member and deletes the ping at once.',
		more: [
			'They still get the notification, but the ticket stays tidy. It pings once, then waits until the member writes again.'
		]
	},
	workingHours: {
		section: 'working-hours',
		label: 'Working hours',
		help: 'Set the time staff start and finish each day. Leave a day empty for a day off.',
		more: [
			'Tickets can still be opened outside these hours. To stop that, choose "Don\'t let members open tickets" in a category’s limits.'
		]
	},
	holidays: {
		section: 'working-hours',
		label: 'Holidays',
		help: 'Whole days when staff are away, in the timezone above. Members are told when staff are back.'
	},
	logChannel: {
		section: 'channels',
		label: 'Log channel',
		help: 'The bot posts here when tickets open, close or change, and when someone changes these settings.',
		more: ['Pick a channel only staff can see.']
	},
	logExclude: {
		section: 'channels',
		label: 'What to log',
		help: 'Untick anything you do not want posted in the log channel.'
	},
	transcriptChannel: {
		section: 'channels',
		label: 'Transcript channel',
		help: 'When a ticket closes, a file with the whole conversation is posted here.',
		more: [
			'Needs "Save messages". Everyone who can see this channel can read those tickets, so pick a staff-only channel.'
		]
	},
	transcriptDm: {
		section: 'channels',
		label: 'Send members their transcript',
		help: 'Members get the same file in the message the bot sends them when their ticket closes. Needs "Save messages".'
	},
	autoTag: {
		section: 'auto-replies',
		label: 'Where tags reply automatically',
		help: 'Tags with a trigger answer messages by themselves in the places you choose here.',
		more: ['Triggers are set on the Tags page. A tag with no trigger is only sent with `/tag`.']
	},
	locale: {
		section: 'appearance',
		label: 'Language',
		help: "The language of the bot's messages in this server."
	},
	primaryColour: {
		section: 'appearance',
		label: 'Main colour',
		help: 'Used on most messages.',
		more: ['Use a hex code like `#5865F2`, or a Discord colour name like `Blurple` or `Red`.']
	},
	successColour: {
		section: 'appearance',
		label: 'Success colour',
		help: 'Used when something worked.'
	},
	errorColour: {
		section: 'appearance',
		label: 'Error colour',
		help: 'Used when something went wrong.'
	},
	anonymousPollNotice: {
		section: 'anonymous',
		label: 'Text on anonymous polls',
		help: 'Shown at the bottom of anonymous polls, and to members when they vote in one. Leave empty for the normal text.',
		more: [
			'Polls that are still open are updated when you save. Closed polls keep their text.',
			"This only changes the text. The bot always keeps a private record of who voted, for safety and legal reasons, so don't promise that nobody can ever find out."
		]
	},
	anonymousTicketNotice: {
		section: 'anonymous',
		label: 'Text for anonymous members',
		help: 'Shown at the bottom of the direct message members get when they open an anonymous ticket. Leave empty for the normal text.',
		more: [
			'The part above it, which explains how to chat and what staff can see, always stays.',
			"This only changes the text. The bot always keeps a private record of who opened the ticket, for safety and legal reasons, so don't promise that nobody can ever find out."
		]
	},
	footer: {
		section: 'appearance',
		label: 'Footer',
		help: "Small text at the bottom of the bot's messages. Leave empty for none."
	},
	componentsV2: {
		section: 'appearance',
		label: "Use Discord's new message layout",
		help: 'Opening messages and panels use Discord’s newer look instead of classic embeds.',
		more: [
			"A panel sent with the new look can't be changed back. You would have to send a new panel instead."
		]
	},
	dashboardRoles: {
		section: 'dashboard',
		label: 'Dashboard roles',
		help: 'Members with these roles can use this dashboard without the Manage Server permission. Tick what each role can do.',
		more: [
			'Someone with several of these roles can do everything any of them allows.',
			'Whatever you tick, only members with Manage Server can change this list, read tickets and statistics here, choose staff and ping roles, set where logs, transcripts and webhook events go, delete a category that has tickets, or reset the server.',
			"Only the server's owner can export or import."
		]
	},
	buttons: {
		section: 'buttons',
		label: 'Buttons',
		help: 'Leave a box empty to keep the normal text, emoji or colour.',
		more: [
			'An emoji can be pasted in (🎫), written as a name (`:tickets:`), or be one of your server’s own emoji (`<:name:123456789012345678>`).',
			'"Who can use it" also covers the matching command, so limiting Close also limits `/close`. Members with Manage Server can always use every button.'
		]
	},
	webhookUrl: {
		section: 'webhook',
		label: 'URL',
		help: 'The bot sends a JSON POST here when a ticket opens or closes. Must start with `https://`. Leave empty to turn it off.',
		more: [
			'The events are `ticket.created` and `ticket.closed`. They include the topic, the answers to your questions and the close reason, so only use an address you trust.'
		]
	},
	webhookSecret: {
		section: 'webhook',
		label: 'Secret',
		help: 'Optional. Lets your app check that a request really came from the bot.',
		more: [
			'With a secret, each request has an `X-Signature-256` header: `sha256=` and the HMAC-SHA256 of the body. The secret is never shown again after you save it.'
		]
	}
};

const PLACEHOLDERS =
	'You can use placeholders such as `{username}` and `{num}`. The Help page lists all of them.';

/** @type {Record<string, SettingDoc>} */
export const CATEGORY_DOCS = {
	name: {
		section: 'basics',
		label: 'Name',
		help: 'What this kind of ticket is called, for example Support or Reports. 30 characters at most.'
	},
	description: {
		section: 'basics',
		label: 'Description',
		help: 'One short line that tells members when to pick this category. 100 characters at most.'
	},
	emoji: {
		section: 'basics',
		label: 'Emoji',
		help: 'Shown next to the name. Paste an emoji such as 🎫.',
		more: [
			"To use one of your server's own emoji, enter its ID: type a backslash before the emoji in Discord, send it, and copy the long number."
		]
	},
	buttonLabel: {
		section: 'basics',
		label: 'Panel button text',
		help: 'The text on this category’s button on a panel. Leave empty to use the name.'
	},
	buttonStyle: {
		section: 'basics',
		label: 'Panel button colour',
		help: 'The colour of that button. Send or update the panel to see a change.'
	},
	staffRoles: {
		section: 'access',
		label: 'Staff roles',
		help: 'Members with these roles can see and answer tickets in this category.',
		more: [
			'Pick at least one. A change only affects new tickets: channels that are already open keep the staff they had.'
		]
	},
	pingRoles: {
		section: 'access',
		label: 'Ping roles',
		help: 'These roles are pinged when a ticket opens. Leave empty to ping nobody.',
		more: ['If tickets are private threads, everyone who is pinged is added to the thread.']
	},
	pingRoleRules: {
		section: 'access',
		label: 'Ping rules',
		help: 'Ping different roles depending on who opens the ticket.',
		more: [
			'If the member matches a rule, that rule’s roles are pinged instead of the ping roles above. If they match several rules, the roles from all of them are pinged.'
		]
	},
	requiredRoles: {
		section: 'openers',
		label: 'Required roles',
		help: 'Only members who have all of these roles can open a ticket. Leave empty to allow everyone.',
		more: ['A member who has only some of the roles is turned away, so usually you want just one.']
	},
	blockedRoles: {
		section: 'openers',
		label: 'Blocked roles',
		help: "Members with any of these roles can't open tickets in this category.",
		more: ['This is added to the blocked roles in General settings.']
	},
	openingStyle: {
		section: 'opening',
		label: 'Style',
		help: 'Embed is the coloured box. Off sends no message, only the pings, the answers and the buttons.'
	},
	openingMessage: {
		section: 'opening',
		label: 'Opening message',
		help: 'Say hello and tell members what to do next. The preview shows how it will look.',
		more: [PLACEHOLDERS]
	},
	image: {
		section: 'opening',
		label: 'Image',
		help: 'Optional. A link to a picture to show in the opening message.'
	},
	openDm: {
		section: 'opening',
		label: 'Private message when a ticket opens',
		help: 'Optional. The bot sends this to the member with a link to their ticket.',
		more: ["Members who don't accept private messages from the server won't get it.", PLACEHOLDERS]
	},
	requireTopic: {
		section: 'questions',
		label: 'Ask for a topic',
		help: 'Ask members to describe what they need before the ticket opens. Not used if you add questions.'
	},
	customTopic: {
		section: 'questions',
		label: 'Use an answer as the topic',
		help: 'The answer to this question is used as the ticket’s topic, which staff see in lists.'
	},
	discordCategory: {
		section: 'channels',
		label: 'Discord category',
		help: 'The group in your channel list where ticket channels are made. The bot can create one for you.'
	},
	fallbackCategories: {
		section: 'channels',
		label: 'Overflow categories',
		help: 'Discord allows 50 channels in a category. When the first one is full, new tickets go in these.'
	},
	channelName: {
		section: 'channels',
		label: 'Channel name',
		help: 'For example `ticket-{num}` makes ticket-1, ticket-2 and so on.',
		more: ['You can use `{num}`, `{num:4}` (makes 0012), `{username}` and `{displayname}`.']
	},
	channelType: {
		section: 'channels',
		label: 'Tickets are',
		help: 'Channels work best for most servers. Private threads keep your channel list short.',
		more: [
			'With threads, staff must be able to see the channel the threads are in.',
			"Thread tickets can't be moved with `/move`, and claimed threads can't be hidden from other staff."
		]
	},
	threadParent: {
		section: 'channels',
		label: 'Thread channel',
		help: 'The text channel that ticket threads are made in.'
	},
	ratelimit: {
		section: 'channels',
		label: 'Slow mode',
		help: 'How long members must wait between messages in a ticket.'
	},
	claiming: {
		section: 'claiming',
		label: 'Claiming',
		help: 'Staff can claim a ticket, so everyone knows who is dealing with it.',
		more: [
			'This adds a Claim button to tickets if "Show a Claim button" is on in General settings. The `/claim` command works even when this is off.'
		]
	},
	claimHide: {
		section: 'claiming',
		label: 'Hide claimed tickets from other staff',
		help: 'Only the staff member who claimed it, the member, and anyone added can see the ticket.'
	},
	claimTakeover: {
		section: 'claiming',
		label: 'Staff can take over claimed tickets',
		help: 'If this is off, staff are told that someone has already claimed the ticket.'
	},
	claimReleaseLocked: {
		section: 'claiming',
		label: 'Only the claimer can release',
		help: 'Other staff can’t release a claimed ticket. Members with Manage Server always can.'
	},
	claimedChannelName: {
		section: 'claiming',
		label: 'Channel name while claimed',
		help: 'Optional. For example `claimed-{num}` or `{claimer}-{num}`. Leave empty to keep the name.',
		more: ['Discord only allows 2 renames every 10 minutes, so a rename can be late or skipped.']
	},
	claimedCategory: {
		section: 'claiming',
		label: 'Move claimed tickets to',
		help: 'Optional. A different Discord category for claimed tickets.'
	},
	claimButton: {
		section: 'claiming',
		label: 'Claim button',
		help: 'Show the Claim button in this category. Normally this follows General settings.'
	},
	keepClosedFor: {
		section: 'closing',
		label: 'When a ticket closes',
		help: 'Delete the channel, or keep it for staff.',
		more: [
			'If you keep it, the member can no longer see the channel. Staff get buttons to reopen the ticket, save a transcript or delete the channel.'
		]
	},
	closedChannelName: {
		section: 'closing',
		label: 'Channel name when closed',
		help: 'Optional. For example `closed-{num}`. Reopening the ticket puts the old name back.',
		more: ['Discord only allows 2 renames every 10 minutes, so a rename can be late or skipped.']
	},
	closedLimit: {
		section: 'closing',
		label: 'Kept closed tickets per member',
		help: 'A member with this many closed tickets still in the channel list can’t open another. 0 means no limit.'
	},
	closedMessage: {
		section: 'closing',
		label: 'Closed message',
		help: 'Optional. Added to the message the member gets when their ticket closes.',
		more: [
			'You can use everything from the opening message, plus `{claimer}`, `{reason}` and `{age}`.'
		]
	},
	reopenedMessage: {
		section: 'closing',
		label: 'Reopened message',
		help: 'Optional. Sent in the ticket when staff reopen it.'
	},
	onCreatorLeave: {
		section: 'closing',
		label: 'When the member leaves the server',
		help: 'What happens to their open tickets.'
	},
	enableFeedback: {
		section: 'closing',
		label: 'Ask for feedback',
		help: 'When members close their ticket, ask for a rating from 1 to 5 and a comment.',
		more: ['You can see the average rating on the Statistics page.']
	},
	closeButton: {
		section: 'closing',
		label: 'Close button',
		help: 'Show the Close button in this category. Normally this follows General settings.'
	},
	archive: {
		section: 'closing',
		label: 'Save messages',
		help: 'Keep a copy of the messages in this category. Transcripts need it. Normally this follows General settings.'
	},
	memberLimit: {
		section: 'limits',
		label: 'Open tickets per member',
		help: 'How many tickets one member can have open in this category.'
	},
	roleLimits: {
		section: 'limits',
		label: 'Different limits for some roles',
		help: 'Give some roles a higher or lower limit than everyone else.',
		more: ['A member with several of these roles gets the highest limit.']
	},
	totalLimit: {
		section: 'limits',
		label: 'Open tickets in total',
		help: 'When this many tickets are open in this category, nobody can open another. 50 at most.'
	},
	cooldown: {
		section: 'limits',
		label: 'Wait between tickets',
		help: 'After opening a ticket, a member must wait this long to open another here. Leave empty for no wait.',
		more: [DURATIONS]
	},
	outOfHours: {
		section: 'limits',
		label: 'Outside working hours',
		help: 'Choose whether members can open tickets when staff are away.'
	},
	workingHours: {
		section: 'limits',
		label: 'Different working hours for this category',
		help: 'If this is off, the working hours in General settings are used.'
	},
	staleAfter: {
		section: 'automations',
		label: 'Remind after',
		help: 'Leave empty to follow General settings. Enter a time such as `2d`, or `off` for no reminders in this category.',
		more: [DURATIONS, EVERY_15]
	},
	autoClose: {
		section: 'automations',
		label: 'Close after',
		help: 'How long after the reminder the ticket closes. Leave empty to follow General settings, or enter `off`.',
		more: [DURATIONS]
	},
	automations: {
		section: 'automations',
		label: 'Automations',
		help: 'Extra rules for when someone has not replied, for example "send the tag `waiting` after 4 hours".',
		more: [
			'Each rule runs once every time the ticket is waiting for a reply. ' + EVERY_15,
			'Up to 10 rules, from 15 minutes to 90 days.'
		]
	},
	anonymous: {
		section: 'extras',
		label: 'Anonymous staff',
		help: 'The bot posts every staff reply as "Staff", so members can\'t see who answered.',
		more: [
			'If this is off, staff can still choose to reply anonymously with `/anonymous`.',
			'If you turn this off later, staff stay hidden in the tickets that were open while it was on.',
			'Discord can still show who used other slash commands, so staff should use the buttons instead.',
			"Who really wrote a reply is only kept in the bot's database, log files and the owner's export."
		]
	},
	anonymousCreator: {
		section: 'extras',
		label: 'Anonymous members',
		help: 'Staff and admins see whoever opens a ticket as "Anonymous member".',
		more: [
			'Members chat through direct messages with the bot, so they need to have those turned on.',
			"Who they are is only kept in the bot's database, log files and the owner's export.",
			'This applies to new tickets.'
		]
	},
	suggestTags: {
		section: 'extras',
		label: 'Suggest tags first',
		help: 'Before a ticket opens, show up to 3 tags that match what the member wrote. They may not need the ticket.',
		more: ['This needs questions or a topic, because the bot looks for matches in those answers.']
	},
	staffThread: {
		section: 'extras',
		label: 'Private staff thread',
		help: 'Adds a thread to each ticket where staff can talk without the member seeing it.',
		more: ["Not available when tickets are threads, because threads can't have their own threads."]
	},
	creatorRoles: {
		section: 'extras',
		label: 'Creator roles',
		help: 'Give or take roles from the member when their ticket opens, is claimed or closes.',
		more: [
			"You can only pick roles you could manage yourself and that are below the bot's highest role. The bot never gives out roles with moderation or admin permissions."
		]
	}
};

export const DOCS = { general: GENERAL_DOCS, category: CATEGORY_DOCS };

/** Placeholders for messages, shown on the Help page. */
export const PLACEHOLDER_GROUPS = [
	{
		title: 'Opening, closed, reopened and private messages',
		items: [
			['{username}', 'mentions the member'],
			['{displayname}', "the member's name in this server"],
			['{num}', 'the ticket number. `{num:4}` adds zeros: 0012'],
			['{topic}', "the ticket's topic"],
			['{category}', "the category's name"],
			['{description}', "the category's description"]
		]
	},
	{
		title: 'Only in the opening message',
		items: [
			['{avgResponseTime}', 'how long the first reply usually takes'],
			['{avgResolutionTime}', 'how long tickets usually stay open'],
			['{avgRating}', 'the average feedback rating']
		]
	},
	{
		title: 'Only in the closed message',
		items: [
			['{claimer}', 'the staff member who claimed the ticket'],
			['{reason}', 'why the ticket was closed'],
			['{age}', 'how long ago the ticket was opened']
		]
	},
	{
		title: 'Channel names',
		items: [
			['{num}', 'the ticket number. `{num:4}` adds zeros: 0012'],
			['{username}', "the member's username"],
			['{displayname}', "the member's name in this server"],
			['{claimer}', 'the staff member who claimed it (only while claimed)']
		]
	},
	{
		title: 'Tags',
		items: [
			['{user}', 'mentions the member the tag is for'],
			['{user.name}', "that member's name"],
			['{user.id}', "that member's ID"],
			['{author}', 'mentions whoever sent the tag or set it off'],
			['{channel}', 'links to the channel'],
			['{server}', "the server's name"],
			['{ticket.number}', 'the ticket number (only in tickets)'],
			['{ticket.creator}', 'mentions the member who opened the ticket (only in tickets)']
		]
	}
];

/**
 * Split text on `backticks` so it can be rendered without HTML.
 * @param {string} text
 * @returns {{ code: boolean, text: string }[]}
 */
export const splitCode = (text) =>
	text
		.split('`')
		.map((part, i) => ({ code: i % 2 === 1, text: part }))
		.filter((part) => part.text);

/**
 * A field's name on the settings pages, for the change history. Unknown fields keep their own name.
 * @param {string} type the changed thing: `settings` or `category`
 * @param {string} field
 */
export const fieldLabel = (type, field) =>
	(type === 'settings' ? GENERAL_DOCS : type === 'category' ? CATEGORY_DOCS : {})[field]?.label ??
	field;

/**
 * Every setting for the Help page, grouped by page and section, filtered by a search.
 * @param {string} [search]
 */
export function searchDocs(search = '') {
	const words = search.toLowerCase().split(/\s+/).filter(Boolean);
	const matches = (section, doc) => {
		const text = [section.title, doc.label, doc.help, ...(doc.more ?? [])].join(' ').toLowerCase();
		return words.every((word) => text.includes(word));
	};
	const group = (page, sections) =>
		sections
			.map((section) => ({
				...section,
				settings: Object.entries(DOCS[page])
					.filter(([, doc]) => doc.section === section.id && matches(section, doc))
					.map(([key, doc]) => ({ key, ...doc }))
			}))
			.filter((section) => section.settings.length > 0);
	return {
		general: group('general', GENERAL_SECTIONS),
		category: group('category', CATEGORY_SECTIONS)
	};
}
