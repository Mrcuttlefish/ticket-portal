<script>
	/** Links to the sections of a settings page. Shown beside the form on wide screens. */
	import { reveal } from '$lib/util/reveal';

	/** @type {{ sections: { id: string, title: string, icon: string }[] }} */
	let { sections } = $props();
</script>

<nav aria-label="On this page" class="hidden lg:block">
	<ul class="sticky top-4 flex flex-col gap-0.5">
		{#each sections as section (section.id)}
			<li>
				<a
					href="#{section.id}"
					class="flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium text-gray-600 transition hover:bg-white dark:text-slate-300 dark:hover:bg-slate-700"
					onclick={(event) => {
						event.preventDefault();
						reveal(section.id);
					}}
				>
					<i class="{section.icon} w-5 shrink-0 text-center text-gray-500 dark:text-slate-400"></i>
					{section.title}
				</a>
			</li>
		{/each}
	</ul>
</nav>
