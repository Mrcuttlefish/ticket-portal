<script>
	/** What a setting does (always shown), and the details (when opened). */
	import HelpText from './HelpText.svelte';

	/** @type {{ doc: import('$lib/docs/settings').SettingDoc, id: string }} */
	let { doc, id } = $props();
</script>

<div class="mt-1 text-sm font-normal text-gray-500 dark:text-slate-400">
	<p {id}><HelpText text={doc.help} /></p>
	{#if doc.more?.length}
		<details class="mt-0.5">
			<summary
				class="w-fit cursor-pointer select-none text-blurple hover:underline dark:text-indigo-300"
				>More about this<span class="sr-only">: {doc.label}</span></summary
			>
			<div class="mt-1 flex flex-col gap-1 border-l-2 border-blurple/40 pl-3">
				{#each doc.more as text}
					<p><HelpText {text} /></p>
				{/each}
			</div>
		</details>
	{/if}
</div>
