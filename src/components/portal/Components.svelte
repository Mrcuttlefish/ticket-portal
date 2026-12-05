<script>
	/**
	 * Read-only view of a message's components, as the bot's archive API returns them (normalised): layout
	 * components (Components V2, e.g. the opening message) and buttons/menus. Nothing here is interactive.
	 */
	import Self from './Components.svelte';
	import { renderMarkdown, safeHref } from '$lib/util/markdown';
	import { hexColour, resolveMentions, resolveMedia } from '$lib/api/tickets';

	/** @type {{ items: any[], refs?: any, attachments?: any[] }} */
	let { items = [], refs = {}, attachments = [] } = $props();

	const md = (text) => renderMarkdown(resolveMentions(text, refs), [], { images: false });
	const media = (url) => safeHref(resolveMedia(url, attachments) ?? '');
	const fileName = (url) => String(url ?? '').replace(/^attachment:\/\//, '');
	const buttonStyles = {
		1: 'bg-blurple text-white',
		3: 'bg-green-600 text-white',
		4: 'bg-red-500 text-white'
	};
</script>

{#snippet button(b)}
	{@const cls = `inline-flex items-center gap-1.5 rounded px-3 py-1 text-sm font-medium ${
		buttonStyles[b.style] ?? 'bg-gray-200 text-gray-800 dark:bg-slate-600 dark:text-slate-100'
	} ${b.disabled ? 'opacity-50' : ''}`}
	{#if b.url && safeHref(b.url)}
		<a href={safeHref(b.url)} target="_blank" rel="noopener noreferrer" class={cls}>
			{#if b.emoji?.name && !b.emoji.id}<span aria-hidden="true">{b.emoji.name}</span>{/if}
			{b.label ?? ''}
			<i class="fa-solid fa-arrow-up-right-from-square text-xs"></i>
		</a>
	{:else}
		<span class={cls} data-testid="component-button">
			{#if b.emoji?.id}
				<img
					src={`https://cdn.discordapp.com/emojis/${b.emoji.id}.${b.emoji.animated ? 'gif' : 'png'}?size=32`}
					alt={b.emoji.name ? `:${b.emoji.name}:` : ''}
					class="h-4 w-4"
				/>
			{:else if b.emoji?.name}
				<span aria-hidden="true">{b.emoji.name}</span>
			{/if}
			{b.label ?? ''}
		</span>
	{/if}
{/snippet}

{#each items as item}
	{#if item.type === 'text'}
		<div class="prose prose-sm max-w-none break-words dark:prose-invert prose-p:my-0">
			<!-- eslint-disable-next-line svelte/no-at-html-tags -- sanitised by renderMarkdown -->
			{@html md(item.content)}
		</div>
	{:else if item.type === 'container'}
		<div
			class="mt-1 flex max-w-xl flex-col gap-2 rounded-lg border-l-4 bg-gray-100 p-3 dark:bg-slate-800"
			style="border-color: {hexColour(item.accentColor, 'transparent')}"
			data-testid="component-container"
		>
			<Self items={item.items} {refs} {attachments} />
		</div>
	{:else if item.type === 'section'}
		<div class="flex items-start gap-3">
			<div class="flex min-w-0 grow flex-col gap-1">
				<Self items={item.items} {refs} {attachments} />
			</div>
			{#if item.accessory?.type === 'thumbnail' && media(item.accessory.url)}
				<img
					src={media(item.accessory.url)}
					alt={item.accessory.description ?? ''}
					class="h-16 w-16 shrink-0 rounded object-cover"
					loading="lazy"
				/>
			{:else if item.accessory?.type === 'button'}
				<div class="shrink-0">{@render button(item.accessory)}</div>
			{/if}
		</div>
	{:else if item.type === 'separator'}
		{#if item.divider}
			<hr
				class="border-gray-300 dark:border-slate-600 {item.spacing === 'large' ? 'my-3' : 'my-1'}"
			/>
		{:else}
			<div class={item.spacing === 'large' ? 'h-4' : 'h-1'}></div>
		{/if}
	{:else if item.type === 'gallery'}
		<div class="flex flex-wrap gap-2">
			{#each item.items as m}
				{#if media(m.url)}
					<img
						src={media(m.url)}
						alt={m.description ?? ''}
						class="max-h-48 max-w-xs rounded"
						loading="lazy"
					/>
				{/if}
			{/each}
		</div>
	{:else if item.type === 'thumbnail' && media(item.url)}
		<img src={media(item.url)} alt={item.description ?? ''} class="h-16 w-16 rounded" />
	{:else if item.type === 'file'}
		<div class="flex items-center gap-2 text-sm">
			<i class="fa-solid fa-file text-gray-500 dark:text-slate-400"></i>
			{fileName(item.url)}
		</div>
	{:else if item.type === 'row'}
		<div class="mt-1 flex flex-wrap gap-2">
			{#each item.items as c}
				{#if c.type === 'button'}
					{@render button(c)}
				{:else if c.type === 'select'}
					<span
						class="inline-flex min-w-48 items-center justify-between gap-4 rounded border border-gray-300 bg-gray-100 px-3 py-1 text-sm text-gray-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-400"
						title={c.options?.join(', ')}
					>
						{c.placeholder ?? 'Make a selection'}
						<i class="fa-solid fa-chevron-down text-xs"></i>
					</span>
				{/if}
			{/each}
		</div>
	{/if}
{/each}
