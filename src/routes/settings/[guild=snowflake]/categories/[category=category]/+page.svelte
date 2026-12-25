<script>
	import { run, preventDefault } from 'svelte/legacy';

	import ms from 'ms';
	import emoji from 'emoji-name-map';
	import { renderMarkdown } from '$lib/util/markdown';
	import { v4 as uuidv4 } from 'uuid';
	import CategoryQuestions from '$components/CategoryQuestions/Questions.svelte';
	import { questionsState as qS } from '$components/state.svelte';
	import Required from '$components/Required.svelte';
	import Help from '$components/settings/Help.svelte';
	import Hint from '$components/settings/Hint.svelte';
	import Section from '$components/settings/Section.svelte';
	import RoleSelect from '$components/settings/RoleSelect.svelte';
	import RoleLimits from '$components/settings/RoleLimits.svelte';
	import PingRoleRules from '$components/settings/PingRoleRules.svelte';
	import OverrideSelect from '$components/settings/OverrideSelect.svelte';
	import AutomationRules from '$components/settings/AutomationRules.svelte';
	import CreatorRoles from '$components/settings/CreatorRoles.svelte';
	import WorkingHours from '$components/settings/WorkingHours.svelte';
	import DiscordPreview from '$components/settings/DiscordPreview.svelte';
	import { closedMessagePreview, openingButtons, openingMessagePreview } from '$lib/util/preview';
	import {
		TICKET_ACCESS,
		BUTTON_STYLES,
		automationsFromForm,
		automationsToForm,
		cleanPingRoleRules,
		cleanRoleLimits,
		closedChannelFromForm,
		closedChannelToForm,
		creatorRolesFromForm,
		creatorRolesToForm,
		durationToInput,
		inputToDuration,
		optionalText,
		workingHoursFromForm,
		workingHoursToForm
	} from '$lib/util/settings';
	import { getContext, onMount } from 'svelte';
	import { beforeNavigate } from '$app/navigation';
	import ErrorBox from '$components/ErrorBox.svelte';
	/**
	 * @typedef {Object} Props
	 * @property {import('./$types').PageData} data
	 */

	/** @type {Props} */
	let { data } = $props();

	let modified = $state(false);

	beforeNavigate((navigation) => {
		if (modified && !confirm('You have unsaved changes; are you sure you want to leave?')) {
			navigation.cancel();
		}
	});

	onMount(async () => {
		window.addEventListener('beforeunload', (event) => {
			if (modified) {
				event.preventDefault();
				event.returnValue = '';
			}
		});
	});

	let { category, channels, roles, url } = $state(data);
	// dashboard roles can't choose staff roles (the bot refuses), see the general page
	const viaDashboardRole = data.guild?.viaDashboardRole === true;

	const slowmodes = [
		'5s',
		'10s',
		'15s',
		'30s',
		'1m',
		'2m',
		'5m',
		'10m',
		'15m',
		'30m',
		'1h',
		'2h',
		'6h'
	];

	qS.questions = category.questions;
	// text channels, for thread tickets
	const textChannels = channels
		.filter((c) => c.type === 0)
		.sort((a, b) => (a.rawPosition ?? 0) - (b.rawPosition ?? 0));
	channels = channels.filter((c) => c.type === 4); // category
	roles = roles.filter((r) => r.name !== '@everyone').sort((a, b) => b.rawPosition - a.rawPosition);
	roles.forEach((r) => {
		r._hexColor = r.color > 0 ? `#${r.color.toString(16).padStart(6, '0')}` : null;
		r._style = r._hexColor ? `color: ${r._hexColor}` : '';
	});

	category.cooldown = durationToInput(category.cooldown);
	// per-category overrides: null = use the server setting, 0 = off
	category.autoClose = durationToInput(category.autoClose, { allowOff: true });
	category.staleAfter = durationToInput(category.staleAfter, { allowOff: true });
	category.archive ??= null;
	// Ticket Tool parity options (bot PR #28); the defaults match the old behaviour
	category.openingStyle ??= 'EMBED';
	category.claimHide ??= true;
	category.claimTakeover ??= false;
	category.claimReleaseLocked ??= false;
	category.claimedChannelName ??= '';
	category.claimedCategory ??= '';
	let closedChannel = $state(closedChannelToForm(category.keepClosedFor));
	category.claimButton ??= null;
	category.closeButton ??= null;
	category.blockedRoles ??= [];
	category.fallbackCategories ??= [];
	category.pingRoleRules = (category.pingRoleRules ?? []).map((r) => ({
		roles: [...(r.roles ?? [])],
		ping: [...(r.ping ?? [])]
	}));
	category.roleLimits = (category.roleLimits ?? []).map((r) => ({ ...r }));
	// Ticket Tool parity, P2 (bot PR #31)
	category.buttonLabel ??= '';
	category.buttonStyle ??= '';
	category.closedChannelName ??= '';
	category.closedLimit ??= 0;
	category.closedMessage ??= '';
	category.openDm ??= '';
	category.reopenedMessage ??= '';
	category.staffThread ??= false;
	category.outOfHours ??= 'WARN';
	category.creatorRoles = creatorRolesToForm(category.creatorRoles);
	// Ticket Tool parity, P3 (bot PR #32)
	category.channelType ??= 'CHANNEL';
	category.threadParent ??= '';
	category.onCreatorLeave ??= 'CLOSE';
	category.automations = automationsToForm(category.automations);
	const tags = (data.tags ?? [])
		.map((t) => ({ name: t.name }))
		.sort((a, b) => a.name.localeCompare(b.name));
	// null = use the server's working hours
	let customHours = $state(Array.isArray(category.workingHours));
	category.workingHours = workingHoursToForm(category.workingHours ?? data.settings?.workingHours);
	const serverSettings = data.settings ?? {};
	let showAdvanced = $state(
		category.roleLimits.length > 0 ||
			category.pingRoleRules.length > 0 ||
			category.fallbackCategories.length > 0 ||
			category.blockedRoles.length > 0 ||
			Object.values(category.creatorRoles).some((c) => c.add.length + c.remove.length > 0) ||
			[category.archive, category.claimButton, category.closeButton].some((v) => v !== null) ||
			category.autoClose !== '' ||
			category.staleAfter !== ''
	);

	let error = $state(null);
	let loadingSubmit = $state(false);
	let loadingDelete = $state(false);

	const submit = async () => {
		try {
			// error = null;
			loadingSubmit = true;
			const json = { ...category };

			if (category.discordCategory === 'new') json.discordCategory = null;
			json.cooldown = inputToDuration(category.cooldown, { field: 'Cooldown' });
			json.autoClose = inputToDuration(category.autoClose, {
				allowOff: true,
				field: 'Auto close after'
			});
			json.staleAfter = inputToDuration(category.staleAfter, {
				allowOff: true,
				field: 'Stale after'
			});
			json.keepClosedFor = closedChannelFromForm(closedChannel);
			json.claimedChannelName = category.claimedChannelName.trim() || null;
			json.claimedCategory = category.claimedCategory || null;
			json.roleLimits = cleanRoleLimits(category.roleLimits);
			json.pingRoleRules = cleanPingRoleRules(category.pingRoleRules);
			json.fallbackCategories = category.fallbackCategories.filter(
				(id) => id !== category.discordCategory
			);
			json.buttonLabel = optionalText(category.buttonLabel);
			json.buttonStyle = category.buttonStyle || null;
			json.closedChannelName = optionalText(category.closedChannelName);
			json.closedLimit = Math.max(0, Math.min(100, Number(category.closedLimit) || 0));
			json.closedMessage = optionalText(category.closedMessage);
			json.openDm = optionalText(category.openDm);
			json.reopenedMessage = optionalText(category.reopenedMessage);
			json.creatorRoles = creatorRolesFromForm(category.creatorRoles);
			json.workingHours = customHours ? workingHoursFromForm(category.workingHours) : null;
			json.threadParent = category.channelType === 'THREAD' ? category.threadParent || null : null;
			if (category.channelType === 'THREAD' && !json.threadParent)
				throw new Error('Choose the channel that thread tickets are created in.');
			// only Manage Server can change who's pinged and where tickets go, so these aren't sent
			if (viaDashboardRole) for (const field of TICKET_ACCESS) delete json[field];
			json.automations = automationsFromForm(category.automations);

			if (json.name.length > 30) throw new Error(`The name is too long (${json.name.length}>30).`);

			if (json.description.length > 100)
				throw new Error(`The description is too long (${json.description.length}>100).`);

			json.questions = qS.questions.map((q) => {
				if (!q.type) throw `Choose a type for the "${q.label}" question.`;
				if (q.type === 'MENU' && !(q.options?.length > 0))
					throw `The "${q.label}" question needs at least one option. Use Edit next to Options to add some.`;
				if (q.type === 'TEXT') {
					if (q.value.length > 0 && q.value.length < q.minLength)
						throw `The value of the "${q.label}" question is shorter than the minimum length.`;
					if (q.value.length > q.maxLength)
						throw `The value of the "${q.label}" question is longer than the maximum length.`;
				}
				delete q._real;
				return q;
			});

			if (json.questions.find((q) => q.id === json.customTopic) === undefined)
				json.customTopic = null;

			const response = await fetch(url, {
				method: category.id ? 'PATCH' : 'POST',
				body: JSON.stringify(json),
				credentials: 'include',
				headers: {
					'Content-Type': 'application/json; charset=UTF-8'
				}
			});
			const body = await response.json();

			if (!response.ok) {
				throw body;
			} else {
				modified = false;
				window.location = './';
			}
		} catch (err) {
			loadingSubmit = false;
			error = err;
			window.scroll({
				top: 0,
				behavior: 'smooth'
			});
		}
	};

	const del = async () => {
		try {
			const confirmed = confirm(
				'Are you sure?\nThis will delete all associated tickets (including messages, feedback, etc).'
			);
			if (!confirmed) return false;
			// error = null;
			loadingDelete = true;

			const response = await fetch(url, {
				method: 'DELETE',
				credentials: 'include'
			});
			const body = await response.json();

			if (!response.ok) throw body;
			else window.location = './';
		} catch (err) {
			loadingDelete = false;
			error = err;
			window.scroll({
				top: 0,
				behavior: 'smooth'
			});
		}
	};

	const getRole = (id) => roles.find((r) => r.id === id);
	const safeMs = (value) => {
		try {
			return ms(String(value)) ?? null;
		} catch {
			return null;
		}
	};

	run(() => {
		category.customTopic = qS.questions.find((q) => q.id === category.customTopic)
			? category.customTopic
			: null;
	});
	// previews of what members and staff will see in Discord
	const bot = $derived({ avatar: data.client?.avatar, name: data.client?.username ?? 'Tickets' });
	const me = $derived({
		avatar: data.user?.avatar
			? `https://cdn.discordapp.com/avatars/${data.user.id}/${data.user.avatar}.webp`
			: null,
		name: data.user?.username ?? 'member'
	});
	const previewFields = $derived(
		qS.questions.length > 0
			? qS.questions.map((q) => ({
					name: q.label || 'Question',
					value: q.type === 'MENU' ? (q.options?.[0]?.label ?? 'An option') : 'An example answer'
				}))
			: category.requireTopic
				? [{ name: 'Topic', value: 'An example topic' }]
				: []
	);
	const openingPreview = $derived(
		openingMessagePreview({
			bot,
			buttons: openingButtons({
				claim:
					category.claiming && (category.claimButton ?? serverSettings.claimButton)
						? 'claim'
						: null,
				close: category.closeButton ?? serverSettings.closeButton,
				edit: previewFields.length > 0
			}),
			category,
			colour: serverSettings.primaryColour,
			creator: category.anonymousCreator ? { avatar: null, name: 'Anonymous member' } : me,
			fields: previewFields,
			footer: serverSettings.footer,
			pingRoles: (category.pingRoles ?? [])
				.map(getRole)
				.filter(Boolean)
				.map((r) => ({ color: r._hexColor, name: r.name })),
			stats: data.guild?.stats,
			style: category.openingStyle,
			v2: serverSettings.componentsV2 === true
		})
	);
	const closedPreview = $derived(
		closedMessagePreview({
			archive: category.archive ?? serverSettings.archive ?? true,
			bot,
			closedBy: category.anonymous ? 'Staff' : me.name,
			colour: serverSettings.primaryColour,
			footer: serverSettings.footer,
			keepClosedFor: closedChannel.mode === 'timed' ? (safeMs(closedChannel.after) ?? 0) : 0
		})
	);

	// TODO: migrate
	run(() => {
		category.requireTopic = qS.questions.length > 0 ? false : category.requireTopic;
	});
