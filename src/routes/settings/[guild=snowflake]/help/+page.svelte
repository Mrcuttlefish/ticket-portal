<script>
	/** Every setting in plain words, from lib/docs/settings.js, with links to change them. */
	import { page } from '$app/stores';
	import PageHeader from '$components/settings/PageHeader.svelte';
	import HelpText from '$components/settings/HelpText.svelte';
	import { canOpen } from '$lib/util/pages';
	import { PLACEHOLDER_GROUPS, searchDocs } from '$lib/docs/settings';

	/** @type {{ data: any }} */
	let { data } = $props();

	const base = `/settings/${$page.params.guild}`;
	let search = $state('');
	const results = $derived(searchDocs(search));
	const searching = $derived(search.trim() !== '');

	const categories = data.categories;
	// settings and guides on pages this person can't open are left out
	const groups = $derived(
		[
			{
				page: 'general',
				title: 'General settings',
				text: 'For the whole server.',
				sections: results.general,
				href: (key) => `${base}/general#setting-${key}`
			},
			{
				page: 'categories',
				title: 'Category settings',
				text:
					categories.length === 1
						? `For ${categories[0].name}, your only category.`
						: 'Each category has its own. Open one from the Categories page to change these.',
				sections: results.category,
				// with several categories there's no single place to link to
				href: (key) =>
					categories.length === 1
						? `${base}/categories/${categories[0].id}#setting-${key}`
						: `${base}/categories`
			}
		].filter((group) => canOpen(data.guild, group.page) && group.sections.length > 0)
	);

	const count = $derived(
		groups.flatMap((group) => group.sections).reduce((n, s) => n + s.settings.length, 0)
	);

	const guides = [
		{
			pages: ['categories', 'panels'],
			title: 'Let members open tickets',
			steps: [
				['Create a category', `${base}/categories/new`, 'and choose the roles that will answer.'],
				['Send a panel', `${base}/panels`, 'to a channel members can see.'],
				['', '', 'Click the button on the panel yourself to try it.']
			]
		},
		{
			pages: ['general'],
			title: 'Keep a copy of closed tickets',
			steps: [
				['Turn on "Save messages"', `${base}/general#setting-archive`, 'in General settings.'],
				[
					'Choose a transcript channel',
					`${base}/general#setting-transcriptChannel`,
					'that only staff can see.'
				]
			]
		},
		{
			pages: ['general'],
			title: 'Close tickets nobody answers',
			steps: [
				['Set "Remind after"', `${base}/general#setting-staleAfter`, 'to a time such as 2d.'],
				['Set "Close after"', `${base}/general#setting-autoClose`, 'to a time such as 12h.']
			]
		},
		{
			pages: ['tags', 'general'],
			title: 'Answer common questions automatically',
			steps: [
				['Create a tag', `${base}/tags`, 'with the answer and a trigger.'],
				['Choose where tags reply', `${base}/general#setting-autoTag`, 'in General settings.']
			]
		}
	].filter((guide) => guide.pages.every((id) => canOpen(data.guild, id)));
</script>

<svelte:head>
	<title>Help - {data.guild?.name ?? 'Discord Tickets'}</title>
</svelte:head>

<div class="mx-auto max-w-5xl">
	<PageHeader title="Help">What every setting does. Click a setting's name to change it.</PageHeader
	>

	<label class="sr-only" for="help-search">Search settings</label>
	<input
		id="help-search"
		type="search"
		class="input form-input mb-1 bg-white text-lg dark:bg-slate-700"
		placeholder="Search, for example: transcript"
		bind:value={search}
	/>
	<p class="mb-6 h-5 text-sm text-gray-500 dark:text-slate-400" role="status">
		{#if searching}
			{count === 0
				? 'Nothing found. Try a shorter or different word.'
				: `${count} setting${count === 1 ? '' : 's'} found`}
		{/if}
	</p>

	{#if !searching}
		{#if guides.length > 0}<h2 class="mb-3 text-2xl font-bold">How do I…</h2>{/if}
		<div class="mb-8 grid grid-cols-1 gap-3 md:grid-cols-2">
			{#each guides as guide (guide.title)}
				<section class="rounded-xl bg-white p-5 shadow-sm dark:bg-slate-700">
					<h3 class="mb-2 font-bold">{guide.title}</h3>
					<ol class="list-decimal space-y-1 pl-5 text-sm">
						{#each guide.steps as [link, href, text]}
							<li>
								{#if link}<a {href} class="text-blurple hover:underline">{link}</a>{/if}
								{text}
							</li>
						{/each}
					</ol>
				</section>
			{/each}
		</div>
	{/if}

	{#each groups as group (group.title)}
		<h2 class="text-2xl font-bold">{group.title}</h2>
		<p class="mb-3 text-gray-500 dark:text-slate-400">{group.text}</p>
		<div class="mb-8 flex flex-col gap-3">
			{#each group.sections as section (section.id)}
				<section class="rounded-xl bg-white p-5 shadow-sm dark:bg-slate-700">
					<h3 class="mb-3 text-lg font-bold">
						<i class="{section.icon} mr-1 w-6 text-center text-blurple"></i>
						{section.title}
					</h3>
					<dl class="flex flex-col gap-4">
						{#each section.settings as setting (setting.key)}
							<div class="grid grid-cols-1 gap-x-6 gap-y-1 md:grid-cols-[14rem,minmax(0,1fr)]">
								<dt class="font-medium">
									<a href={group.href(setting.key)} class="hover:text-blurple hover:underline"
										>{setting.label}</a
									>
								</dt>
								<dd class="flex flex-col gap-1 text-sm">
									<p><HelpText text={setting.help} /></p>
									{#each setting.more ?? [] as text}
										<p class="text-gray-500 dark:text-slate-400"><HelpText {text} /></p>
									{/each}
								</dd>
							</div>
						{/each}
					</dl>
				</section>
			{/each}
		</div>
	{/each}

	{#if !searching}
		<h2 id="placeholders" class="scroll-mt-4 text-2xl font-bold">Placeholders</h2>
		<p class="mb-3 text-gray-500 dark:text-slate-400">
			Write these in a message and the bot swaps them for the real thing.
		</p>
		<div class="grid grid-cols-1 gap-3 md:grid-cols-2">
			{#each PLACEHOLDER_GROUPS as group (group.title)}
				<section class="rounded-xl bg-white p-5 shadow-sm dark:bg-slate-700">
					<h3 class="mb-2 font-bold">{group.title}</h3>
					<dl class="grid grid-cols-[auto,minmax(0,1fr)] gap-x-4 gap-y-1 text-sm">
						{#each group.items as [name, text] (name)}
							<dt><HelpText text="`{name}`" /></dt>
							<dd><HelpText {text} /></dd>
						{/each}
					</dl>
				</section>
			{/each}
		</div>
	{/if}
</div>
