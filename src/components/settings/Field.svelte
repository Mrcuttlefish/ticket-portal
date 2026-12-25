<script>
	/**
	 * One setting: its name, its control (the children) and what it does. The name and help come from
	 * lib/docs/settings.js, so they're the same here, on the Help page and in the change history.
	 */
	import { DOCS } from '$lib/docs/settings';
	import Required from '$components/Required.svelte';
	import SettingHelp from './SettingHelp.svelte';

	/**
	 * `name` is `page.field`, e.g. `general.staleAfter`. Use `group` when the children are more than one control
	 * (they need their own labels then).
	 * @type {{ name: string, required?: boolean, group?: boolean, children?: import('svelte').Snippet }}
	 */
	let { name, required = false, group = false, children } = $props();

	const [page, field] = name.split('.');
	const doc = DOCS[page][field];
	const helpId = `help-${field}`;

	// link the control to its help for screen readers
	const describe = (node) => {
		node.querySelector('input, select, textarea')?.setAttribute('aria-describedby', helpId);
	};
</script>

<div id="setting-{field}" class="scroll-mt-4 rounded-md" use:describe>
	{#if group}
		<div role="group" aria-label={doc.label}>
			<p class="font-medium">
				{doc.label}
				{#if required}<Required />{/if}
			</p>
			{@render children?.()}
		</div>
	{:else}
		<label class="font-medium">
			{doc.label}
			{#if required}<Required />{/if}
			{@render children?.()}
		</label>
	{/if}
	<SettingHelp {doc} id={helpId} />
</div>
