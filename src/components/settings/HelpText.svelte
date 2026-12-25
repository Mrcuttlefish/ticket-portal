<script>
	/** Help written in lib/docs/settings.js: text in `backticks` is shown as code. Never rendered as HTML. */
	import { splitCode } from '$lib/docs/settings';

	/** @type {{ text: string }} */
	let { text } = $props();
</script>

{#each splitCode(text) as part}{#if part.code}<code
			class="rounded bg-gray-100 px-1 py-0.5 font-mono text-[0.9em] text-gray-700 dark:bg-slate-800 dark:text-slate-200"
			>{part.text}</code
		>{:else}{part.text}{/if}{/each}
