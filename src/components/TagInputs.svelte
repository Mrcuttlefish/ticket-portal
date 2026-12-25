<script>
	import { getContext } from 'svelte';
	import { renderMarkdown } from '$lib/util/markdown';
	import Required from './Required.svelte';
	import Hint from './settings/Hint.svelte';
	/** @type {{tag: any}} */
	let { tag = $bindable() } = $props();
	tag.matchType ??= 'REGEX';
	tag.autoDm ??= false;
	const uid = $derived(tag.id ?? 'new');
</script>

<div>
	<label class="font-medium">
		Name
		<Required />
		<input type="text" class="input form-input" required bind:value={tag.name} />
	</label>
	<Hint>What staff pick after typing /tag, for example "refunds".</Hint>
</div>
<div>
	<label class="font-medium">
		Content
		<Required />
		<textarea class="input form-input h-24" maxlength="4096" required bind:value={tag.content}
		></textarea>
	</label>
	<Hint>
		The answer that is sent. Use **bold** and links like in Discord, and placeholders such as {'{user}'}.
		The Help page lists them all.
	</Hint>
	{#if tag.content}
		<p class="mt-2 text-sm font-semibold">Preview</p>
		<div
			class="prose prose-slate block w-full max-w-none break-words rounded-md bg-slate-100 p-3 text-sm dark:prose-invert prose-a:text-blurple dark:bg-slate-900"
		>
			<!-- eslint-disable-next-line svelte/no-at-html-tags -- sanitised by renderMarkdown -->
			{@html renderMarkdown(tag.content.replace(/\n/g, '\n\n'), [
				[/\{\s*(?:user|author)(?:\.name)?\s*\}/gi, '@' + getContext('user').username]
			])}
		</div>
	{/if}
</div>
<fieldset class="flex flex-col gap-4 rounded-lg border border-gray-200 p-4 dark:border-slate-600">
	<legend class="px-1 font-medium">Send automatically (optional)</legend>
	<div class="grid grid-cols-1 gap-4 sm:grid-cols-[14rem,minmax(0,1fr)]">
		<label class="font-medium">
			Trigger type
			<select class="input form-multiselect" bind:value={tag.matchType}>
				<option value="WILDCARD">Simple (* means anything)</option>
				<option value="REGEX">Advanced (regular expression)</option>
			</select>
		</label>
		<label class="font-medium">
			Trigger
			<input
				type="text"
				class="input form-input"
				maxlength="200"
				placeholder={tag.matchType === 'WILDCARD' ? '*reset*password*' : 'reset.*password'}
				bind:value={tag.regex}
			/>
		</label>
	</div>
	<Hint>
		{#if tag.matchType === 'WILDCARD'}
			The whole message has to match, so put * at both ends. For example *refund* matches any
			message with "refund" in it.
		{:else}
			A regular expression that matches part of a message.
		{/if}
		Leave the trigger empty if only staff should send this tag. Choose where tags reply in General settings,
		under Automatic replies.
	</Hint>
	<div class="flex items-start gap-3">
		<input
			id="autoDm-{uid}"
			type="checkbox"
			class="form-checkbox m-0 mt-0.5"
			bind:checked={tag.autoDm}
		/>
		<div>
			<label for="autoDm-{uid}" class="cursor-pointer font-medium">Send in a DM</label>
			<Hint>
				Send the answer to the member privately instead of replying in the channel. If the member
				doesn't accept DMs, the bot replies in the channel.
			</Hint>
		</div>
	</div>
</fieldset>
