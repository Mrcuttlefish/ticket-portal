<script>
	import { canOpen } from '$lib/util/pages';
	import { run } from 'svelte/legacy';

	import { page } from '$app/stores';
	import MultiSelect from 'svelte-multiselect';
	import emoji from 'emoji-name-map';
	import Required from '$components/Required.svelte';
	import PageHeader from '$components/settings/PageHeader.svelte';
	import Section from '$components/settings/Section.svelte';
	import Hint from '$components/settings/Hint.svelte';
	import ErrorBox from '$components/ErrorBox.svelte';
	import DiscordPreview from '$components/settings/DiscordPreview.svelte';
	import { panelPreview } from '$lib/util/preview';
	/**
	 * @typedef {Object} Props
	 * @property {import('./$types').PageData} data
	 */

	/** @type {Props} */
	let { data } = $props();

	let { categories, channels } = $state(data);
	const componentsV2 = data.settings.componentsV2;
	channels = channels.filter((c) => c.type === 0); // text
	const base = `/settings/${$page.params.guild}`;
	let error = $state(null);
	let loading = $state(false);
	let panel = $state({
		categories: [],
		channel: 'new',
		description: '',
		image: '',
		title: '',
		type: 'BUTTON',
		thumbnail: ''
	});

	// 'new' sends a panel; 'edit' updates one the bot already sent, found by its message link
	let mode = $state('new');
	let messageLink = $state('');

	/**
	 * Read a Discord message link (https://discord.com/channels/<guild>/<channel>/<message>).
	 * @param {string} link
	 * @returns {{ guild: string, channel: string, message: string } | null}
	 */
	const parseMessageLink = (link) => {
		const match = link
			.trim()
			.match(
				/^https:\/\/(?:(?:ptb|canary)\.)?discord(?:app)?\.com\/channels\/(\d+)\/(\d+)\/(\d+)\/?$/
			);
		return match ? { guild: match[1], channel: match[2], message: match[3] } : null;
	};

	let selectedCategories = $state([]);
	const categoryOptions = categories.reduce((acc, c) => {
		acc[(emoji.get(c.emoji) ?? '') + c.name] = c.id;
		return acc;
	}, {});

	// with one category there's nothing to choose
	if (categories.length === 1) selectedCategories = Object.keys(categoryOptions);

	const selected = $derived(
		selectedCategories
			.map((name) => categories.find((c) => c.id === categoryOptions[name]))
			.filter(Boolean)
	);
	const preview = $derived(
		panelPreview({
			bot: { avatar: data.client?.avatar, name: data.client?.username ?? 'Tickets' },
			categories: selected.map((c) => ({
				description: c.description,
				emoji: c.emoji,
				name: c.name
			})),
			colour: data.settings.primaryColour,
			description: panel.description,
			footer: data.settings.footer,
			image: panel.image,
			thumbnail: panel.thumbnail,
			title: panel.title,
			type: panel.type,
			v2: componentsV2
		})
	);

	const getChannelName = (id) => {
		return channels.find((c) => c.id === id)?.name;
	};

	const submit = async (event) => {
		event.preventDefault();
		try {
			// error = null;
			loading = true;
			const json = { ...panel };
			if (mode === 'edit') {
				const link = parseMessageLink(messageLink);
				if (!link)
					throw {
						message:
							'Paste the link to the panel message (right-click it in Discord, then Copy Message Link).'
					};
				if (link.guild !== $page.params.guild)
					throw { message: 'That message is in a different server.' };
				json.channel = link.channel;
				json.message = link.message;
			} else if (json.channel === 'new') json.channel = null;
			if (selectedCategories.length === 0) throw { message: 'Choose at least one category.' };
			json.categories = selectedCategories.map((name) => categoryOptions[name]);
			const url = `/api/admin/guilds/${$page.params.guild}/panels`;
			const response = await fetch(url, {
				method: 'POST',
				body: JSON.stringify(json),
				credentials: 'include',
				headers: {
					'Content-Type': 'application/json; charset=UTF-8'
				}
			});
			const body = await response.json();
			if (!response.ok) throw body;
			else window.location = `${base}?panel=${mode === 'edit' ? 'updated' : 'sent'}`;
		} catch (err) {
			loading = false;
			error = err;
			window.scroll({
				top: 0,
				behavior: 'smooth'
			});
		}
	};

	run(() => {
		panel.type =
			selectedCategories.length > 5
				? 'MENU'
				: selectedCategories.length > 1 && panel.type === 'MESSAGE'
					? 'BUTTON'
					: panel.type;
	});
