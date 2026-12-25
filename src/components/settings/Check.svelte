<script>
	/** An on/off setting. The name and help come from lib/docs/settings.js. */
	import { DOCS } from '$lib/docs/settings';
	import SettingHelp from './SettingHelp.svelte';

	/** @type {{ name: string, checked: boolean, disabled?: boolean }} */
	let { name, checked = $bindable(false), disabled = false } = $props();

	const [page, field] = name.split('.');
	const doc = DOCS[page][field];
	const helpId = `help-${field}`;
	// not just the field's name: sections use IDs like `claiming` too
	const inputId = `input-${field}`;
</script>

<div id="setting-{field}" class="flex scroll-mt-4 items-start gap-3 rounded-md">
	<input
		type="checkbox"
		id={inputId}
		class="form-checkbox m-0 mt-0.5"
		aria-describedby={helpId}
		{disabled}
		bind:checked
	/>
	<div>
		<label for={inputId} class="cursor-pointer font-medium">{doc.label}</label>
		<SettingHelp {doc} id={helpId} />
	</div>
</div>
