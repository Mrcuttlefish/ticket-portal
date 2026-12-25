<script>
	import { toasts, ToastContainer, BootstrapToast } from 'svelte-toasts';
	import ErrorBox from '$components/ErrorBox.svelte';
	import Hint from '$components/settings/Hint.svelte';
	import PollCard from '$components/settings/PollCard.svelte';
	import {
		DURATIONS,
		MAX_OPTION,
		MAX_OPTIONS,
		MAX_QUESTION,
		MIN_OPTIONS,
		emptyPoll,
		pollFromForm
	} from '$lib/util/polls';

	/** @type {{ data: any }} */
	let { data } = $props();

	const url = `/api/admin/guilds/${data.guild.id}/polls`;
	let polls = $state(data.page.polls);
	let next = $state(data.page.next);
	let form = $state(emptyPoll());
	let error = $state(null);
	let loading = $state(false);

	const fail = (err) => {
		error = err;
		window.scroll({ top: 0, behavior: 'smooth' });
	};

	const create = async (event) => {
		event.preventDefault();
		try {
			error = null;
			const json = pollFromForm(form);
			loading = true;
			const response = await fetch(url, {
				method: 'POST',
				body: JSON.stringify(json),
				credentials: 'include',
				headers: { 'Content-Type': 'application/json; charset=UTF-8' }
			});
			const body = await response.json();
			if (!response.ok) throw body;
			polls.unshift(body);
			form = emptyPoll();
			toasts.add({ description: 'Poll posted', type: 'success' });
		} catch (err) {
			fail(err);
		} finally {
			loading = false;
		}
	};

	const more = async () => {
		try {
			error = null;
			loading = true;
			const response = await fetch(`${url}?before=${encodeURIComponent(next)}`, {
				credentials: 'include'
			});
			const body = await response.json();
			if (!response.ok) throw body;
			polls.push(...body.polls);
			next = body.next;
		} catch (err) {
			fail(err);
		} finally {
			loading = false;
		}
	};
</script>

<svelte:head>
	<title>Polls - {data.guild?.name ?? 'Discord Tickets'}</title>
</svelte:head>

<div class="mx-auto mb-6 max-w-5xl px-4">
	<h1 class="text-3xl font-bold">Polls</h1>
	<p class="text-gray-500 dark:text-slate-400">
		Ask your server a question. Staff can also use <span class="font-mono">/poll create</span> in Discord.
	</p>
