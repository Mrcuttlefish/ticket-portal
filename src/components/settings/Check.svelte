<script>
	/** An on/off setting. The name and help come from lib/docs/settings.js. */
	import { DOCS } from '$lib/docs/settings';
	import SettingHelp from './SettingHelp.svelte';

	/** @type {{ name: string, checked: boolean, disabled?: boolean }} */
	let { name, checked = $bindable(false), disabled = false } = $props();

	const [page, field] = name.split('.');
	const doc = DOCS[page][field];
	const helpId = `help-${field}`;
</script>

<div id="setting-{field}" class="flex scroll-mt-4 items-start gap-3 rounded-md">
	<input
		type="checkbox"
		id={field}
		class="form-checkbox m-0 mt-0.5"
		aria-describedby={helpId}
		{disabled}
		bind:checked
	/>
	<div>
		<label for={field} class="cursor-pointer font-medium">{doc.label}</label>
		<SettingHelp {doc} id={helpId} />
	</div>
</div>
