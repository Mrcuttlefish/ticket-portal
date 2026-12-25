<script>
	import PageHeader from '$components/settings/PageHeader.svelte';
	/** @type {{data: import('./$types').PageData}} */
	let { data } = $props();

	const { client, guilds } = data;
	const added = guilds.filter((g) => g.added);
	const others = guilds.filter((g) => !g.added);

	const formatter = new Intl.NumberFormat();
	const stats = [
		['Servers', formatter.format(client.stats.guilds)],
		['Members', formatter.format(client.stats.members)],
		['Tickets', formatter.format(client.stats.tickets)],
		['Categories', formatter.format(client.stats.categories)],
		['Tags', formatter.format(client.stats.tags)],
		['Saved messages', formatter.format(client.stats.archivedMessages)],
		['Active users', formatter.format(client.stats.activatedUsers)],
		['Response time', client.stats.avgResponseTime],
		['Resolution time', client.stats.avgResolutionTime]
	];
</script>

<svelte:head>
	<title>Servers - {client.username}</title>
</svelte:head>

{#snippet server(guild, href, action)}
	<li>
		<a
			{href}
			class="link group flex h-full items-center gap-4 rounded-xl bg-white p-4 shadow-sm dark:bg-slate-700"
		>
			{#if guild.logo}
				<img src={guild.logo} alt="" class="h-12 w-12 shrink-0 rounded-full" />
			{:else}
				<span
					class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blurple text-lg font-bold text-white"
					aria-hidden="true">{guild.name.slice(0, 1)}</span
				>
			{/if}
			<span class="min-w-0 grow truncate text-lg font-semibold">{guild.name}</span>
			<span
				class="shrink-0 text-sm text-gray-500 transition duration-300 group-hover:text-white dark:text-slate-400"
				>{action} <i class="fa-solid fa-chevron-right ml-1"></i></span
			>
		</a>
	</li>
{/snippet}

<div class="mx-auto max-w-5xl">
	<PageHeader title={added.length > 0 ? 'Choose a server' : 'Add the bot to a server'}>
		{added.length > 0
			? 'Pick a server to change its ticket settings.'
			: "The bot isn't in any of your servers yet. Add it to one to get started."}
	</PageHeader>

	{#if added.length > 0}
		<ul class="grid grid-cols-1 gap-3 md:grid-cols-2">
			{#each added as guild (guild.id)}
				{@render server(guild, `/settings/${guild.id}`, 'Settings')}
			{/each}
		</ul>
		<h2 class="mb-3 mt-8 text-xl font-bold">Add the bot to another server</h2>
	{/if}
	<ul class="grid grid-cols-1 gap-3 md:grid-cols-2">
		{#each others as guild (guild.id)}
			{@render server(guild, `/invite?guild=${guild.id}`, 'Add')}
		{/each}
		<li>
			<a
				href="/invite"
				class="link flex h-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-gray-400/60 p-4 text-lg font-semibold"
			>
				<i class="fa-solid fa-circle-plus"></i> Add to a server
			</a>
		</li>
	</ul>

	<h2 class="mb-3 mt-8 text-xl font-bold">
		{client.username}
		<span class="text-base font-normal text-gray-500 dark:text-slate-400">in all servers</span>
	</h2>
	<dl class="grid grid-cols-2 gap-3 sm:grid-cols-3">
		{#each stats as [label, value] (label)}
			<div class="rounded-xl bg-white p-4 shadow-sm dark:bg-slate-700">
				<dt class="text-sm text-gray-500 dark:text-slate-400">{label}</dt>
				<dd class="text-lg font-bold">{value}</dd>
			</div>
		{/each}
	</dl>
</div>
