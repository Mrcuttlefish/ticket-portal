<script>
	import { share } from '$lib/util/polls';

	/** A poll with its results, and buttons to close and delete it. */
	/** @type {{ poll: any, url: string, onchange: (poll: any) => void, ondelete: () => void, onerror: (error: any) => void }} */
	let { poll, url, onchange, ondelete, onerror } = $props();

	let loading = $state(false);
	/** @type {'close' | 'delete' | null} */
	let confirming = $state(null);
	let voterList = $state(null);

	const when = (date) =>
		new Date(date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
	const visible = $derived(poll.options.every((option) => option.votes !== null));

	const request = async (path, method, done) => {
		try {
			loading = true;
			const response = await fetch(url + path, {
				method,
				credentials: 'include',
				// some proxies change a POST without a body in a way the bot refuses, so it's never empty
				...(method === 'POST' && {
					body: '{}',
					headers: { 'Content-Type': 'application/json; charset=UTF-8' }
				})
			});
			const body = await response.json();
			if (!response.ok) throw body;
			done(body);
		} catch (err) {
			onerror(err);
		} finally {
			loading = false;
			confirming = null;
		}
	};
	const confirm = () => {
		if (confirming === 'close') {
			request('/close', 'POST', (body) => {
				voterList = null;
				onchange(body);
			});
		} else request('', 'DELETE', ondelete);
	};
	const toggleVoters = () => {
		if (voterList) voterList = null;
		else request('', 'GET', (body) => (voterList = body.voterList));
	};
</script>

<article class="rounded-xl bg-white p-4 shadow-sm dark:bg-slate-700" aria-label={poll.question}>
	<header class="mb-3">
		<div class="flex flex-wrap items-start gap-2">
			<h3 class="min-w-0 flex-1 break-words text-lg font-semibold">{poll.question}</h3>
			<span
				class="rounded-full px-2 py-0.5 text-xs font-semibold {poll.closedAt
					? 'bg-gray-500/15 text-gray-600 dark:text-slate-300'
					: 'bg-green-500/15 text-green-700 dark:text-green-400'}"
				>{poll.closedAt ? 'Closed' : 'Open'}</span
			>
			<span
				class="rounded-full bg-blurple/15 px-2 py-0.5 text-xs font-semibold text-blurple dark:text-indigo-300"
			>
				<i class="fa-solid {poll.anonymous ? 'fa-user-secret' : 'fa-users'}"></i>
				{poll.anonymous ? 'Anonymous' : 'Named'}
			</span>
		</div>
		<p class="text-sm text-gray-500 dark:text-slate-400">
			{poll.channel.name ? `#${poll.channel.name}` : 'Deleted channel'}
			{#if poll.createdBy}
				· by {poll.createdBy.displayName ?? poll.createdBy.id}
			{/if}
			· {when(poll.createdAt)}
			{#if poll.closedAt}
				· closed {when(poll.closedAt)}
			{:else if poll.closesAt}
				· closes {when(poll.closesAt)}
			{/if}
		</p>
	</header>

	<ul class="flex flex-col gap-2">
		{#each poll.options as option, i}
			<li>
				<div class="flex justify-between gap-4 text-sm">
					<span class="min-w-0 break-words font-medium">{option.label}</span>
					{#if visible}
						<span class="shrink-0 text-gray-500 dark:text-slate-400"
							>{share(poll, option)}% ({option.votes})</span
						>
					{/if}
				</div>
				{#if visible}
					<div class="mt-1 h-2 overflow-hidden rounded-full bg-gray-200 dark:bg-slate-800">
						<div class="h-full rounded-full bg-blurple" style:width="{share(poll, option)}%"></div>
					</div>
				{/if}
				{#if voterList}
					<p class="mt-1 text-sm text-gray-500 dark:text-slate-400">
						{voterList[i].map((user) => user.displayName ?? user.id).join(', ') || 'Nobody'}
					</p>
				{/if}
			</li>
		{/each}
	</ul>
	<p class="mt-3 text-sm text-gray-500 dark:text-slate-400">
		{poll.voters}
		{poll.voters === 1 ? 'member' : 'members'} voted.
		{#if poll.maxChoices > 1}Up to {poll.maxChoices} choices each.{/if}
		{#if !visible}Results are shown when the poll closes.{/if}
	</p>

	<footer class="mt-3 flex flex-wrap items-center gap-2 text-sm font-medium">
		{#if confirming}
			<span class="mr-auto font-normal">
				{confirming === 'close'
					? 'Close this poll? Nobody will be able to vote any more.'
					: 'Delete this poll and its message?'}
			</span>
			<button
				type="button"
				disabled={loading}
				class="rounded-lg bg-red-500 px-3 py-1.5 text-white transition hover:bg-red-600 disabled:opacity-60"
				onclick={confirm}>{confirming === 'close' ? 'Yes, close it' : 'Yes, delete it'}</button
			>
			<button
				type="button"
				disabled={loading}
				class="rounded-lg bg-gray-100 px-3 py-1.5 transition hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-600"
				onclick={() => (confirming = null)}>Cancel</button
			>
		{:else}
			{#if poll.url}
				<a
					href={poll.url}
					target="_blank"
					rel="noopener noreferrer"
					class="mr-auto text-blurple hover:underline dark:text-indigo-300">View in Discord</a
				>
			{/if}
			{#if !poll.anonymous && visible}
				<button
					type="button"
					disabled={loading}
					class="rounded-lg bg-gray-100 px-3 py-1.5 transition hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-600"
					onclick={toggleVoters}>{voterList ? 'Hide voters' : 'See who voted'}</button
				>
			{/if}
			{#if !poll.closedAt}
				<button
					type="button"
					class="rounded-lg bg-gray-100 px-3 py-1.5 transition hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-600"
					onclick={() => (confirming = 'close')}>Close</button
				>
			{/if}
			<button
				type="button"
				class="rounded-lg bg-red-300 px-3 py-1.5 transition hover:bg-red-500 hover:text-white dark:bg-red-500/75 dark:hover:bg-red-500"
				onclick={() => (confirming = 'delete')}>Delete</button
			>
		{/if}
	</footer>
</article>
