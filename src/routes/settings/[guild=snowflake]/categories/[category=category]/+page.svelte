<script>
	import { canOpen } from '$lib/util/pages';
	import { run } from 'svelte/legacy';

	import ms from 'ms';
	import emoji from 'emoji-name-map';
	import { v4 as uuidv4 } from 'uuid';
	import CategoryQuestions from '$components/CategoryQuestions/Questions.svelte';
	import { questionsState as qS } from '$components/state.svelte';
	import Hint from '$components/settings/Hint.svelte';
	import Section from '$components/settings/Section.svelte';
	import SectionNav from '$components/settings/SectionNav.svelte';
	import PageHeader from '$components/settings/PageHeader.svelte';
	import SaveBar from '$components/settings/SaveBar.svelte';
	import Field from '$components/settings/Field.svelte';
	import Check from '$components/settings/Check.svelte';
	import UnsavedChanges from '$components/settings/UnsavedChanges.svelte';
	import { CATEGORY_SECTIONS } from '$lib/docs/settings';
	import { trackChanges } from '$lib/util/changes.svelte.js';
	import { openAround, revealHash } from '$lib/util/reveal';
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
	import { getContext, onMount, tick } from 'svelte';
	import ErrorBox from '$components/ErrorBox.svelte';
	/**
	 * @typedef {Object} Props
	 * @property {import('./$types').PageData} data
	 */

	/** @type {Props} */
	let { data } = $props();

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
	let error = $state(null);
	let loadingSubmit = $state(false);
	let loadingDelete = $state(false);

	const isNew = !category.id;
	const base = `/settings/${data.guild.id}`;
	const username = getContext('user').username;
	const section = Object.fromEntries(CATEGORY_SECTIONS.map((s) => [s.id, s]));

	const changes = trackChanges(() => ({
		category,
		closedChannel,
		customHours,
		questions: qS.questions
	}));
	onMount(async () => {
		await tick(); // the inputs can tidy values up when they're first shown
		changes.markSaved();
		revealHash('category');
	});

	const submit = async (event) => {
		event?.preventDefault();
		try {
			// error = null;
			loadingSubmit = true;
			const json = { ...category };

			if (category.discordCategory === 'new') json.discordCategory = null;
			json.cooldown = inputToDuration(category.cooldown, { field: 'Cooldown' });
			json.autoClose = inputToDuration(category.autoClose, {
				allowOff: true,
				field: 'Close after'
			});
			json.staleAfter = inputToDuration(category.staleAfter, {
				allowOff: true,
				field: 'Remind after'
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
				throw new Error('Choose the channel that ticket threads are made in (Ticket channels).');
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
				changes.markSaved();
				window.location = `${base}/categories?saved=${encodeURIComponent(json.name)}${isNew ? '&new=1' : ''}`;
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
				`Delete "${category.name}"?\n\nThis also deletes every ticket in it, with their messages and feedback. It can't be undone. Who anonymous people were is still stored privately.`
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
			changes.markSaved();
			window.location = `${base}/categories`;
		} catch (err) {
			loadingDelete = false;
			error = err;
			window.scroll({
				top: 0,
				behavior: 'smooth'
			});
		}
	};

	const channelNamePreview = $derived(
		category.channelName
			.replace(/{+\s?num(?:ber)?(?::(\d{1,2}))?\s?}+/gi, (_, zeros) =>
				'1'.padStart(Math.min(Number(zeros) || 0, 10), '0')
			)
			.replace(/{+\s?(?:nick|display)(?:name)?\s?}+/gi, username)
			.replace(/{+\s?(?:user)?name\s?}+/gi, username)
	);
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

<svelte:head>
	<title>{category.name || 'New category'} - {data.guild?.name ?? 'Discord Tickets'}</title>
</svelte:head>

<UnsavedChanges modified={changes.modified} />

{#snippet managerOnly()}
	{#if viaDashboardRole}
		<Hint>Only members with Manage Server can change this.</Hint>
	{/if}
{/snippet}

<div class="mx-auto max-w-5xl">
	<PageHeader
		title={`${emoji.get(category.emoji) ?? ''} ${category.name || 'New category'}`.trim()}
		back={{ href: `${base}/categories`, label: 'Categories' }}
		help="{base}/help"
	>
		{#if isNew}
			Fill in the first three sections and save. Everything else already has a sensible default, and
			you can change it later.
		{:else}
			The settings most servers need are open. Click a section to see the rest.
		{/if}
	</PageHeader>
	{#if error}
		<ErrorBox {error} />
	{/if}
	<div class="grid grid-cols-1 gap-8 lg:grid-cols-[13rem,minmax(0,1fr)]">
		<SectionNav sections={CATEGORY_SECTIONS} />
		<form
			onsubmit={submit}
			oninvalidcapture={(event) => openAround(event.target)}
			class="flex flex-col gap-6"
		>
			<Section {...section.basics}>
				<Field name="category.name" required>
					<input
						type="text"
						class="input form-input"
						required
						maxlength="30"
						bind:value={category.name}
					/>
				</Field>
				<Field name="category.description" required>
					<input
						type="text"
						class="input form-input"
						required
						maxlength="100"
						bind:value={category.description}
					/>
				</Field>
				<Field name="category.emoji" required>
					<span class="text-2xl">{emoji.get(category.emoji) ?? ''}</span>
					<input type="text" class="input form-input" required bind:value={category.emoji} />
				</Field>
				<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
					<Field name="category.buttonLabel">
						<input
							type="text"
							class="input form-input"
							maxlength="80"
							placeholder={category.name || 'The category name'}
							bind:value={category.buttonLabel}
						/>
					</Field>
					<Field name="category.buttonStyle">
						<select class="input form-multiselect" bind:value={category.buttonStyle}>
							<option value="">Default</option>
							{#each BUTTON_STYLES as [style, label] (style)}
								<option value={style}>{label}</option>
							{/each}
						</select>
					</Field>
				</div>
			</Section>

			<Section {...section.access}>
				<Field name="category.staffRoles" required={!viaDashboardRole} group>
					<RoleSelect
						{roles}
						label="Staff roles"
						size="h-44"
						required={!viaDashboardRole}
						disabled={viaDashboardRole}
						bind:value={category.staffRoles}
					/>
					{@render managerOnly()}
				</Field>
				<Field name="category.pingRoles" group>
					<RoleSelect
						{roles}
						label="Ping roles"
						disabled={viaDashboardRole}
						bind:value={category.pingRoles}
					/>
					{@render managerOnly()}
				</Field>
				<Field name="category.pingRoleRules" group>
					<div class="mt-2">
						<PingRoleRules
							{roles}
							disabled={viaDashboardRole}
							bind:value={category.pingRoleRules}
						/>
					</div>
				</Field>
			</Section>

			<Section {...section.opening}>
				<Field name="category.openingStyle">
					<select class="input form-multiselect" bind:value={category.openingStyle}>
						<option value="EMBED">Embed</option>
						<option value="TEXT">Plain text</option>
						<option value="OFF">Off</option>
					</select>
				</Field>
				<Field name="category.openingMessage" required={category.openingStyle !== 'OFF'}>
					<textarea
						class="input form-input"
						required={category.openingStyle !== 'OFF'}
						disabled={category.openingStyle === 'OFF'}
						rows="4"
						maxlength="1000"
						bind:value={category.openingMessage}
					></textarea>
				</Field>
				<div>
					<p class="mb-1 text-sm font-semibold">Preview</p>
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
				<Field name="category.image">
					<input
						type="url"
						class="input form-input"
						placeholder="https://"
						bind:value={category.image}
					/>
				</Field>
				<Field name="category.openDm">
					<textarea
						class="input form-input"
						rows="2"
						maxlength="2000"
						placeholder="For example: We got your ticket and will reply soon."
						bind:value={category.openDm}
					></textarea>
				</Field>
			</Section>

			<Section {...section.questions}>
				{#if qS.questions.length === 0}
					<Check name="category.requireTopic" bind:checked={category.requireTopic} />
				{:else}
					<CategoryQuestions />
					<Field name="category.customTopic">
						<select class="input form-multiselect font-normal" bind:value={category.customTopic}>
							<option value={null} class="p-1">None</option>
							<hr />
							{#each qS.questions as q (q.id)}
								<option value={q.id} class="p-1">{q.label}</option>
							{/each}
						</select>
					</Field>
				{/if}
				{#if qS.questions.length < 5}
					<button
						type="button"
						class="self-start rounded-lg px-3 py-1 text-base font-medium text-green-600 transition duration-300 hover:bg-green-500/10 dark:text-green-400"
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
								type: 'TEXT',
								value: '',
								_real: false
							});
						}}
					>
						<i class="fa-solid fa-circle-plus"></i>
						Add question
					</button>
				{:else}
					<Hint>That's all 5. Discord doesn't allow more.</Hint>
				{/if}
			</Section>

			<Section {...section.openers}>
				<Field name="category.requiredRoles" group>
					<RoleSelect {roles} label="Required roles" bind:value={category.requiredRoles} />
					{#if category.requiredRoles.length > 1}
						<p class="mt-1 text-sm text-orange-600 dark:text-orange-400" role="status">
							<i class="fa-solid fa-triangle-exclamation mr-1"></i>Members need all {category
								.requiredRoles.length} of these roles, not just one.
						</p>
					{/if}
				</Field>
				<Field name="category.blockedRoles" group>
					<RoleSelect {roles} label="Blocked roles" bind:value={category.blockedRoles} />
				</Field>
			</Section>

			<Section {...section.channels}>
				<Field name="category.discordCategory" required>
					<select class="input form-multiselect" required bind:value={category.discordCategory}>
						{#if !category.discordCategory || category.discordCategory === 'new'}
							<option value="new">Create a new category</option>
							<hr />
						{/if}
						{#each channels as channel (channel.id)}
							<option value={channel.id} class="p-1">{channel.name}</option>
						{/each}
					</select>
				</Field>
				<Field name="category.fallbackCategories" group>
					<RoleSelect
						roles={channels}
						label="Overflow categories"
						exclude={[category.discordCategory]}
						bind:value={category.fallbackCategories}
					/>
				</Field>
				<div>
					<Field name="category.channelName" required={!isNew}>
						<input
							type="text"
							class="input form-input"
							placeholder="ticket-{'{'}num{'}'}"
							maxlength="100"
							required={!isNew}
							bind:value={category.channelName}
						/>
					</Field>
					{#if category.channelName}
						<p class="mb-1 mt-2 text-sm font-semibold">Preview</p>
						<div class="block w-full break-words rounded-md bg-blurple/20 p-3 font-mono text-sm">
							<i class="fa-solid fa-hashtag text-gray-500 dark:text-slate-400"></i>
							<span>{channelNamePreview}</span>
						</div>
					{/if}
				</div>
				<Field name="category.channelType">
					<select
						class="input form-multiselect"
						disabled={viaDashboardRole}
						bind:value={category.channelType}
					>
						<option value="CHANNEL">Channels</option>
						<option value="THREAD">Private threads in a channel</option>
					</select>
					{@render managerOnly()}
				</Field>
				{#if category.channelType === 'THREAD'}
					<Field name="category.threadParent" required>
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
					</Field>
				{/if}
				<Field name="category.ratelimit">
					<select class="input form-multiselect font-normal" bind:value={category.ratelimit}>
						<option value={null} class="p-1">Off</option>
						{#each slowmodes as slowmode (slowmode)}
							<option value={ms(slowmode) / 1000} class="p-1"
								>{ms(ms(slowmode), { long: true })}</option
							>
						{/each}
					</select>
				</Field>
			</Section>

			<Section {...section.claiming}>
				<Check name="category.claiming" bind:checked={category.claiming} />
				{#if category.claiming}
					{#if !(category.claimButton ?? serverSettings.claimButton)}
						<p class="text-sm text-orange-600 dark:text-orange-400" role="status">
							<i class="fa-solid fa-triangle-exclamation mr-1"></i>The Claim button is off, so staff
							can only use the /claim command. Turn the button on below.
						</p>
					{/if}
					<Field name="category.claimButton">
						<OverrideSelect
							label="Claim button"
							serverValue={serverSettings.claimButton}
							bind:value={category.claimButton}
						/>
					</Field>
					<Check name="category.claimHide" bind:checked={category.claimHide} />
					<Check name="category.claimTakeover" bind:checked={category.claimTakeover} />
					<Check name="category.claimReleaseLocked" bind:checked={category.claimReleaseLocked} />
					<Field name="category.claimedChannelName">
						<input
							type="text"
							class="input form-input"
							maxlength="100"
							placeholder="Keep the name"
							bind:value={category.claimedChannelName}
						/>
					</Field>
					<Field name="category.claimedCategory">
						<select class="input form-multiselect" bind:value={category.claimedCategory}>
							<option value="">Don't move them</option>
							{#each channels.filter((c) => c.id !== category.discordCategory) as channel (channel.id)}
								<option value={channel.id}>{channel.name}</option>
							{/each}
						</select>
					</Field>
				{/if}
			</Section>

			<Section {...section.closing}>
				<Field name="category.keepClosedFor">
					<select class="input form-multiselect" bind:value={closedChannel.mode}>
						<option value="delete">Delete the channel</option>
						<option value="keep">Keep the channel until staff delete it</option>
						<option value="timed">Keep the channel, then delete it after a while</option>
					</select>
				</Field>
				{#if closedChannel.mode === 'timed'}
					<label class="font-medium">
						Delete closed channels after
						<input
							type="text"
							class="input form-input"
							placeholder="For example 1d"
							required
							bind:value={closedChannel.after}
						/>
					</label>
				{/if}
				{#if closedChannel.mode !== 'delete'}
					<div>
						<p class="mb-1 text-sm font-semibold">What staff see when a ticket closes</p>
						<DiscordPreview message={closedPreview} label="Closed ticket preview" />
					</div>
					<Field name="category.closedChannelName">
						<input
							type="text"
							class="input form-input"
							maxlength="100"
							placeholder="Keep the name"
							bind:value={category.closedChannelName}
						/>
					</Field>
					<Field name="category.closedLimit">
						<input
							type="number"
							min="0"
							max="100"
							class="input form-input"
							bind:value={category.closedLimit}
						/>
					</Field>
				{/if}
				<Field name="category.closedMessage">
					<textarea
						class="input form-input"
						rows="3"
						maxlength="2000"
						placeholder="For example: Thanks for contacting us, {'{'}username{'}'}!"
						bind:value={category.closedMessage}
					></textarea>
				</Field>
				{#if closedChannel.mode !== 'delete'}
					<Field name="category.reopenedMessage">
						<textarea
							class="input form-input"
							rows="2"
							maxlength="2000"
							bind:value={category.reopenedMessage}
						></textarea>
					</Field>
				{/if}
				<Check name="category.enableFeedback" bind:checked={category.enableFeedback} />
				<Field name="category.onCreatorLeave">
					<select class="input form-multiselect" bind:value={category.onCreatorLeave}>
						<option value="CLOSE">Close their tickets</option>
						<option value="DELETE">Close their tickets and delete the channels</option>
						<option value="KEEP">Keep their tickets open</option>
					</select>
				</Field>
				<Field name="category.closeButton">
					<OverrideSelect
						label="Close button"
						serverValue={serverSettings.closeButton}
						bind:value={category.closeButton}
					/>
				</Field>
				<Field name="category.archive">
					<OverrideSelect
						label="Save messages"
						serverValue={serverSettings.archive}
						bind:value={category.archive}
					/>
				</Field>
			</Section>

			<Section {...section.limits}>
				<Field name="category.memberLimit">
					<input
						type="number"
						min="1"
						max="10"
						class="input form-input"
						bind:value={category.memberLimit}
					/>
				</Field>
				<Field name="category.roleLimits" group>
					<div class="mt-2"><RoleLimits {roles} bind:value={category.roleLimits} /></div>
				</Field>
				<Field name="category.totalLimit">
					<input
						type="number"
						min="1"
						max="50"
						class="input form-input"
						bind:value={category.totalLimit}
					/>
				</Field>
				<Field name="category.cooldown">
					<input
						type="text"
						class="input form-input"
						placeholder="No wait. For example 1h"
						bind:value={category.cooldown}
					/>
				</Field>
				<Field name="category.outOfHours">
					<select class="input form-multiselect" bind:value={category.outOfHours}>
						<option value="WARN">Open the ticket and say when staff are back</option>
						<option value="BLOCK">Don't let members open tickets</option>
					</select>
				</Field>
				<Check name="category.workingHours" bind:checked={customHours} />
				{#if customHours}
					<fieldset class="ml-4 grid grid-cols-1 gap-4 border-l-2 border-blurple/40 pl-4">
						<legend class="sr-only">Category working hours</legend>
						<WorkingHours id="category-timezones" bind:value={category.workingHours} />
					</fieldset>
				{/if}
			</Section>

			<Section {...section.automations}>
				<Field name="category.staleAfter">
					<input
						type="text"
						class="input form-input"
						placeholder="Same as the server ({durationToInput(serverSettings.staleAfter) || 'off'})"
						bind:value={category.staleAfter}
					/>
				</Field>
				<Field name="category.autoClose">
					<input
						type="text"
						class="input form-input"
						placeholder="Same as the server ({durationToInput(serverSettings.autoClose) || 'off'})"
						bind:value={category.autoClose}
					/>
				</Field>
				<Field name="category.automations" group>
					<div class="mt-2">
						<AutomationRules {tags} bind:value={category.automations} />
						{#if tags.length === 0 && canOpen(data.guild, 'tags')}
							<Hint
								>To send a tag automatically, <a
									href="{base}/tags"
									class="text-blurple hover:underline">create a tag</a
								> first.</Hint
							>
						{/if}
					</div>
				</Field>
			</Section>

			<Section {...section.extras}>
				<Check name="category.anonymous" bind:checked={category.anonymous} />
				<Check name="category.anonymousCreator" bind:checked={category.anonymousCreator} />
				<Check name="category.suggestTags" bind:checked={category.suggestTags} />
				<Check name="category.staffThread" bind:checked={category.staffThread} />
				<Field name="category.creatorRoles" group>
					<div class="mt-2"><CreatorRoles {roles} bind:value={category.creatorRoles} /></div>
				</Field>
			</Section>

			{#if !isNew}
				<section
					class="flex flex-wrap items-center justify-between gap-4 rounded-xl border-2 border-red-400/60 p-5"
					aria-labelledby="danger-title"
				>
					<div>
						<h2 id="danger-title" class="text-lg font-bold">Delete this category</h2>
						<p class="text-sm text-gray-500 dark:text-slate-400">
							Also deletes every ticket in it, with their messages. This can't be undone. Who
							anonymous people were is still stored privately.
						</p>
					</div>
					<button
						type="button"
						disabled={loadingDelete}
						class="rounded-lg bg-red-500 px-5 py-2 font-medium text-white transition duration-300 hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-60"
						onclick={del}
					>
						<i class="fa-solid {loadingDelete ? 'fa-spinner animate-spin' : 'fa-trash'}"></i>
						Delete
					</button>
				</section>
			{/if}

			<SaveBar
				modified={changes.modified}
				loading={loadingSubmit}
				label={isNew ? 'Create category' : 'Save category'}
			/>
		</form>
	</div>
</div>
