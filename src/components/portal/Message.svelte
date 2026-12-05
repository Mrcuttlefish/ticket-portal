<script>
	import Components from './Components.svelte';
	import { renderMarkdown, safeHref } from '$lib/util/markdown';
	import {
		avatarUrl,
		defaultAvatar,
		displayName,
		formatBytes,
		hexColour,
		resolveMentions
	} from '$lib/api/tickets';

	/** @type {{ message: any, refs?: any, grouped?: boolean }} */
	let { message, refs = {}, grouped = false } = $props();

	const time = new Intl.DateTimeFormat('default', { timeStyle: 'short' });
	const full = new Intl.DateTimeFormat('default', { dateStyle: 'full', timeStyle: 'long' });
	const short = new Intl.DateTimeFormat('default', { dateStyle: 'medium', timeStyle: 'short' });

	const avatar = $derived(avatarUrl(message.author));
	// a server avatar hash doesn't work on the user avatar URL
	const avatarFailed = (e) => {
		const fallback = defaultAvatar(message.author?.id);
		if (e.currentTarget.src !== fallback) e.currentTarget.src = fallback;
	};
	const html = $derived(
		renderMarkdown(resolveMentions(message.content, refs).replace(/\n/g, '  \n'), [], {
			images: false
		})
	);
	const isImage = (a) => /^image\//.test(a.contentType ?? '') && !a.expired && safeHref(a.url);
</script>

<article
	class="group flex gap-3 px-4 {grouped
		? 'py-0.5'
		: 'mt-3 py-1'} hover:bg-gray-100 dark:hover:bg-slate-800/60"
	class:opacity-60={message.deleted}
	aria-label="Message from {displayName(message.author)}"
	data-message-id={message.id}
