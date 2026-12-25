<script>
	/** A message at the top of a page: something worked, or something needs attention. */
	/** @type {{ kind?: 'success' | 'warning', children?: import('svelte').Snippet }} */
	let { kind = 'success', children } = $props();
</script>

<div
	role="status"
	class="mb-4 flex items-center gap-3 rounded-xl border-2 px-4 py-3 {kind === 'warning'
		? 'border-orange-500/60 bg-orange-400/10 text-orange-700 dark:text-orange-300'
		: 'border-green-500/60 bg-green-500/10 text-green-800 dark:text-green-300'}"
>
	<i class="fa-solid {kind === 'warning' ? 'fa-triangle-exclamation' : 'fa-circle-check'} text-xl"
	></i>
	<div>{@render children?.()}</div>
</div>
