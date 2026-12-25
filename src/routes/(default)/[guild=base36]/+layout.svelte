<script>
	import { page } from '$app/stores';
	import TopBar from '$components/TopBar.svelte';
	/** @type {{data: import('./$types').LayoutData, children?: import('svelte').Snippet}} */
	let { data, children } = $props();

	// the same frame as the settings pages (settings/+layout.svelte and settings/[guild]/+layout.svelte)
	const { guild, user, theme } = data;
	const ticketsHref = `/${$page.params.guild}/tickets`;
	const status = $derived($page.url.searchParams.get('status') ?? 'open');
	const onList = $derived($page.url.pathname === ticketsHref);
	const tabs = [
		{ status: 'open', href: ticketsHref, label: 'Open tickets', icon: 'fa-solid fa-ticket' },
		{
			status: 'closed',
			href: `${ticketsHref}?status=closed`,
			label: 'Transcripts',
			icon: 'fa-solid fa-box-archive'
		}
	];
	const active = (tab) => onList && status === tab.status;
</script>

<svelte:head>
	{#if guild.logo}
		<link rel="icon" href={guild.logo} />
	{/if}
</svelte:head>

<div
	class="absolute h-max min-h-screen w-full bg-gray-200 text-gray-800 dark:bg-slate-900 dark:text-slate-300"
>
	<div class="m-2 sm:m-6 lg:m-12">
		<div class="mx-auto max-w-7xl">
			<TopBar {user} {theme} home="/" />
			<nav
				aria-label="Portal"
				class="mb-6 flex items-center gap-1 overflow-x-auto rounded-xl bg-white p-1.5 shadow-sm dark:bg-slate-800"
			>
				<a href={ticketsHref} class="mr-2 flex shrink-0 items-center gap-2 px-2 font-semibold">
					{#if guild.logo}
						<img src={guild.logo} alt="" class="h-6 w-6 rounded-full" />
					{:else}
						<span
							class="flex h-6 w-6 items-center justify-center rounded-full bg-blurple text-xs font-bold text-white"
							aria-hidden="true">{guild.name.slice(0, 1)}</span
						>
					{/if}
					<span class="max-w-40 truncate">{guild.name}</span>
				</a>
				{#each tabs as tab}
					<a
						href={tab.href}
						aria-current={active(tab) ? 'page' : undefined}
						class="flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition {active(
							tab
						)
							? 'bg-blurple text-white'
							: 'text-gray-600 hover:bg-gray-100 dark:text-slate-300 dark:hover:bg-slate-700'}"
					>
						<i class={tab.icon}></i>
						{tab.label}
					</a>
				{/each}
				{#if guild.canOpenSettings ?? guild.privilegeLevel >= 2}
					<a
						href={`/settings/${guild.id}`}
						data-sveltekit-reload
						class="ml-auto flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-100 dark:text-slate-300 dark:hover:bg-slate-700"
					>
						<i class="fa-solid fa-gear"></i>
						Settings
					</a>
				{/if}
			</nav>
			<main>
				{@render children?.()}
			</main>
		</div>
	</div>
</div>