</div>
{#if error}
	{#key error}<ErrorBox {error} />{/key}
{/if}
<div class="mx-auto flex max-w-5xl flex-col-reverse gap-8 px-4 pb-12 lg:flex-row lg:items-start">
	<section class="flex w-full min-w-0 flex-col gap-4" aria-label="Polls">
		{#each polls as poll, i (poll.id)}
			<PollCard
				{poll}
				url="{url}/{poll.id}"
				onchange={(changed) => (polls[i] = changed)}
				ondelete={() => {
					polls.splice(i, 1);
					toasts.add({ description: 'Poll deleted', type: 'success' });
				}}
				onerror={fail}
			/>
		{:else}
			<p
				class="rounded-xl bg-white p-6 text-center text-gray-500 shadow-sm dark:bg-slate-700 dark:text-slate-400"
			>
				No polls yet.
			</p>
		{/each}
		{#if next}
			<button
				type="button"
				disabled={loading}
				class="font-medium text-blurple hover:underline dark:text-indigo-300"
				onclick={more}>Older polls</button
			>
		{/if}
	</section>

	<form
		onsubmit={create}
		class="flex w-full min-w-0 flex-col gap-5 rounded-xl bg-white p-5 shadow-sm dark:bg-slate-700"
		aria-labelledby="new-poll"
	>
		<h2 id="new-poll" class="text-xl font-bold">New poll</h2>
		<label class="font-medium">
			Question
			<input
				type="text"
				class="input form-input"
				required
				maxlength={MAX_QUESTION}
				bind:value={form.question}
			/>
		</label>

		<fieldset>
			<legend class="font-medium">Options</legend>
			{#each Array(form.options.length).keys() as i (i)}
				<div class="flex items-center gap-2">
					<input
						type="text"
						class="input form-input"
						aria-label="Option {i + 1}"
						placeholder="Option {i + 1}"
						required={i < MIN_OPTIONS}
						maxlength={MAX_OPTION}
						bind:value={form.options[i]}
					/>
					{#if form.options.length > MIN_OPTIONS}
						<button
							type="button"
							aria-label="Remove option {i + 1}"
							class="px-2 text-gray-500 transition hover:text-red-500 dark:text-slate-400"
							onclick={() => form.options.splice(i, 1)}><i class="fa-solid fa-xmark"></i></button
						>
					{/if}
				</div>
			{/each}
			{#if form.options.length < MAX_OPTIONS}
				<button
					type="button"
					class="mt-1 text-sm font-medium text-blurple hover:underline dark:text-indigo-300"
					onclick={() => form.options.push('')}><i class="fa-solid fa-plus"></i> Add option</button
				>
			{/if}
		</fieldset>

		<fieldset class="flex flex-col gap-2">
			<legend class="mb-1 font-medium">Who can see the votes?</legend>
			<label class="flex cursor-pointer gap-3 rounded-lg bg-gray-100 p-3 dark:bg-slate-800">
				<input
					type="radio"
					class="form-radio mt-1 text-blurple focus:ring-blurple"
					name="privacy"
					value="named"
					required
					bind:group={form.privacy}
				/>
				<span>
					<span class="font-medium">Named</span>
					<Hint>Everyone can see who voted for what.</Hint>
				</span>
			</label>
			<label class="flex cursor-pointer gap-3 rounded-lg bg-gray-100 p-3 dark:bg-slate-800">
				<input
					type="radio"
					class="form-radio mt-1 text-blurple focus:ring-blurple"
					name="privacy"
					value="anonymous"
					required
					bind:group={form.privacy}
				/>
				<span>
					<span class="font-medium">Anonymous</span>
					<Hint>
						Votes and who made the poll are hidden from everyone, admins too. The bot keeps a
						private record for safety and legal reasons, which only the server's owner can export.
					</Hint>
				</span>
			</label>
		</fieldset>

		<label class="font-medium">
			Channel
			<select class="input form-multiselect" required bind:value={form.channel}>
				<option value="" disabled>Choose a channel</option>
				{#each data.channels as channel (channel.id)}
					<option value={channel.id}>#{channel.name}</option>
				{/each}
			</select>
		</label>

		<label class="font-medium">
			Open for
			<select class="input form-multiselect" bind:value={form.duration}>
				{#each DURATIONS as [value, label] (value)}
					<option {value}>{label}</option>
				{/each}
			</select>
		</label>

		<details>
			<summary class="cursor-pointer font-medium">More options</summary>
			<div class="mt-3 flex flex-col gap-5">
				<label class="font-medium">
					Choices per member
					<select class="input form-multiselect" bind:value={form.maxChoices}>
						{#each Array(form.options.length).keys() as i (i)}
							<option value={i + 1}>{i === 0 ? 'Only one' : `Up to ${i + 1}`}</option>
						{/each}
					</select>
				</label>
				<label class="font-medium">
					Show the results
					<select class="input form-multiselect" bind:value={form.results}>
						<option value="">
							{form.privacy === 'anonymous'
								? 'Default (when the poll closes)'
								: form.privacy === 'named'
									? 'Default (while the poll is open)'
									: 'Default'}
						</option>
						<option value="LIVE">While the poll is open</option>
						<option value="CLOSED">When the poll closes</option>
					</select>
					{#if form.privacy === 'anonymous' && form.results === 'LIVE'}
						<Hint>In a small server, watching the results change can give away who voted.</Hint>
					{/if}
				</label>
			</div>
		</details>

		<button
			type="submit"
			disabled={loading}
			class="rounded-lg bg-green-500 px-5 py-2 font-medium text-white transition duration-300 hover:bg-green-600 disabled:cursor-not-allowed disabled:opacity-60"
		>
			{#if loading}<i class="fa-solid fa-spinner animate-spin"></i>{/if}
			Post poll
		</button>
	</form>
</div>

<ToastContainer duration={3000} theme={data.theme}>
	{#snippet children({ data: toasted })}
		<BootstrapToast data={toasted} />
	{/snippet}
</ToastContainer>
