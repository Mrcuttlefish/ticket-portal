<script>
	import { preventDefault } from 'svelte/legacy';

	import { page } from '$app/stores';
	import ErrorBox from '$components/ErrorBox.svelte';
	import TagInputs from '$components/TagInputs.svelte';
	import PageHeader from '$components/settings/PageHeader.svelte';
	import Section from '$components/settings/Section.svelte';
	import { toasts, ToastContainer, BootstrapToast } from 'svelte-toasts';
	import { tagsState as tS } from '$components/state.svelte';
	/** @type {{data: import('./$types').PageData}} */
	let { data } = $props();

	const base = `/settings/${$page.params.guild}`;
	const url = `/api/admin/guilds/${$page.params.guild}/tags`;
	let { tags } = data;
	tS.tags = tags;
	let shown = $state(tS.tags);
	let loading = $state(false);
	let error = $state(null);
	let touch = $state({
		autoDm: false,
		content: null,
		matchType: 'WILDCARD',
		name: null,
		regex: null
	});
	let expanded = $state(null);
	let search = $state('');
	let creating = $state(tags.length === 0);

	const filter = (value) => {
		const text = value.trim().toLowerCase();
		shown = tS.tags.filter((t) =>
			[t.name, t.regex, t.content].some((field) => (field ?? '').toLowerCase().includes(text))
		);
	};

	const create = async () => {
		try {
			error = null;
			loading = true;
			const json = { ...touch };

			const response = await fetch(url, {
				method: 'POST',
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
				tS.tags.push(body);
				creating = false;
				filter(search);
				touch = {
					autoDm: false,
					content: null,
					matchType: 'WILDCARD',
					name: null,
					regex: null
				};
				loading = false;
				toasts.add({
					description: 'Tag created',
					type: 'success'
				});
			}
		} catch (err) {
			loading = false;
			error = err;
			window.scroll({
				top: 0,
				behavior: 'smooth'
			});
			toasts.add({
				description: 'Tag creation failed',
				type: 'error'
			});
		}
	};

	const save = async (tag) => {
		try {
			error = null;
			loading = true;
			const json = { ...tag };
			delete json.preventedCount; // read-only

			const response = await fetch(`${url}/${json.id}`, {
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
				loading = false;
				toasts.add({
					description: 'Tag saved',
					type: 'success'
				});
			}
		} catch (err) {
			loading = false;
			error = err;
			window.scroll({
				top: 0,
				behavior: 'smooth'
			});
			toasts.add({
				description: 'Tag saving failed',
				type: 'error'
			});
		}
	};

	const del = async ({ id, name }) => {
		if (!confirm(`Delete the tag "${name}"? This can't be undone.`)) return;
		try {
			error = null;
			loading = true;

			const response = await fetch(`${url}/${id}`, { method: 'DELETE' });
			const body = await response.json();
			if (!response.ok) {
				throw body;
			} else {
				const index = tS.tags.findIndex((t) => t.id === id);
				tS.tags.splice(index, 1);
				filter(search);
				loading = false;
				toasts.add({
					description: 'Tag deleted',
					type: 'success'
				});
			}
		} catch (err) {
			loading = false;
			error = err;
			window.scroll({
				top: 0,
				behavior: 'smooth'
			});
			toasts.add({
				description: 'Tag deletion failed',
				type: 'error'
			});
		}
	};
</script>

<svelte:head>
	<title>Tags - {data.guild?.name ?? 'Discord Tickets'}</title>
</svelte:head>

<div class="mx-auto max-w-5xl">
	<PageHeader title="Tags" help="{base}/help">
		{#snippet actions()}
			{#if !creating}
				<button
					type="button"
					class="rounded-lg bg-blurple px-4 py-2 font-medium text-white transition duration-300 hover:bg-blurple/80"
					onclick={() => (creating = true)}
				>
					<i class="fa-solid fa-circle-plus mr-1"></i>
					Create a tag
				</button>
			{/if}
		{/snippet}
		Saved answers. Staff send them with <span class="font-mono">/tag</span>, and the bot can send
		them by itself when a message matches.
	</PageHeader>
	{#if error}
		<ErrorBox {error} />
	{/if}
	{#if creating}
		<div class="mb-6">
			<Section id="create" title="New tag" icon="fa-solid fa-tag">
				<form onsubmit={preventDefault(() => create())} class="flex flex-col gap-4">
					<TagInputs bind:tag={touch} />
					<div class="flex justify-end gap-3">
						{#if tS.tags.length > 0}
							<button
								type="button"
								class="rounded-lg px-5 py-2 font-medium transition duration-300 hover:bg-gray-200 dark:hover:bg-slate-600"
								onclick={() => (creating = false)}
							>
								Cancel
							</button>
						{/if}
						<button
							type="submit"
							disabled={loading}
							class="rounded-lg bg-green-500 px-5 py-2 font-medium text-white transition duration-300 hover:bg-green-600 disabled:cursor-not-allowed disabled:opacity-60"
						>
							{#if loading}
								<i class="fa-solid fa-spinner animate-spin"></i>
							{/if}
							Create
						</button>
					</div>
				</form>
			</Section>
		</div>
	{/if}
	{#if tS.tags.length > 0}
		<input
			type="search"
			class="input form-input mb-3 bg-white dark:bg-slate-700"
			placeholder="Search tags"
			aria-label="Search tags"
			bind:value={search}
			oninput={(event) => filter(event.target.value)}
		/>
		{#if shown.length === 0}
			<p class="py-4 text-center text-gray-500 dark:text-slate-400">No tags match your search.</p>
		{/if}
	{/if}
	<div class="flex flex-col gap-3">
		{#each shown as tag (tag.id)}
			<div class="rounded-xl bg-white shadow-sm dark:bg-slate-700">
				<button
					type="button"
					class="flex w-full items-center justify-between gap-4 rounded-xl p-4 text-left"
					aria-expanded={expanded === tag.id}
					onclick={() => (expanded = expanded === tag.id ? null : tag.id)}
				>
					<span class="min-w-0">
						<span class="flex flex-wrap items-center gap-2">
							<span class="text-lg font-semibold">{tag.name}</span>
							{#if tag.regex}
								<span
									class="rounded-full bg-blurple/10 px-2 py-0.5 text-xs font-semibold text-blurple dark:bg-blurple/30 dark:text-slate-200"
									>Automatic</span
								>
							{/if}
							{#if tag.preventedCount}
								<span
									class="rounded-full bg-green-500/15 px-2 py-0.5 text-xs font-semibold text-green-700 dark:text-green-400"
									title="Members who saw this tag as a suggestion and didn't open a ticket"
									>Prevented {tag.preventedCount}
									{tag.preventedCount === 1 ? 'ticket' : 'tickets'}</span
								>
							{/if}
						</span>
						<span class="block truncate text-sm text-gray-500 dark:text-slate-400"
							>{tag.content}</span
						>
					</span>
					<i
						class="fa-solid fa-chevron-down text-gray-500 transition dark:text-slate-400 {expanded ===
						tag.id
							? 'rotate-180'
							: ''}"
					></i>
				</button>
				{#if expanded === tag.id}
					<form
						onsubmit={preventDefault(() => save(tag))}
						id={tag.id}
						class="flex flex-col gap-4 px-4 pb-4"
					>
						<TagInputs bind:tag={tS.tags[tS.tags.findIndex((t) => t.id === tag.id)]} />
						<div class="flex justify-between gap-3">
							<button
								type="button"
								disabled={loading}
								class="rounded-lg px-4 py-2 font-medium text-red-600 transition duration-300 hover:bg-red-500/10 disabled:cursor-not-allowed dark:text-red-400"
								onclick={() => del(tag)}
							>
								<i class="fa-solid fa-trash"></i>
								Delete
							</button>
							<button
								type="submit"
								disabled={loading}
								class="rounded-lg bg-green-500 px-5 py-2 font-medium text-white transition duration-300 hover:bg-green-600 disabled:cursor-not-allowed disabled:opacity-60"
							>
								{#if loading}
									<i class="fa-solid fa-spinner animate-spin"></i>
								{/if}
								Save
							</button>
						</div>
					</form>
				{/if}
			</div>
		{/each}
	</div>
</div>

<ToastContainer duration={3000} theme={data.theme}>
	{#snippet children({ data: toasted })}
		<BootstrapToast data={toasted} />
	{/snippet}
</ToastContainer>
