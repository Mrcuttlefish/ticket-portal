<script>
	import emoji from 'emoji-name-map';
	import { page } from '$app/stores';
	import { canOpen } from '$lib/util/pages';
	import PageHeader from '$components/settings/PageHeader.svelte';
	import Notice from '$components/settings/Notice.svelte';
	/** @type {{data: import('./$types').PageData}} */
	let { data } = $props();

	const { categories } = data;
	const base = `/settings/${$page.params.guild}`;
	const saved = $page.url.searchParams.get('saved');
	const isNew = $page.url.searchParams.has('new');
	const dateFormat = new Intl.DateTimeFormat('default', { dateStyle: 'medium' });
</script>

<svelte:head>
	<title>Categories - {data.guild?.name ?? 'Discord Tickets'}</title>
</svelte:head>

<div class="mx-auto max-w-5xl">
	<PageHeader title="Categories" help="{base}/help">
		{#snippet actions()}
			<a
				href="{base}/categories/new"
				class="rounded-lg bg-blurple px-4 py-2 font-medium text-white transition duration-300 hover:bg-blurple/80"
			>
				<i class="fa-solid fa-circle-plus mr-1"></i>
				Create a category
			</a>
		{/snippet}
		Each category is a kind of ticket, with its own staff, questions and limits.
	</PageHeader>
	{#if saved}
		<Notice>
			{saved} was {isNew ? 'created' : 'saved'}.
			{#if isNew && canOpen(data.guild, 'panels')}
				Next, <a href="{base}/panels" class="font-medium underline">send a panel</a> so members can open
				tickets.
			{/if}
		</Notice>
	{/if}
	{#if categories.length === 0}
		<div class="rounded-xl bg-white p-8 text-center shadow-sm dark:bg-slate-700">
			<p class="text-lg font-semibold">You don't have any categories yet</p>
			<p class="text-gray-500 dark:text-slate-400">
				Members can't open tickets until you create one. Most servers start with one called Support.
			</p>
		</div>
	{:else}
		<ul class="flex flex-col gap-3">
			{#each categories as category (category.id)}
				<li>
					<a
						href="{base}/categories/{category.id}"
						class="link group flex flex-col gap-3 rounded-xl bg-white p-4 shadow-sm dark:bg-slate-700 md:flex-row md:items-center md:justify-between"
					>
						<div class="flex min-w-0 items-center gap-4">
							<span class="w-10 shrink-0 text-center text-3xl" aria-hidden="true"
								>{emoji.get(category.emoji) ?? '🎫'}</span
							>
							<div class="min-w-0">
								<p class="break-words text-lg font-semibold">{category.name}</p>
								<p
									class="break-words text-sm text-gray-500 transition duration-300 group-hover:text-white dark:text-slate-400"
								>
									{category.description}
								</p>
							</div>
						</div>
						<div
							class="flex shrink-0 flex-wrap gap-x-4 text-sm text-gray-500 transition duration-300 group-hover:text-white dark:text-slate-400"
						>
							<!-- dashboard roles (settings only) don't get statistics -->
							{#if category.stats}
								<span
									><i class="fa-solid fa-clock mr-1"></i>
									{category.stats.avgResponseTime}
									response</span
								>
								<span
									><i class="fa-solid fa-square-check mr-1"></i>
									{category.stats.avgResolutionTime}
									resolution</span
								>
							{/if}
							<span
								><i class="fa-solid fa-calendar-days mr-1"></i> Created {dateFormat.format(
									new Date(category.createdAt)
								)}</span
							>
						</div>
					</a>
				</li>
			{/each}
		</ul>
	{/if}
</div>
