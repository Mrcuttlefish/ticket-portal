<script>
	import { onMount } from 'svelte';
	import { page } from '$app/stores';
	import { modals } from 'svelte-modals';
	import DataModal from '$components/DataModal.svelte';
	import PageHeader from '$components/settings/PageHeader.svelte';
	import Notice from '$components/settings/Notice.svelte';
	import { canOpen, settingsPages, setupSteps } from '$lib/util/pages';
	/** @type {{data: import('./$types').PageData}} */
	let { data } = $props();

	const { guild, problems } = data;
	const base = `/settings/${guild.id}`;
	const pages = settingsPages(guild);
	const setup = setupSteps(guild, data.panelSent);
	const steps = [
		{
			page: 'categories',
			done: setup.hasCategory,
			title: 'Create a category',
			text: 'A category is a kind of ticket, such as Support. It says who answers and what members are asked.',
			action: 'Create a category',
			href: `${base}/categories/new`
		},
		{
			page: 'panels',
			done: setup.hasPanel,
			title: 'Send a panel',
			text: 'A panel is the message in your server that members click to open a ticket.',
			action: 'Send a panel',
			href: `${base}/panels`
		}
	];
	const next = steps.findIndex((step) => !step.done);

	let createdAt = $state('');
	onMount(() => {
		createdAt = new Intl.DateTimeFormat('default', { dateStyle: 'medium' }).format(
			new Date(guild.createdAt)
		);
	});

	const problemSnippets = {
		botPublic,
		logChannelMissingPermission
	};

	const formatter = new Intl.NumberFormat();
	// dashboard roles (settings only) don't get ticket statistics
	const hasStats = guild.stats.tickets !== undefined;
	const mostUsed = [...guild.stats.categories].sort(
		(a, b) => (b.tickets ?? 0) - (a.tickets ?? 0)
	)[0]?.name;
	const stats = [
		...(hasStats
			? [
					['Tickets', formatter.format(guild.stats.tickets)],
					['Response time', guild.stats.avgResponseTime],
					['Resolution time', guild.stats.avgResolutionTime]
				]
			: []),
		['Categories', guild.stats.categories.length],
		['Tags', guild.stats.tags],
		...(hasStats ? [['Busiest category', mostUsed ?? 'None']] : [])
	];
</script>

<svelte:head>
	<title>{guild.name} - Discord Tickets</title>
</svelte:head>

{#snippet botPublic()}
	<span class="font-bold">Warning:</span>
	this bot is public, so anyone can add it to their servers. If you didn't mean that,
	<a
		class="underline"
		href="https://lnk.earth/dt-warn-pub"
		target="_blank"
		rel="noopener noreferrer">see how to make it private</a
	>.
{/snippet}

{#snippet logChannelMissingPermission(p)}
	The bot can't post in the log channel. Give it the
	<span class="font-mono">{p.permission}</span> permission there{#if canOpen(guild, 'general')}, or
		<a class="underline" href="{base}/general#setting-logChannel">choose another channel</a>{/if}.
{/snippet}

<div class="mx-auto max-w-5xl">
	<PageHeader title={guild.name}>
		{#if createdAt}The bot joined this server on {createdAt}.{/if}
	</PageHeader>

	{#if $page.url.searchParams.get('panel') === 'sent'}
		<Notice>Your panel was sent. Members can use it to open tickets now.</Notice>
	{:else if $page.url.searchParams.get('panel') === 'updated'}
		<Notice>Your panel was updated.</Notice>
	{/if}
	{#each problems as p}
		<Notice kind="warning">{@render problemSnippets[p.id]?.(p)}</Notice>
	{/each}

	{#if !setup.done && canOpen(guild, steps[next].page)}
		<section
			class="mb-6 rounded-xl bg-white p-5 shadow-sm dark:bg-slate-700"
			aria-labelledby="setup-title"
		>
			<h2 id="setup-title" class="text-xl font-bold">Finish setting up</h2>
			<p class="text-sm text-gray-500 dark:text-slate-400">
				Two steps, then members can open tickets.
			</p>
			<ol class="mt-4 flex flex-col gap-3">
				{#each steps as step, i (step.title)}
					<li class="flex items-start gap-4 rounded-lg bg-gray-100 p-4 dark:bg-slate-800">
						<span
							class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-bold {step.done
								? 'bg-green-500 text-white'
								: i === next
									? 'bg-blurple text-white'
									: 'bg-gray-300 text-gray-600 dark:bg-slate-600 dark:text-slate-300'}"
						>
							{#if step.done}<i class="fa-solid fa-check"></i><span class="sr-only">Done</span
								>{:else}{i + 1}{/if}
						</span>
						<div class="grow">
							<p class="font-semibold">{step.title}</p>
							<p class="text-sm text-gray-500 dark:text-slate-400">{step.text}</p>
						</div>
						{#if i === next}
							<a
								href={step.href}
								class="shrink-0 self-center rounded-lg bg-blurple px-4 py-2 font-medium text-white transition duration-300 hover:bg-blurple/80"
								>{step.action}</a
							>
						{/if}
					</li>
				{/each}
			</ol>
		</section>
	{/if}

	<dl class="mb-6 grid grid-cols-2 gap-3 {hasStats ? 'sm:grid-cols-3 lg:grid-cols-6' : ''}">
		{#each stats as [label, value] (label)}
			<div class="min-w-0 rounded-xl bg-white p-4 shadow-sm dark:bg-slate-700">
				<dt class="text-sm text-gray-500 dark:text-slate-400">{label}</dt>
				<dd class="truncate text-lg font-bold" title={String(value)}>{value}</dd>
			</div>
		{/each}
	</dl>

	<ul class="grid grid-cols-1 gap-3 sm:grid-cols-2">
		{#each pages as item (item.id)}
			<li>
				<a
					href={item.href}
					class="link group flex h-full items-center gap-4 rounded-xl bg-white p-4 shadow-sm dark:bg-slate-700"
				>
					<i
						class="{item.icon} w-8 text-center text-2xl text-blurple transition duration-300 group-hover:text-white"
					></i>
					<div>
						<p class="text-lg font-semibold">{item.label}</p>
						<p
							class="text-sm text-gray-500 transition duration-300 group-hover:text-white dark:text-slate-400"
						>
							{item.description}
						</p>
					</div>
				</a>
			</li>
		{/each}
		<!-- the bot only lets Manage Server reset, and the owner export or import -->
		{#if !guild.viaDashboardRole}
			<li>
				<button
					type="button"
					class="link group flex h-full w-full items-center gap-4 rounded-xl bg-white p-4 text-left shadow-sm dark:bg-slate-700"
					onclick={() => modals.open(DataModal, { guild })}
				>
					<i
						class="fa-solid fa-database w-8 text-center text-2xl text-blurple transition duration-300 group-hover:text-white"
					></i>
					<div>
						<p class="text-lg font-semibold">Data</p>
						<p
							class="text-sm text-gray-500 transition duration-300 group-hover:text-white dark:text-slate-400"
						>
							Back up, restore or reset this server
						</p>
					</div>
				</button>
			</li>
		{/if}
	</ul>
</div>