</script>

<svelte:head>
	<title>Panels - {data.guild?.name ?? 'Discord Tickets'}</title>
</svelte:head>

<div class="mx-auto max-w-5xl">
	<PageHeader title="Panels" help="{base}/help">
		A panel is a message in your server with buttons (or a menu) that members use to open tickets.
	</PageHeader>
	{#if error}
		<ErrorBox {error} />
	{/if}

	{#if categories.length === 0}
		<div class="rounded-xl bg-white p-8 text-center shadow-sm dark:bg-slate-700">
			<p class="text-lg font-semibold">Create a category first</p>
			<p class="mb-4 text-gray-500 dark:text-slate-400">
				A panel's buttons open tickets in your categories, and you don't have any yet.
			</p>
			{#if canOpen(data.guild, 'categories')}
				<a
					href="{base}/categories/new"
					class="inline-block rounded-lg bg-blurple px-4 py-2 font-medium text-white transition duration-300 hover:bg-blurple/80"
					>Create a category</a
				>
			{/if}
		</div>
	{:else}
		<div class="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
			<form onsubmit={submit} class="flex flex-col gap-6">
				<Section id="where" title="1. Where it goes" icon="fa-solid fa-hashtag">
					<fieldset class="flex flex-col gap-2">
						<legend class="sr-only">Send a new panel or update one</legend>
						<label class="flex items-center gap-2 font-medium">
							<input type="radio" class="form-radio" name="mode" value="new" bind:group={mode} />
							Send a new panel
						</label>
						<label class="flex items-center gap-2 font-medium">
							<input type="radio" class="form-radio" name="mode" value="edit" bind:group={mode} />
							Update an existing panel
						</label>
					</fieldset>
					{#if mode === 'edit'}
						<div>
							<label class="font-medium">
								Panel message link
								<Required />
								<input
									type="url"
									class="input form-input"
									required
									placeholder="https://discord.com/channels/…"
									bind:value={messageLink}
								/>
							</label>
							<Hint>
								In Discord, right-click the panel (or hold it on a phone) and choose Copy Message
								Link. Then fill in the whole form: everything in the old panel is replaced.
							</Hint>
						</div>
					{:else}
						<div>
							<label class="font-medium">
								Channel
								<select required class="input form-multiselect" bind:value={panel.channel}>
									<option value="new">Create a new channel</option>
									<hr />
									{#each channels as channel (channel.id)}
										<option value={channel.id} class="p-1">#{channel.name}</option>
									{/each}
								</select>
							</label>
							<Hint>
								{#if panel.channel === 'new'}
									The bot makes a channel called #create-a-ticket that everyone can read, but not
									write in.
								{:else}
									Make sure members can read <span class="font-mono"
										>#{getChannelName(panel.channel)}</span
									>. It's best if they can't write in it, so the panel stays easy to find.
								{/if}
							</Hint>
						</div>
					{/if}
				</Section>

				<Section id="choices" title="2. What members can choose" icon="fa-solid fa-list">
					<div>
						<label class="font-medium">
							Categories
							<Required />
							<MultiSelect
								bind:selected={selectedCategories}
								outerDivClass="text-base my-1 p-2 rounded-md border-transparent bg-gray-100 dark:bg-slate-800 font-normal shadow-sm transition-colors has-[:focus]:ring-2 has-[:focus]:ring-blurple"
								inputClass="p-0 rounded-md bg-transparent transition-colors border-0 focus:ring-0"
								ulSelectedClass="bg-gray-100 dark:bg-slate-800 text-gray-800 dark:text-slate-300"
								liSelectedClass="bg-blurple text-white text-sm font-semibold font-mono"
								ulOptionsClass="bg-white dark:bg-slate-900 p-2 max-h-48 overflow-y-auto"
								liOptionClass="rounded-md"
								liActiveOptionClass="bg-blurple text-white"
								liUserMsgClass="text-red-700 dark:text-red-500 bg-red-400/40 dark:bg-red-500/20"
								liActiveUserMsgClass=""
								maxSelectMsgClass="text-xs"
								noMatchingOptionsMsg="No other categories"
								allowEmpty={true}
								required={true}
								maxSelect={panel.type === 'MENU' ? 25 : 5}
								options={Object.keys(categoryOptions)}
							/>
						</label>
						<Hint
							>Members can open tickets in these categories. Up to 5 fit as buttons, or 25 in a
							menu.</Hint
						>
					</div>
					<div>
						<label class="font-medium">
							Show them as
							<select class="input form-multiselect" required bind:value={panel.type}>
								<option value="BUTTON" class="p-1" disabled={selectedCategories.length > 5}
									>Buttons</option
								>
								<option value="MENU" class="p-1">Menu (dropdown)</option>
							</select>
						</label>
						<Hint>
							{panel.type === 'MENU'
								? 'Members pick from a list that also shows each description.'
								: 'One button for each category. Best for a few categories.'}
						</Hint>
					</div>
				</Section>

				<Section id="message" title="3. What it says" icon="fa-solid fa-message">
					<label class="font-medium">
						Title
						<Required />
						<input
							type="text"
							class="input form-input"
							required
							maxlength="256"
							placeholder="For example: Need help?"
							bind:value={panel.title}
						/>
					</label>
					<div>
						<label class="font-medium">
							Description
							<textarea
								class="input form-input h-24"
								maxlength="4096"
								placeholder="For example: Click a button below and our staff will help you."
								bind:value={panel.description}
							></textarea>
						</label>
						<Hint>Optional. Use **bold**, *italic* and links like in Discord.</Hint>
					</div>
					<div>
						<label class="font-medium">
							Large image
							<input
								type="url"
								class="input form-input"
								placeholder="https://"
								bind:value={panel.image}
							/>
						</label>
						<Hint>Optional. A link to a picture, shown across the panel.</Hint>
					</div>
					<div>
						<label class="font-medium">
							Small image
							<input
								type="url"
								class="input form-input"
								placeholder="https://"
								bind:value={panel.thumbnail}
							/>
						</label>
						<Hint>Optional. A link to a picture, shown in the corner.</Hint>
					</div>
				</Section>

				<button
					type="submit"
					disabled={loading}
					class="rounded-lg bg-green-500 px-5 py-3 text-lg font-medium text-white transition duration-300 hover:bg-green-600 disabled:cursor-not-allowed disabled:opacity-60"
				>
					{#if loading}
						<i class="fa-solid fa-spinner animate-spin"></i>
					{/if}
					{mode === 'edit' ? 'Update panel' : 'Send panel'}
				</button>
			</form>

			<div class="flex flex-col gap-4 lg:sticky lg:top-4">
				<section class="rounded-xl bg-white p-5 shadow-sm dark:bg-slate-700">
					<h2 class="mb-3 text-xl font-bold">Preview</h2>
					<DiscordPreview message={preview} label="Panel preview" />
					{#if selected.length === 0}
						<Hint>Choose categories to see the {panel.type === 'MENU' ? 'menu' : 'buttons'}.</Hint>
					{/if}
				</section>
				<div class="px-1 text-sm text-gray-500 dark:text-slate-400">
					<p data-testid="panel-layout">
						Layout: <span class="font-semibold"
							>{componentsV2 ? "Discord's new message layout" : 'Classic embeds'}</span
						>.
						{#if canOpen(data.guild, 'general')}
							<a href="{base}/general#setting-componentsV2" class="text-blurple hover:underline"
								>Change</a
							>
						{/if}
						{#if componentsV2}
							<br />Panels you sent before turning this on keep the old look until you update them
							here.
						{/if}
					</p>
					<p class="mt-2">To remove a panel, delete its message in Discord.</p>
				</div>
			</div>
		</div>
	{/if}
</div>
