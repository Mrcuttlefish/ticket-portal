<script>
	/** The title and one-line explanation at the top of a settings page. */
	/** @type {{ title: string, help?: string, back?: { href: string, label: string }, children?: import('svelte').Snippet, actions?: import('svelte').Snippet }} */
	let { title, help = '', back, children, actions } = $props();
</script>

<header class="mb-6">
	{#if back}
		<a href={back.href} class="text-sm text-gray-500 hover:text-blurple dark:text-slate-400"
			><i class="fa-solid fa-arrow-left"></i> {back.label}</a
		>
	{/if}
	<div class="flex flex-wrap items-center justify-between gap-3">
		<h1 class="break-words text-3xl font-bold">{title}</h1>
		{@render actions?.()}
	</div>
	<p class="text-gray-500 dark:text-slate-400">
		{@render children?.()}
		{#if help}
			<a href={help} class="text-blurple hover:underline">Help</a>
		{/if}
	</p>
</header>