</script>

<div class="mx-auto max-w-5xl px-4">
	<a href="./" class="text-sm text-gray-500 hover:text-blurple dark:text-slate-400"
		><i class="fa-solid fa-arrow-left"></i> Categories</a
	>
	<h1 class="mt-1 text-3xl font-bold">
		{emoji.get(category.emoji) ?? ''}
		{category.name || 'New category'}
	</h1>
	<p class="text-gray-500 dark:text-slate-400">
		<a
			href="https://discordtickets.app/configuration/categories"
			target="_blank"
			rel="noopener noreferrer"
			class="text-blurple hover:underline">Documentation</a
		>
	</p>
</div>
<div class="m-2 mx-auto max-w-5xl p-4 text-lg">
	{#if error}
		<ErrorBox {error} />
	{/if}
	<form onsubmit={preventDefault(() => submit())} onchange={() => (modified = true)} class="my-4">
		<div class="grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-12">
			<div class="flex flex-col gap-6">
				<Section
					id="basics"
					title="Basics"
					icon="fa-solid fa-circle-info"
					description="How the category appears in panels and menus."
				>
					<div>
						<label class="font-medium">
							Name
							<Required />
							<input type="text" class="input form-input" required bind:value={category.name} />
							<Hint>The name of the category</Hint>
						</label>
					</div>
					<div>
						<label class="font-medium">
							Description
							<Required />
							<input
								type="text"
								class="input form-input"
								required
								bind:value={category.description}
							/>
							<Hint>What is this category for?</Hint>
						</label>
					</div>
					<div>
						<label class="font-medium">
							Emoji
							<Required />
							<span class="text-2xl">{emoji.get(category.emoji) ?? ''}</span>
							<input type="text" class="input form-input" required bind:value={category.emoji} />
							<Hint>Emoji used for buttons & dropdowns</Hint>
						</label>
					</div>
					<div>
						<label class="font-medium">
							Image
							<input type="url" class="input form-input" bind:value={category.image} />
							<Hint>A link to an image to be sent with the opening message.</Hint>
						</label>
					</div>
					<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
						<label class="font-medium">
							Panel button label
							<input
								type="text"
								class="input form-input"
								maxlength="80"
								placeholder={category.name || 'The category name'}
								bind:value={category.buttonLabel}
							/>
						</label>
						<label class="font-medium">
							Panel button colour
							<select class="input form-multiselect" bind:value={category.buttonStyle}>
								<option value="">Default</option>
								{#each BUTTON_STYLES as [style, label] (style)}
									<option value={style}>{label}</option>
								{/each}
							</select>
						</label>
						<Hint>Used when this category is a button on a panel.</Hint>
					</div>
				</Section>
				<Section id="channels" title="Ticket channels" icon="fa-solid fa-hashtag">
					<div>
						<label class="font-medium">
							Tickets are
							<select
								class="input form-multiselect"
								disabled={viaDashboardRole}
								bind:value={category.channelType}
							>
								<option value="CHANNEL">Channels</option>
								<option value="THREAD">Private threads in a channel</option>
							</select>
							<Hint
								>Threads keep the channel list short. Staff need to see the channel, and members
								only see their own threads. Thread tickets can't be moved with /move, and claimed
								threads can't be hidden from other staff.{#if viaDashboardRole}
									Only members with Manage Server can change this.{/if}</Hint
							>
						</label>
					</div>
					{#if category.channelType === 'THREAD'}
						<div>
							<label class="font-medium">
								Thread channel
								<Required />
								<select
									class="input form-multiselect"
									required
									disabled={viaDashboardRole}
									bind:value={category.threadParent}
								>
									<option value="" disabled>Choose a channel</option>
									{#each textChannels as channel (channel.id)}
										<option value={channel.id}># {channel.name}</option>
									{/each}
								</select>
								<Hint>The text channel that ticket threads are created in.</Hint>
							</label>
						</div>
					{/if}
					<div>
						<label class="font-medium">
							Discord category
							<Required />
							<select class="input form-multiselect" required bind:value={category.discordCategory}>
								{#if !category.discordCategory || category.discordCategory === 'new'}
									<option value="new">Create a new category</option>
									<hr />
								{/if}
								{#each channels as channel}
									<option value={channel.id} class="p-1">
										<!-- <i class="fa-solid fa-hashtag text-gray-500 dark:text-slate-400" /> -->
										{channel.name}
									</option>
								{/each}
							</select>
							<Hint>Which category channel should ticket channels be created under?</Hint>
						</label>
					</div>
					<div>
						<label class="font-medium">
							Channel name
							{#if category.id}
								<Required />
							{/if}
							<input
								type="text"
								class="input form-input"
								placeholder="ticket-{'{'}num{'}'}"
								required={!!category.id}
								bind:value={category.channelName}
							/>
							<Hint>The name of ticket channels</Hint>
						</label>
						{#if category.channelName}
							<p class="mb-1 mt-2 text-sm font-semibold">Preview</p>
							<div
								class="block w-full break-words rounded-md bg-blurple/20 p-3 font-mono text-sm shadow-sm dark:bg-blurple/20"
							>
								<i class="fa-solid fa-hashtag text-gray-500 dark:text-slate-400"></i>
								<span class="marked">
									<!-- eslint-disable-next-line svelte/no-at-html-tags -- sanitised by renderMarkdown -->
									{@html renderMarkdown(category.channelName.replace(/\n/g, '\n\n'), [
										[/{+\s?num(ber)?\s?}+/gi, 1],
										[/{+\s?(nick|display)(name)?\s?}+/gi, getContext('user').username],
										[/{+\s?(user)?name\s?}+/gi, getContext('user').username]
									])}
								</span>
							</div>
						{/if}
					</div>
					<div>
						<label class="font-medium">
							Slow mode
							<select class="input form-multiselect font-normal" bind:value={category.ratelimit}>
								<option value={null} class="p-1">
									<!-- <i class="fa-solid fa-at text-gray-500 dark:text-slate-400" /> -->
									Off
								</option>
								{#each slowmodes as slowmode}
									<option value={ms(slowmode) / 1000} class="p-1">
										<!-- <i class="fa-solid fa-at text-gray-500 dark:text-slate-400" /> -->
										{slowmode}
									</option>
								{/each}
							</select>
							<Hint>Should slow mode be enabled?</Hint>
						</label>
					</div>
				</Section>
				<Section id="closing" title="Closed tickets" icon="fa-solid fa-lock">
					<div>
						<label class="font-medium">
							When the creator leaves the server
							<select class="input form-multiselect" bind:value={category.onCreatorLeave}>
								<option value="CLOSE">Close their tickets</option>
								<option value="DELETE">Close their tickets and delete the channels</option>
								<option value="KEEP">Keep their tickets open</option>
							</select>
						</label>
					</div>
					<div>
						<label class="font-medium">
							When a ticket closes
							<select class="input form-multiselect" bind:value={closedChannel.mode}>
								<option value="delete">Delete the channel</option>
								<option value="keep">Keep the channel until staff delete it</option>
								<option value="timed">Keep the channel, then delete it after a while</option>
							</select>
							<Hint
								>Kept channels are locked: the member who opened the ticket (and anyone added) can't
								see them any more. Staff can reopen the ticket, save a transcript or delete the
								channel.</Hint
							>
						</label>
					</div>
					{#if closedChannel.mode === 'timed'}
						<div>
							<label class="font-medium">
								Delete closed channels after
								<Required />
								<input
									type="text"
									class="input form-input"
									placeholder="e.g. 1d"
									required
									bind:value={closedChannel.after}
								/>
							</label>
						</div>
					{/if}
					{#if closedChannel.mode !== 'delete'}
						<div>
							<label class="font-medium">
								Channel name when closed
								<input
									type="text"
									class="input form-input"
									maxlength="100"
									placeholder="Keep the name. Use e.g. closed-{'{'}num{'}'}"
									bind:value={category.closedChannelName}
								/>
								<Hint
									>Reopening puts the old name back. Discord only allows 2 renames every 10 minutes.</Hint
								>
							</label>
						</div>
						<div>
							<label class="font-medium">
								Kept closed tickets per member
								<input
									type="number"
									min="0"
									max="100"
									class="input form-input"
									bind:value={category.closedLimit}
								/>
								<Hint
									>Members can't open a new ticket while they have this many closed tickets still
									waiting to be deleted. 0 means no limit.</Hint
								>
							</label>
						</div>
					{/if}
					<div>
						<label class="font-medium">
							Closed message
							<textarea
								class="input form-input"
								rows="3"
								maxlength="2000"
								placeholder="Optional, e.g. Thanks for contacting us, {'{'}username{'}'}!"
								bind:value={category.closedMessage}
							></textarea>
							<Hint
								>Added to the closed message and the DM to the member. Supports the opening message
								placeholders plus {'{'}claimer{'}'}, {'{'}reason{'}'} and {'{'}age{'}'}.</Hint
							>
						</label>
					</div>
					<div>
						<label class="font-medium">
							Reopened message
							<textarea
								class="input form-input"
								rows="2"
								maxlength="2000"
								placeholder="Optional, sent when staff reopen a ticket"
								bind:value={category.reopenedMessage}
							></textarea>
						</label>
					</div>
					{#if closedChannel.mode !== 'delete'}
						<div class="md:col-span-2">
							<p class="mb-1 mt-2 text-sm font-semibold">What staff see when a ticket closes</p>
							<DiscordPreview message={closedPreview} label="Closed ticket preview" />
						</div>
					{/if}
				</Section>
				<Section id="access" title="Access and pings" icon="fa-solid fa-user-shield">
					<div>
						<label class="font-medium">
							Staff roles
							{#if !viaDashboardRole}<Required />{/if}
							<select
								multiple
								required={!viaDashboardRole}
								disabled={viaDashboardRole}
								class="input form-multiselect h-44 font-normal"
								bind:value={category.staffRoles}
							>
								{#each roles as role}
									<option value={role.id} class="m-1 rounded p-1" style={role._style}>
										<!-- <i class="fa-solid fa-at text-gray-500 dark:text-slate-400" style={role._style} /> -->
										{role.unicodeEmoji || ''}
										{role.name}
									</option>
								{/each}
							</select>
							{#if viaDashboardRole}
								<Hint
									>Roles that will be able to view tickets. Only members with Manage Server can
									change this.</Hint
								>
							{:else}
								<Hint>Roles that will be able to view tickets.</Hint>
							{/if}
						</label>
					</div>
					<div>
						<label class="font-medium">
							Required roles
							<select
								multiple
								class="input form-multiselect h-44 font-normal"
								bind:value={category.requiredRoles}
							>
								{#each roles as role}
									<option value={role.id} class="m-1 rounded p-1" style={role._style}>
										<!-- <i class="fa-solid fa-at text-gray-500 dark:text-slate-400" style={role._style} /> -->
										{role.unicodeEmoji || ''}
										{role.name}
									</option>
								{/each}
							</select>
							<Hint>Roles that a user needs to create a ticket.</Hint>
						</label>
					</div>
					<div>
						<label class="font-medium">
							Ping roles
							<select
								multiple
								class="input form-multiselect h-44 font-normal"
								disabled={viaDashboardRole}
								bind:value={category.pingRoles}
							>
								{#each roles as role}
									<option value={role.id} class="m-1 rounded p-1" style={role._style}>
										<!-- <i class="fa-solid fa-at text-gray-500 dark:text-slate-400" style={role._style} /> -->
										{role.unicodeEmoji || ''}
										{role.name}
									</option>
								{/each}
							</select>
							<Hint
								>Roles that should be pinged upon ticket creation. In thread tickets, pinged roles
								are added to the thread.{#if viaDashboardRole}
									Only members with Manage Server can change this.{/if}</Hint
							>
						</label>
					</div>
				</Section>
				<Section id="opening" title="Opening message" icon="fa-solid fa-message">
					<div>
						<label class="font-medium">
							Style
							<select class="input form-multiselect" bind:value={category.openingStyle}>
								<option value="EMBED">Embed</option>
								<option value="TEXT">Plain text</option>
								<option value="OFF">Off</option>
							</select>
							<Hint
								>Embed uses the new Discord layout if it's turned on in General settings. Off only
								sends the pings, the topic or answers, and the buttons.</Hint
							>
						</label>
					</div>
					<div>
						<label class="font-medium">
							Opening message
							{#if category.openingStyle !== 'OFF'}
								<Required />
							{/if}
							<textarea
								class="input form-input"
								required={category.openingStyle !== 'OFF'}
								disabled={category.openingStyle === 'OFF'}
								rows="4"
								maxlength="1000"
								bind:value={category.openingMessage}
							></textarea>
							<Hint>Content to be sent in the opening message of each ticket.</Hint>
						</label>
						<p class="mb-1 mt-2 text-sm font-semibold">Preview</p>
						<DiscordPreview message={openingPreview} label="Opening message preview" />
						<Hint>
							{#if category.openingStyle === 'OFF'}
								With the opening message off, only the mentions and buttons are sent.
							{:else if category.openingStyle === 'EMBED' && serverSettings.componentsV2}
								This server uses Discord's new message layout (General settings).
							{/if}
							Placeholders are filled in with example values.
						</Hint>
					</div>
					<div>
						<label for="requireTopic" class="font-medium">
							Require topic
							<input
								type="checkbox"
								id="requireTopic"
								name="requireTopic"
								class="form-checkbox"
								disabled={qS.questions.length > 0}
								bind:checked={category.requireTopic}
							/>
							<Hint>Require a topic before ticket creation?</Hint>
						</label>
					</div>
					<div>
						<label class="font-medium">
							DM when a ticket opens
							<textarea
								class="input form-input"
								rows="2"
								maxlength="2000"
								placeholder="Optional, e.g. We got your ticket and will reply soon."
								bind:value={category.openDm}
							></textarea>
							<Hint
								>Sent to the member with a link to the ticket. Supports the opening message
								placeholders.</Hint
							>
						</label>
					</div>
				</Section>
				<Section id="limits" title="Limits" icon="fa-solid fa-gauge">
					<div>
						<label class="font-medium">
							Outside working hours
							<select class="input form-multiselect" bind:value={category.outOfHours}>
								<option value="WARN">Open the ticket and say when staff are back</option>
								<option value="BLOCK">Don't let members open tickets</option>
							</select>
						</label>
					</div>
					<div>
						<label for="customHours" class="font-medium">
							Different working hours for this category
							<input
								type="checkbox"
								id="customHours"
								class="form-checkbox"
								bind:checked={customHours}
							/>
							<Hint>Otherwise the working hours in General settings are used.</Hint>
						</label>
					</div>
					{#if customHours}
						<fieldset class="ml-4 grid grid-cols-1 gap-4 border-l-2 border-blurple/40 pl-4">
							<legend class="sr-only">Category working hours</legend>
							<WorkingHours id="category-timezones" bind:value={category.workingHours} />
						</fieldset>
					{/if}
					<div>
						<label class="font-medium">
							Member limit
							<input
								type="number"
								min="1"
								max="10"
								class="input form-input"
								bind:value={category.memberLimit}
							/>
							<Hint>How many tickets in this category can each member have open?</Hint>
						</label>
					</div>
					<div>
						<label class="font-medium">
							Total limit
							<input
								type="number"
								min="1"
								max="50"
								class="input form-input"
								bind:value={category.totalLimit}
							/>
							<Hint>The total number of tickets that can be open at once.</Hint>
						</label>
					</div>
					<div>
						<label class="font-medium">
							Cooldown
							<input type="text" class="input form-input" bind:value={category.cooldown} />
							<Hint>How long should members have to wait before creating another ticket?</Hint>
						</label>
					</div>
				</Section>
				<Section
					id="automations"
					title="Automations"
					icon="fa-solid fa-robot"
					description="Send a tag or close the ticket when nobody has replied for a while. Each rule runs once each time the ticket waits; automations are checked every 15 minutes."
				>
					<AutomationRules {tags} bind:value={category.automations} />
					{#if tags.length === 0}
						<Hint>Create a tag first to send one automatically.</Hint>
					{/if}
				</Section>
				<Section id="features" title="Features" icon="fa-solid fa-toggle-on">
					<div>
						<label for="suggestTags" class="font-medium">
							Suggest tags
							<input
								type="checkbox"
								id="suggestTags"
								name="suggestTags"
								class="form-checkbox"
								bind:checked={category.suggestTags}
							/>
							<Hint
								>Before a ticket opens, show members any tags that match their topic or answers, so
								they can find the answer without opening a ticket.</Hint
							>
						</label>
					</div>
					<div>
						<label for="anonymous" class="font-medium">
							Anonymous staff
							<input
								type="checkbox"
								id="anonymous"
								name="anonymous"
								class="form-checkbox"
								bind:checked={category.anonymous}
							/>
							<Hint
								>Every staff reply is posted by the bot as "Staff", so members can't see which staff
								member answered. If this is off, staff can still choose to reply anonymously with <code
									>/anonymous</code
								>.</Hint
							>
						</label>
					</div>
					<div>
						<label for="anonymousCreator" class="font-medium">
							Anonymous members
							<input
								type="checkbox"
								id="anonymousCreator"
								name="anonymousCreator"
								class="form-checkbox"
								bind:checked={category.anonymousCreator}
							/>
							<Hint
								>Staff and admins see whoever opens a ticket as "Anonymous member". Members chat
								through direct messages with the bot, so they need to have those turned on. Who they
								are is only kept in the bot's database, log files and the owner's export. This
								applies to new tickets.</Hint
							>
						</label>
					</div>
					<div>
						<label for="claiming" class="font-medium">
							Claiming
							<input
								type="checkbox"
								id="claiming"
								name="claiming"
								class="form-checkbox"
								bind:checked={category.claiming}
							/>
							<Hint>Allow staff to claim tickets?</Hint>
						</label>
					</div>
					{#if category.claiming}
						<fieldset class="ml-4 grid grid-cols-1 gap-4 border-l-2 border-blurple/40 pl-4">
							<legend class="sr-only">Claiming options</legend>
							<label for="claimHide" class="font-medium">
								Hide claimed tickets from other staff
								<input
									type="checkbox"
									id="claimHide"
									class="form-checkbox"
									bind:checked={category.claimHide}
								/>
							</label>
							<label for="claimTakeover" class="font-medium">
								Staff can take over claimed tickets
								<input
									type="checkbox"
									id="claimTakeover"
									class="form-checkbox"
									bind:checked={category.claimTakeover}
								/>
								<Hint>Otherwise, they're told someone has already claimed it.</Hint>
							</label>
							<label for="claimReleaseLocked" class="font-medium">
								Only the claimer can release
								<input
									type="checkbox"
									id="claimReleaseLocked"
									class="form-checkbox"
									bind:checked={category.claimReleaseLocked}
								/>
								<Hint>Members with Manage Server can always release.</Hint>
							</label>
							<label class="font-medium">
								Channel name while claimed
								<input
									type="text"
									class="input form-input"
									maxlength="100"
									placeholder="Keep the name. Use e.g. claimed-{'{'}num{'}'} or {'{'}claimer{'}'}-{'{'}num{'}'}"
									bind:value={category.claimedChannelName}
								/>
								<Hint>Discord only allows 2 renames every 10 minutes, so some may be skipped.</Hint>
							</label>
							<label class="font-medium">
								Move claimed tickets to
								<select class="input form-multiselect" bind:value={category.claimedCategory}>
									<option value="">Don't move them</option>
									{#each channels.filter((c) => c.id !== category.discordCategory) as channel (channel.id)}
										<option value={channel.id}>{channel.name}</option>
									{/each}
								</select>
							</label>
						</fieldset>
					{/if}
					<div>
						<label for="enableFeedback" class="font-medium">
							Feedback
							<input
								type="checkbox"
								id="enableFeedback"
								name="enableFeedback"
								class="form-checkbox"
								bind:checked={category.enableFeedback}
							/>
							<Hint>Gather feedback from members?</Hint>
						</label>
					</div>
					<div>
						<label for="staffThread" class="font-medium">
							Private staff thread
							<input
								type="checkbox"
								id="staffThread"
								class="form-checkbox"
								bind:checked={category.staffThread}
							/>
							<Hint>Create a private thread in each ticket where staff can talk.</Hint>
						</label>
					</div>
				</Section>
				<details
					class="rounded-xl bg-white p-4 shadow-sm dark:bg-slate-700"
					bind:open={showAdvanced}
				>
					<summary class="cursor-pointer select-none text-xl font-bold">More options</summary>
					<div class="mt-4 grid grid-cols-1 gap-8">
						<div>
							<p class="font-medium">
								Role limits
								<Help
									text="Let members with these roles have a different number of open tickets than the member limit. If a member has several, the highest limit wins."
								/>
							</p>
							<RoleLimits {roles} bind:value={category.roleLimits} />
						</div>
						<div>
							<p class="font-medium">
								Ping rules
								<Help
									text="Ping different roles depending on who opens the ticket. The first rule whose roles the creator has replaces the ping roles above."
								/>
							</p>
							<PingRoleRules
								{roles}
								disabled={viaDashboardRole}
								bind:value={category.pingRoleRules}
							/>
						</div>
						<div>
							<label class="font-medium">
								Fallback categories
								<Help
									text="Discord categories hold at most 50 channels. When the main one is full, new tickets go in these, in order."
								/>
								<select
									multiple
									class="input form-multiselect h-32 font-normal"
									bind:value={category.fallbackCategories}
								>
									{#each channels.filter((c) => c.id !== category.discordCategory) as channel (channel.id)}
										<option value={channel.id} class="p-1">{channel.name}</option>
									{/each}
								</select>
							</label>
						</div>
						<div>
							<label class="font-medium">
								Blocked roles
								<Help
									text="Members with any of these roles can't open tickets in this category (on top of the server blocklist)."
								/>
								<RoleSelect {roles} label="Blocked roles" bind:value={category.blockedRoles} />
							</label>
						</div>
						<div>
							<p class="font-medium">
								Creator roles
								<Help
									text="Give or take roles from the member who opened the ticket. You can only pick roles you could manage yourself, and the bot won't give roles with moderation or admin permissions."
								/>
							</p>
							<CreatorRoles {roles} bind:value={category.creatorRoles} />
						</div>
						<fieldset class="grid grid-cols-1 gap-4">
							<legend class="mb-2 font-medium">
								Server setting overrides
								<Help
									text="Change these for this category only. Leave them on the server setting to follow General settings."
								/>
							</legend>
							<label class="text-base font-medium">
								Archive messages
								<OverrideSelect
									label="Archive messages"
									serverValue={serverSettings.archive}
									bind:value={category.archive}
								/>
							</label>
							<label class="text-base font-medium">
								Claim button
								<OverrideSelect
									label="Claim button"
									serverValue={serverSettings.claimButton}
									bind:value={category.claimButton}
								/>
							</label>
							<label class="text-base font-medium">
								Close button
								<OverrideSelect
									label="Close button"
									serverValue={serverSettings.closeButton}
									bind:value={category.closeButton}
								/>
							</label>
							<label class="text-base font-medium">
								Stale after
								<input
									type="text"
									class="input form-input"
									placeholder="Server setting. Use e.g. 2d, or off"
									bind:value={category.staleAfter}
								/>
							</label>
							<label class="text-base font-medium">
								Auto close after
								<input
									type="text"
									class="input form-input"
									placeholder="Server setting. Use e.g. 12h, or off"
									bind:value={category.autoClose}
								/>
							</label>
						</fieldset>
					</div>
				</details>
			</div>
			<div>
				<div class="rounded-xl bg-white p-4 shadow-sm dark:bg-slate-700">
					<div class="flex flex-col gap-4">
						<div class="text-center">
							<h3 class="text-xl font-bold">Questions</h3>
							<p class="text-gray-500 dark:text-slate-400">{qS.questions.length}/5</p>
						</div>
						{#if qS.questions.length > 0}
							<div>
								<label class="font-medium">
									Custom topic
									<i
										class="fa-solid fa-circle-question cursor-help text-gray-500 dark:text-slate-400"
										title="Which question's value should be used as the ticket topic?"
									></i>
									<select
										class="input form-multiselect font-normal"
										bind:value={category.customTopic}
									>
										<option value={null} class="p-1">
											<!-- <i class="fa-solid fa-at text-gray-500 dark:text-slate-400" /> -->
											None
										</option>
										<hr />
										{#each qS.questions as q}
											<option value={q.id} class="p-1">
												<!-- <i class="fa-solid fa-at text-gray-500 dark:text-slate-400" /> -->
												{q.label}
											</option>
										{/each}
									</select>
								</label>
							</div>
						{/if}
						<div>
							<CategoryQuestions />
						</div>
						{#if qS.questions.length < 5}
							<div class="text-center">
								<button
									type="button"
									class="rounded-lg p-2 px-5 font-medium text-green-500 transition duration-300 hover:text-green-300 disabled:cursor-not-allowed dark:text-green-500 dark:hover:text-green-500/50"
									onclick={() => {
										qS.questions.push({
											id: uuidv4(),
											label: `Question ${qS.questions.length + 1}`,
											maxLength: 1000,
											minLength: 0,
											options: [],
											order: qS.questions.length,
											placeholder: '',
											required: true,
											style: 2,
											type: null,
											value: '',
											_real: false
										});
									}}
								>
									<i class="fa-solid fa-circle-plus"></i>
									Add
								</button>
							</div>
						{/if}
					</div>
				</div>
				<div class="flex justify-end gap-4">
					{#if category.id}
						<button
							type="button"
							disabled={loadingDelete}
							class="mt-4 rounded-lg bg-red-300 p-2 px-5 font-medium transition duration-300 hover:bg-red-500 hover:text-white disabled:cursor-not-allowed dark:bg-red-500/50 dark:hover:bg-red-500 dark:hover:text-white"
							onclick={del}
						>
							{#if loadingDelete}
								<i class="fa-solid fa-spinner animate-spin"></i>
							{:else}
								<i class="fa-solid fa-trash"></i>
							{/if}
							Delete
						</button>
					{/if}
					<button
						type="submit"
						disabled={loadingSubmit}
						class="mt-4 rounded-lg bg-green-300 p-2 px-5 font-medium transition duration-300 hover:bg-green-500 hover:text-white disabled:cursor-not-allowed dark:bg-green-500/50 dark:hover:bg-green-500 dark:hover:text-white"
					>
						{#if loadingSubmit}
							<i class="fa-solid fa-spinner animate-spin"></i>
						{/if}
						Save category
					</button>
				</div>
			</div>
		</div>
	</form>
</div>
