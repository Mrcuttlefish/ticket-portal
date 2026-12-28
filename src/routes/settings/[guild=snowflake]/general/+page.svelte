<script>
	import { page } from '$app/stores';
	import WorkingHours from '$components/settings/WorkingHours.svelte';
	import ButtonCustomiser from '$components/settings/ButtonCustomiser.svelte';
	import RoleSelect from '$components/settings/RoleSelect.svelte';
	import HolidayPicker from '$components/settings/HolidayPicker.svelte';
	import Section from '$components/settings/Section.svelte';
	import SectionNav from '$components/settings/SectionNav.svelte';
	import PageHeader from '$components/settings/PageHeader.svelte';
	import Field from '$components/settings/Field.svelte';
	import Check from '$components/settings/Check.svelte';
	import Hint from '$components/settings/Hint.svelte';
	import UnsavedChanges from '$components/settings/UnsavedChanges.svelte';
	import { GENERAL_SECTIONS } from '$lib/docs/settings';
	import { trackChanges } from '$lib/util/changes.svelte.js';
	import { openAround, revealHash } from '$lib/util/reveal';
	import SaveBar from '$components/settings/SaveBar.svelte';
	import {
		DESTINATIONS,
		LOG_EVENTS,
		NORMAL_NOTICES,
		WEBHOOK_SECRET_MASK,
		buttonRolesToForm,
		buttonsFromForm,
		buttonsToForm,
		durationToInput,
		inputToDuration,
		normaliseHolidays,
		parseWebhookUrl,
		webhookSecretPayload,
		workingHoursFromForm,
		workingHoursToForm
	} from '$lib/util/settings';
	import { dashboardRolesFromForm, dashboardRolesToForm } from '$lib/util/permissions';
	import DashboardAccess from '$components/settings/DashboardAccess.svelte';
	import { canOpen } from '$lib/util/pages';
	import { onMount, tick } from 'svelte';
	import ErrorBox from '$components/ErrorBox.svelte';
	/**
	 * @typedef {Object} Props
	 * @property {import('./$types').PageData} data
	 */

	/** @type {Props} */
	let { data } = $props();

	let { settings, channels, locales, roles } = $state(data);

	channels = channels.filter((c) => c.type === 0); // text
	roles = roles.filter((r) => r.name !== '@everyone').sort((a, b) => b.rawPosition - a.rawPosition);
	roles.forEach((r) => {
		r._hexColor = r.color > 0 ? `#${r.color.toString(16).padStart(6, '0')}` : null;
		r._style = r._hexColor ? `color: ${r._hexColor}` : '';
	});
	settings.autoClose = durationToInput(settings.autoClose);
	settings.logChannel = settings.logChannel ?? '';
	settings.transcriptChannel = settings.transcriptChannel ?? '';
	settings.transcriptDm ??= false;
	settings.logExclude = [...(settings.logExclude ?? [])];
	settings.staleAfter = durationToInput(settings.staleAfter);
	settings.workingHours = workingHoursToForm(settings.workingHours);
	settings.holidays = normaliseHolidays(settings.holidays);
	settings.closeRequests ??= true;
	settings.ghostPing ??= false;
	settings.ticketNumberOffset ??= 0;
	settings.webhookUrl ??= '';
	// Ticket Tool parity, P2 (bot PR #31)
	let buttonAccess = $state(buttonRolesToForm(settings.buttons));
	settings.buttons = buttonsToForm(settings.buttons);
	// members with these roles can use the parts of the dashboard they're given, without Manage Server
	settings.dashboardRoles = dashboardRolesToForm(settings.dashboardRoles);
	const viaDashboardRole = data.guild?.viaDashboardRole === true;
	settings.moveRelease ??= false;
	settings.moveResend ??= false;
	settings.userLimit ??= 0;
	settings.anonymousPollNotice ??= '';
	settings.anonymousTicketNotice ??= '';

	// the bot never sends the secret back, only a mask when one is set
	let hadWebhookSecret = $state(settings.webhookSecret === WEBHOOK_SECRET_MASK);
	let webhookSecret = $state('');
	let removeWebhookSecret = $state(false);

	// autoTag is either a list of channels or a word, so there are 2 inputs for it
	let autoTag = $state(Array.isArray(settings.autoTag) ? 'custom' : settings.autoTag);
	let autoTagChannels = $state(Array.isArray(settings.autoTag) ? [...settings.autoTag] : []);
	let error = $state(null);
	let loading = $state(false);
	let saved = $state(false);
	// the layout setting as last saved (not the unsaved checkbox), so admins can see it took effect
	let savedComponentsV2 = $state(settings.componentsV2 === true);

	const changes = trackChanges(() => ({
		autoTag,
		autoTagChannels,
		buttonAccess,
		removeWebhookSecret,
		settings,
		webhookSecret
	}));
	onMount(async () => {
		await tick(); // the inputs can tidy values up when they're first shown
		changes.markSaved();
		revealHash('general');
	});

	const localeName = (locale) => {
		try {
			const name = new Intl.DisplayNames([locale], { type: 'language' }).of(locale);
			return `${name} (${locale})`;
		} catch {
			return locale;
		}
	};

	// a preview of a hex code or colour name; empty if the browser doesn't know the name
	const swatch = (colour) => {
		const text = String(colour ?? '').trim();
		if (/^blurple$/i.test(text)) return '#5865f2';
		return CSS.supports('color', text) ? text : 'transparent';
	};

	const base = `/settings/${data.guild?.id ?? $page.params.guild}`;
	const section = Object.fromEntries(GENERAL_SECTIONS.map((s) => [s.id, s]));

	const submit = async (event) => {
		event?.preventDefault();
		const submitted = changes.snapshot();
		try {
			saved = false;
			// error = null;
			loading = true;
			const json = { ...settings };
			json.autoClose = inputToDuration(settings.autoClose, { field: 'Close after' });
			json.staleAfter = inputToDuration(settings.staleAfter, { field: 'Remind after' });
			json.holidays = normaliseHolidays(settings.holidays);
			json.ticketNumberOffset = Number(settings.ticketNumberOffset) || 0;
			if (viaDashboardRole) {
				// only Manage Server can change where tickets go and who has access, so these aren't sent (the bot would refuse a change)
				for (const field of [...DESTINATIONS, 'dashboardRoles']) delete json[field];
			} else {
				json.dashboardRoles = dashboardRolesFromForm(settings.dashboardRoles, roles);
				json.webhookUrl = parseWebhookUrl(settings.webhookUrl);
				json.webhookSecret = webhookSecretPayload({
					input: webhookSecret,
					hadSecret: hadWebhookSecret,
					remove: removeWebhookSecret
				});
				if (settings.logChannel === '') json.logChannel = null;
				if (settings.transcriptChannel === '') json.transcriptChannel = null;
			}
			json.autoTag = autoTag === 'custom' ? autoTagChannels : autoTag;
			json.workingHours = workingHoursFromForm(settings.workingHours);
			json.buttons = buttonsFromForm(settings.buttons, buttonAccess);
			json.userLimit = Math.max(0, Math.min(100, Number(settings.userLimit) || 0));

			const response = await fetch(`/api/admin/guilds/${$page.params.guild}/settings`, {
				method: 'PATCH',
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
				changes.markSaved(submitted);
				saved = true;
				savedComponentsV2 = body.componentsV2 === true;
				error = null;
				loading = false;
				hadWebhookSecret = !removeWebhookSecret && (hadWebhookSecret || !!webhookSecret);
				if (webhookSecret || removeWebhookSecret) {
					webhookSecret = '';
					removeWebhookSecret = false;
					changes.markSaved();
				}
			}
		} catch (err) {
			loading = false;
			error = err;
			window.scroll({
				top: 0,
				behavior: 'smooth'
			});
		}
	};
</script>

<svelte:head>
	<title>General settings - {data.guild?.name ?? 'Discord Tickets'}</title>
</svelte:head>

<UnsavedChanges modified={changes.modified} />

{#snippet channelSelect(field)}
	<select
		class="input form-multiselect"
		disabled={viaDashboardRole}
		aria-label={field === 'logChannel' ? 'Log channel' : 'Transcript channel'}
		bind:value={settings[field]}
	>
		<option value="">None</option>
		{#each channels as channel (channel.id)}
			<option value={channel.id}>#{channel.name}</option>
		{/each}
	</select>
{/snippet}

<div class="mx-auto max-w-5xl">
	<PageHeader title="General settings" help="{base}/help">
		These apply to the whole server. Each category can change some of them for itself.
	</PageHeader>
	{#if error}
		<ErrorBox {error} />
	{/if}
	<div class="grid grid-cols-1 gap-8 lg:grid-cols-[13rem,minmax(0,1fr)]">
		<SectionNav sections={GENERAL_SECTIONS} />
		<form
			onsubmit={submit}
			oninvalidcapture={(event) => openAround(event.target)}
			class="flex flex-col gap-6"
		>
			<Section {...section.tickets}>
				<Check name="general.closeRequests" bind:checked={settings.closeRequests} />
				<Check name="general.closeButton" bind:checked={settings.closeButton} />
				<Check name="general.claimButton" bind:checked={settings.claimButton} />
				<Check name="general.archive" bind:checked={settings.archive} />
				<Field name="general.userLimit">
					<input
						type="number"
						min="0"
						max="100"
						step="1"
						class="input form-input"
						bind:value={settings.userLimit}
					/>
				</Field>
				<Field name="general.blocklist" group>
					<RoleSelect {roles} label="Blocked roles" bind:value={settings.blocklist} />
				</Field>
				<Check name="general.moveRelease" bind:checked={settings.moveRelease} />
				<Check name="general.moveResend" bind:checked={settings.moveResend} />
				<Field name="general.ticketNumberOffset">
					<input
						type="number"
						min="0"
						max="1000000000"
						step="1"
						class="input form-input"
						bind:value={settings.ticketNumberOffset}
					/>
				</Field>
			</Section>

			<Section {...section.automation}>
				<Field name="general.staleAfter">
					<input
						type="text"
						class="input form-input"
						placeholder="Off. For example 2d"
						bind:value={settings.staleAfter}
					/>
				</Field>
				<Field name="general.autoClose">
					<input
						type="text"
						class="input form-input"
						placeholder="Off. For example 12h"
						bind:value={settings.autoClose}
					/>
				</Field>
				<Check name="general.ghostPing" bind:checked={settings.ghostPing} />
			</Section>

			<Section {...section['working-hours']}>
				<Field name="general.workingHours" group>
					<div class="mt-2 flex flex-col gap-4">
						<WorkingHours bind:value={settings.workingHours} />
					</div>
				</Field>
				<Field name="general.holidays" group>
					<HolidayPicker bind:value={settings.holidays} />
				</Field>
			</Section>

			<Section {...section.channels}>
				{#if viaDashboardRole}
					<p class="text-sm text-gray-500 dark:text-slate-400" data-testid="destinations-locked">
						<i class="fa-solid fa-lock mr-1"></i>Only members with Manage Server can change the log
						and transcript settings, because they decide where every ticket goes.
					</p>
				{/if}
				<Field name="general.logChannel">{@render channelSelect('logChannel')}</Field>
				{#if settings.logChannel}
					<Field name="general.logExclude" group>
						<div class="mt-1 grid grid-cols-1 gap-1 sm:grid-cols-2">
							{#each LOG_EVENTS as [event, label] (event)}
								<label class="flex items-center gap-2 font-normal">
									<input
										type="checkbox"
										class="form-checkbox"
										disabled={viaDashboardRole}
										checked={!settings.logExclude.includes(event)}
										onchange={(e) => {
											settings.logExclude = e.currentTarget.checked
												? settings.logExclude.filter((x) => x !== event)
												: [...settings.logExclude, event];
										}}
									/>
									{label}
								</label>
							{/each}
						</div>
					</Field>
				{/if}
				<Field name="general.transcriptChannel">{@render channelSelect('transcriptChannel')}</Field>
				<Check
					name="general.transcriptDm"
					disabled={viaDashboardRole}
					bind:checked={settings.transcriptDm}
				/>
				{#if !settings.archive && (settings.transcriptChannel || settings.transcriptDm)}
					<p class="text-sm text-orange-600 dark:text-orange-400" role="status">
						<i class="fa-solid fa-triangle-exclamation mr-1"></i>"Save messages" is off, so there
						are no transcripts to send.
					</p>
				{/if}
			</Section>

			<Section {...section['auto-replies']}>
				<Field name="general.autoTag">
					<select class="input form-multiselect block font-normal" bind:value={autoTag}>
						<option value="custom">Only in the channels I choose</option>
						<option value="ticket">In all tickets</option>
						<option value="!ticket">Everywhere except tickets</option>
						<option value="all">Everywhere</option>
					</select>
				</Field>
				{#if autoTag === 'custom'}
					<div>
						<p class="font-medium">Channels</p>
						<RoleSelect
							roles={channels}
							prefix="#"
							label="Auto tag channels"
							bind:value={autoTagChannels}
						/>
						{#if autoTagChannels.length === 0}
							<Hint>With no channels chosen, tags never reply automatically.</Hint>
						{/if}
					</div>
				{/if}
			</Section>

			<Section {...section.anonymous}>
				<Field name="general.anonymousPollNotice">
					<textarea
						class="input form-input"
						rows="3"
						maxlength="500"
						placeholder={NORMAL_NOTICES.poll}
						bind:value={settings.anonymousPollNotice}
					></textarea>
				</Field>
				<Field name="general.anonymousTicketNotice">
					<textarea
						class="input form-input"
						rows="3"
						maxlength="1000"
						placeholder={NORMAL_NOTICES.ticket}
						bind:value={settings.anonymousTicketNotice}
					></textarea>
				</Field>
			</Section>

			<Section {...section.appearance}>
				<Field name="general.locale">
					<select class="input form-multiselect" bind:value={settings.locale}>
						{#each locales as locale (locale)}
							<option value={locale}>{localeName(locale)}</option>
						{/each}
					</select>
				</Field>
				<div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
					{#each ['primaryColour', 'successColour', 'errorColour'] as colour (colour)}
						<Field name="general.{colour}">
							<div class="flex items-center gap-2">
								<span
									class="h-8 w-8 shrink-0 rounded-md border border-gray-300 dark:border-slate-600"
									style="background-color: {swatch(settings[colour])}"
									aria-hidden="true"
								></span>
								<input type="text" class="input form-input" bind:value={settings[colour]} />
							</div>
						</Field>
					{/each}
				</div>
				<Field name="general.footer">
					<input
						type="text"
						class="input form-input"
						maxlength="2048"
						bind:value={settings.footer}
					/>
				</Field>
				<Check name="general.componentsV2" bind:checked={settings.componentsV2} />
				<p class="-mt-4 pl-9 text-sm" data-testid="layout-status">
					{#if savedComponentsV2}
						<span class="text-green-600 dark:text-green-400"
							><i class="fa-solid fa-circle-check"></i> On for this server.</span
						>
						New tickets and new panels use it. To switch a panel you already sent,
						{#if canOpen(data.guild, 'panels')}
							<a href="{base}/panels" class="text-blurple hover:underline"
								>update it on the Panels page</a
							>.
						{:else}
							update it on the Panels page.
						{/if}
					{:else}
						<span class="text-gray-500 dark:text-slate-400">Off: the bot uses classic embeds.</span>
					{/if}
				</p>
			</Section>

			<Section {...section.dashboard}>
				<Field name="general.dashboardRoles" group>
					<div class="mt-2">
						<DashboardAccess
							{roles}
							disabled={viaDashboardRole}
							bind:value={settings.dashboardRoles}
						/>
					</div>
				</Field>
			</Section>

			<Section {...section.buttons}>
				<Field name="general.buttons" group>
					<div class="mt-2">
						<ButtonCustomiser {roles} bind:value={settings.buttons} bind:access={buttonAccess} />
					</div>
				</Field>
			</Section>

			<Section {...section.webhook}>
				{#if viaDashboardRole}
					<p class="text-sm text-gray-500 dark:text-slate-400" data-testid="webhook-locked">
						<i class="fa-solid fa-lock mr-1"></i>Only members with Manage Server can change the
						webhook, because the bot sends it the details of every ticket.
					</p>
				{/if}
				<Field name="general.webhookUrl">
					<input
						type="url"
						inputmode="url"
						placeholder={viaDashboardRole ? 'None' : 'https://example.com/tickets'}
						autocomplete="off"
						class="input form-input"
						disabled={viaDashboardRole}
						bind:value={settings.webhookUrl}
					/>
				</Field>
				<Field name="general.webhookSecret">
					<input
						type="password"
						autocomplete="new-password"
						placeholder={hadWebhookSecret
							? viaDashboardRole
								? 'Saved (hidden)'
								: 'Saved (hidden). Type to replace it'
							: viaDashboardRole
								? 'None'
								: 'Optional'}
						disabled={removeWebhookSecret || viaDashboardRole}
						class="input form-input"
						bind:value={webhookSecret}
					/>
				</Field>
				{#if hadWebhookSecret && !viaDashboardRole}
					<label for="removeWebhookSecret" class="flex items-center gap-3 text-base">
						<input
							type="checkbox"
							id="removeWebhookSecret"
							class="form-checkbox m-0"
							bind:checked={removeWebhookSecret}
						/>
						Remove the saved secret
					</label>
				{/if}
			</Section>

			<SaveBar modified={changes.modified} {loading} saved={saved && !changes.modified} />
		</form>
	</div>
</div>
