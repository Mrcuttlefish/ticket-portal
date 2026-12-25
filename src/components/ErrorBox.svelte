<script>
	import Tree from '$components/Tree.svelte';
	import { flatten } from '$lib/util/data';
	import { errorMessage } from '$lib/util/errors';
	/** @type {{error?: any, boxStyles?: string}} */
	let { error = {}, boxStyles = 'bg-red-400/40 dark:bg-red-500/20' } = $props();

	const message = $derived(errorMessage(error));
	// what else the bot said, such as a status code, for whoever is asked to fix it
	const hasDetails = $derived(
		typeof error === 'object' &&
			!(error instanceof Error) &&
			Object.keys(error).some((key) => key !== 'message')
	);
</script>

<div id="error" role="alert" class="mx-auto my-8 max-w-xl overflow-x-auto break-words">
	<div class={`${boxStyles} flex flex-col gap-2 rounded-lg px-6 py-4`}>
		<p class="text-xl font-bold text-black dark:text-white">Sorry, something went wrong.</p>
		{#if message}
			<p class="whitespace-pre-wrap">{message}</p>
			{#if hasDetails}
				<details class="text-sm">
					<summary class="cursor-pointer">Technical details</summary>
					<Tree entry={flatten(error)} />
				</details>
			{/if}
		{:else}
			<Tree entry={flatten(error)} />
		{/if}
	</div>
</div>
