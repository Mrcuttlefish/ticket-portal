<script>
	/**
	 * A titled group of settings. `advanced` sections start closed, so the page shows the settings most servers need
	 * first; links to them (and to settings inside them) open them, see lib/util/reveal.js.
	 */
	/** @type {{ title: string, description?: string, icon?: string, id?: string, advanced?: boolean, open?: boolean, children?: import('svelte').Snippet }} */
	let {
		title,
		description = '',
		icon = '',
		id,
		advanced = false,
		open = $bindable(false),
		children
	} = $props();
</script>

{#snippet heading()}
	<h2 id="{id}-title" class="text-xl font-bold">
		{#if icon}<i class="{icon} mr-1 w-6 text-center text-blurple"></i>{/if}
		{title}
	</h2>
	{#if description}
		<p class="text-sm text-gray-500 dark:text-slate-400">{description}</p>
	{/if}
{/snippet}

{#if advanced}
	<details
		{id}
		bind:open
		class="group/section scroll-mt-4 rounded-xl bg-white shadow-sm dark:bg-slate-700"
	>
		<summary
			class="flex cursor-pointer select-none list-none items-center justify-between gap-4 rounded-xl p-5 [&::-webkit-details-marker]:hidden"
		>
			<div>{@render heading()}</div>
			<i
				class="fa-solid fa-chevron-down text-gray-500 transition group-open/section:rotate-180 dark:text-slate-400"
			></i>
		</summary>
		<div class="flex flex-col gap-6 px-5 pb-5">
			{@render children?.()}
		</div>
	</details>
{:else}
	<section
		{id}
		class="scroll-mt-4 rounded-xl bg-white p-5 shadow-sm dark:bg-slate-700"
		aria-labelledby="{id}-title"
	>
		<header class="mb-4">{@render heading()}</header>
		<div class="flex flex-col gap-6">
			{@render children?.()}
		</div>
	</section>
{/if}
