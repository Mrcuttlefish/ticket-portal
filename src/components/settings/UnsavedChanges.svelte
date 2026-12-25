<script>
	/** Asks before leaving a page with unsaved changes. */
	import { beforeNavigate } from '$app/navigation';

	/** @type {{ modified: boolean }} */
	let { modified } = $props();

	beforeNavigate((navigation) => {
		// closing the tab or leaving the site is handled below
		if (navigation.willUnload) return;
		if (modified && !confirm('You have unsaved changes; are you sure you want to leave?')) {
			navigation.cancel();
		}
	});
</script>

<svelte:window
	onbeforeunload={(event) => {
		if (modified) event.preventDefault();
	}}
/>
