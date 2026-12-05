<script>
	import { goto } from '$app/navigation';
	import { page } from '$app/stores';
	import { displayName, listTickets } from '$lib/api/tickets';

	/** @type {{data: import('./$types').PageData}} */
	let { data } = $props();

	let tickets = $state(data.result.tickets);
	let users = $state(data.result.users ?? {});
	let next = $state(data.result.next);
	let loadingMore = $state(false);
	let q = $state(data.q);

	$effect(() => {
		tickets = data.result.tickets;
		users = data.result.users ?? {};
		next = data.result.next;
	});

	const statuses = [
		{ value: 'open', label: 'Open', icon: 'fa-solid fa-ticket' },
		{ value: 'closed', label: 'Closed', icon: 'fa-solid fa-box-archive' },
		{ value: 'all', label: 'All', icon: 'fa-solid fa-layer-group' }
	];
	const headings = {
		open: ['Open tickets', 'Read and reply to tickets that are still open.'],
		closed: ['Transcripts', 'Read the transcripts of closed tickets.'],
		all: ['All tickets', 'Open tickets and the transcripts of closed ones.']
	};
	const heading = $derived(headings[data.status] ?? headings.open);

	const isStaff = data.guild.privilegeLevel >= 1;
	const dateFormat = new Intl.DateTimeFormat('default', {
		dateStyle: 'medium',
		timeStyle: 'short'
	});

	function filterUrl(changes) {
		const params = new URLSearchParams($page.url.searchParams);
		for (const [k, v] of Object.entries(changes)) {
			if (v) params.set(k, v);
			else params.delete(k);
		}
		const qs = params.toString();
		return `${$page.url.pathname}${qs ? `?${qs}` : ''}`;
	}

	function search(event) {
		event.preventDefault();
		goto(filterUrl({ q: q.trim() }), { keepFocus: true });
	}

	async function loadMore() {
		loadingMore = true;
		try {
			const result = await listTickets(fetch, data.guild.id, {
				q: data.q,
				open: data.status === 'all' ? null : data.status === 'open',
				cursor: next
			});
			tickets = [...tickets, ...result.tickets];
			users = { ...users, ...result.users };
			next = result.next;
		} finally {
			loadingMore = false;
		}
	}
</script>

<svelte:head>
	<title>{heading[0]} - {data.guild.name}</title>
</svelte:head>

<div class="mx-auto mb-6 max-w-5xl px-4">
	<h1 class="text-3xl font-bold">{isStaff ? heading[0] : `Your ${heading[0].toLowerCase()}`}</h1>
	<p class="text-gray-500 dark:text-slate-400">
		{isStaff ? heading[1] : 'Only tickets you opened are shown.'}
		{#if isStaff}
			Transcripts follow the same rules as in Discord: you see the categories you're staff for.
		{/if}
	</p>
</div>

<div class="mx-auto max-w-5xl px-4">
	<section class="rounded-xl bg-white p-5 shadow-sm dark:bg-slate-700" aria-label="Tickets">
		<div class="mb-4 flex flex-wrap items-center justify-between gap-4">
			<div
				class="flex gap-1 rounded-lg bg-gray-100 p-1 dark:bg-slate-800"
				role="tablist"
				aria-label="Ticket status"
			>
				{#each statuses as s}
					<a
						role="tab"
						aria-selected={data.status === s.value}
						href={filterUrl({ status: s.value === 'open' ? '' : s.value })}
						class="flex items-center gap-2 rounded-md px-3 py-1 text-sm font-medium transition {data.status ===
						s.value
							? 'bg-blurple text-white'
							: 'text-gray-600 hover:bg-gray-200 dark:text-slate-300 dark:hover:bg-slate-700'}"
					>
						<i class={s.icon}></i>
						{s.label}
					</a>
				{/each}
			</div>
			<form role="search" class="flex items-center gap-2" onsubmit={search}>
				<input
					type="search"
					class="input form-input w-56"
					placeholder="Search topic or number"
					aria-label="Search tickets"
					bind:value={q}
				/>
				<button
					type="submit"
					class="rounded-lg bg-blurple px-4 py-2 font-medium text-white transition duration-300 hover:bg-blurple/80"
				>
					<i class="fa-solid fa-magnifying-glass"></i>
					Search
				</button>
			</form>
		</div>

		{#if tickets.length === 0}
			<div class="rounded-xl bg-gray-100 p-8 text-center shadow-sm dark:bg-slate-800">
				<i class="fa-regular fa-folder-open mb-2 text-4xl text-gray-400 dark:text-slate-500"></i>
				<p>
					No {data.status === 'all' ? '' : data.status} tickets{data.q
						? ` matching "${data.q}"`
						: ''}.
				</p>
			</div>
		{:else}
			<ul class="grid grid-cols-1 gap-3" aria-label="Tickets">
				{#each tickets as ticket (ticket.id)}
					<li>
						<a
							href={`${$page.url.pathname}/${ticket.id}`}
							class="link group flex items-center gap-4 rounded-xl bg-gray-100 p-4 shadow-sm dark:bg-slate-800"
						>
							<span class="text-2xl" aria-hidden="true">{ticket.category?.emoji || '🎫'}</span>
							<div class="min-w-0 grow">
								<p class="truncate text-lg font-semibold">
									<span
										class="text-gray-500 transition duration-300 group-hover:text-white dark:text-slate-400"
										>#{ticket.number}</span
									>
									{ticket.topic || ticket.category?.name || 'Ticket'}
								</p>
								<p
									class="truncate text-sm text-gray-500 transition duration-300 group-hover:text-white dark:text-slate-400"
								>
									<i class="fa-solid fa-list mr-1"></i>
									{ticket.category?.name ?? 'Deleted category'}
									{#if isStaff}
										<i class="fa-solid fa-user ml-3 mr-1"></i>
										{displayName(users[ticket.createdById])}
									{/if}
									<i class="fa-solid fa-calendar-days ml-3 mr-1"></i>
									{dateFormat.format(new Date(ticket.createdAt))}
									{#if ticket.messageCount}
										<i class="fa-solid fa-message ml-3 mr-1"></i>
										{ticket.messageCount} message{ticket.messageCount === 1 ? '' : 's'}
									{/if}
								</p>
							</div>
							<span
								class="shrink-0 rounded-full px-3 py-0.5 text-xs font-semibold {ticket.open
									? 'bg-green-500/15 text-green-700 dark:text-green-400'
									: 'bg-gray-300 text-gray-700 dark:bg-slate-600 dark:text-slate-200'}"
							>
								{ticket.open ? 'Open' : 'Closed'}
							</span>
							<i
								class="fa-solid fa-chevron-right text-gray-400 transition duration-300 group-hover:text-white"
							></i>
						</a>
					</li>
				{/each}
			</ul>
			{#if next}
				<div class="mt-4 text-center">
					<button
						type="button"
						class="rounded-lg px-4 py-2 font-medium text-blurple transition hover:bg-blurple/10"
						disabled={loadingMore}
						onclick={loadMore}
					>
						{loadingMore ? 'Loading…' : 'Load more'}
					</button>
				</div>
			{/if}
		{/if}
	</section>
</div>