>
	<div class="w-10 shrink-0">
		{#if !grouped}
			<img
				src={avatar}
				alt=""
				class="h-10 w-10 rounded-full bg-gray-200 dark:bg-slate-600"
				loading="lazy"
				onerror={avatarFailed}
			/>
		{:else}
			<time
				datetime={message.createdAt}
				class="invisible block pt-1 text-right text-[10px] text-gray-500 group-hover:visible dark:text-slate-400"
				>{time.format(new Date(message.createdAt))}</time
			>
		{/if}
	</div>
	<div class="min-w-0 grow">
		{#if !grouped}
			<p class="flex flex-wrap items-baseline gap-x-2">
				<span
					class="font-semibold"
					style={message.author?.roleColour ? `color: ${message.author.roleColour}` : ''}
					>{displayName(message.author)}</span
				>
				{#if message.author?.bot}
					<span class="rounded bg-blurple px-1 text-[10px] font-bold uppercase text-white">Bot</span
					>
				{/if}
				{#if message.viaWeb}
					<span
						class="rounded bg-gray-200 px-1 text-[10px] font-semibold uppercase dark:bg-slate-600"
						>Web</span
					>
				{/if}
				<time
					datetime={message.createdAt}
					title={full.format(new Date(message.createdAt))}
					class="text-xs text-gray-500 dark:text-slate-400"
					>{short.format(new Date(message.createdAt))}</time
				>
			</p>
		{/if}
		{#if message.content}
			<div class="prose prose-sm max-w-none break-words dark:prose-invert prose-p:my-0">
				<!-- eslint-disable-next-line svelte/no-at-html-tags -- sanitised by renderMarkdown -->
				{@html html}
			</div>
		{/if}
		{#if message.editedAt}
			<span
				class="text-[10px] text-gray-500 dark:text-slate-400"
				title={full.format(new Date(message.editedAt))}>(edited)</span
			>
		{/if}
		{#if message.deleted}
			<span class="text-[10px] font-semibold text-red-500">(deleted)</span>
		{/if}
		{#each message.embeds ?? [] as embed}
			<div
				class="mt-1 flex max-w-xl gap-3 rounded-lg border-l-4 bg-gray-100 p-3 dark:bg-slate-800"
				style="border-color: {hexColour(embed.color)}"
				data-testid="embed"
			>
				<div class="flex min-w-0 grow flex-col gap-1">
					{#if embed.author?.name}
						<p class="flex items-center gap-2 text-sm font-semibold">
							{#if safeHref(embed.author.iconURL ?? '')}
								<img src={safeHref(embed.author.iconURL)} alt="" class="h-6 w-6 rounded-full" />
							{/if}
							{embed.author.name}
						</p>
					{/if}
					{#if embed.title}
						{#if embed.url && safeHref(embed.url)}
							<a
								href={safeHref(embed.url)}
								target="_blank"
								rel="noopener noreferrer"
								class="font-semibold text-blurple hover:underline">{embed.title}</a
							>
						{:else}
							<p class="font-semibold">{embed.title}</p>
						{/if}
					{/if}
					{#if embed.description}
						<div class="prose prose-sm max-w-none break-words dark:prose-invert prose-p:my-0">
							<!-- eslint-disable-next-line svelte/no-at-html-tags -- sanitised by renderMarkdown -->
							{@html renderMarkdown(resolveMentions(embed.description, refs), [], {
								images: false
							})}
						</div>
					{/if}
					{#if embed.fields?.length}
						<div class="mt-1 grid grid-cols-1 gap-2 sm:grid-cols-3">
							{#each embed.fields as field}
								<div class={field.inline ? '' : 'sm:col-span-3'}>
									<p class="text-sm font-semibold">{field.name}</p>
									<div class="prose prose-sm max-w-none break-words dark:prose-invert prose-p:my-0">
										<!-- eslint-disable-next-line svelte/no-at-html-tags -- sanitised by renderMarkdown -->
										{@html renderMarkdown(resolveMentions(field.value, refs), [], {
											images: false
										})}
									</div>
								</div>
							{/each}
						</div>
					{/if}
					{#if embed.image && safeHref(embed.image)}
						<img
							src={safeHref(embed.image)}
							alt=""
							class="mt-2 max-h-64 max-w-full rounded"
							loading="lazy"
						/>
					{/if}
					{#if embed.footer?.text}
						<p class="mt-1 flex items-center gap-2 text-xs text-gray-500 dark:text-slate-400">
							{#if safeHref(embed.footer.iconURL ?? '')}
								<img src={safeHref(embed.footer.iconURL)} alt="" class="h-4 w-4 rounded-full" />
							{/if}
							{embed.footer.text}
						</p>
					{/if}
				</div>
				{#if embed.thumbnail && safeHref(embed.thumbnail)}
					<img
						src={safeHref(embed.thumbnail)}
						alt=""
						class="h-16 w-16 shrink-0 rounded object-cover"
						loading="lazy"
					/>
				{/if}
			</div>
		{/each}
		{#if message.components?.length}
			<div class="mt-1 flex flex-col gap-1" data-testid="components">
				<Components items={message.components} {refs} attachments={message.attachments} />
			</div>
		{/if}
		{#if message.attachments?.length}
			<div class="mt-1 flex flex-wrap gap-2">
				{#each message.attachments as a}
					{#if isImage(a)}
						<a href={safeHref(a.url)} target="_blank" rel="noopener noreferrer">
							<img
								src={safeHref(a.url)}
								alt={a.name}
								class="max-h-64 max-w-xs rounded"
								loading="lazy"
							/>
						</a>
					{:else}
						<div
							class="flex items-center gap-2 rounded border border-gray-200 bg-gray-100 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800"
						>
							<i class="fa-solid fa-file text-gray-500 dark:text-slate-400"></i>
							{#if a.expired || !safeHref(a.url)}
								<span>{a.name}</span>
								<span class="text-xs text-gray-500 dark:text-slate-400">(link expired)</span>
							{:else}
								<a
									href={safeHref(a.url)}
									target="_blank"
									rel="noopener noreferrer"
									class="text-blurple hover:underline">{a.name}</a
								>
							{/if}
							<span class="text-xs text-gray-500 dark:text-slate-400">{formatBytes(a.size)}</span>
						</div>
					{/if}
				{/each}
			</div>
		{/if}
	</div>
</article>
