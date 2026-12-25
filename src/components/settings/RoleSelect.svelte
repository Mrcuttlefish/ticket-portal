<script>
	/**
	 * A multi-select of server roles (or channels, with `prefix="#"`). `roles` should already exclude @everyone and
	 * carry `_style`. A click adds or removes one role: the browser's own behaviour, where a click without Ctrl
	 * clears every other choice, made it easy to lose roles by accident. What's chosen is also listed underneath.
	 */
	/** @type {{ roles: any[], value: string[], label?: string, size?: string, exclude?: string[], disabled?: boolean, required?: boolean, prefix?: string }} */
	let {
		roles,
		value = $bindable([]),
		label = 'Roles',
		size = 'h-32',
		exclude = [],
		disabled = false,
		required = false,
		prefix = ''
	} = $props();

	const options = $derived(roles.filter((r) => !exclude.includes(r.id)));
	const chosen = $derived(options.filter((r) => value?.includes(r.id)));

	/** @param {MouseEvent} event */
	function toggle(event) {
		const option = event.target;
		if (disabled || event.button !== 0 || !(option instanceof HTMLOptionElement)) return;
		event.preventDefault();
		const select = event.currentTarget;
		const { scrollTop } = select;
		option.selected = !option.selected;
		select.dispatchEvent(new Event('change', { bubbles: true }));
		select.focus({ preventScroll: true });
		// browsers scroll the list to the first choice
		requestAnimationFrame(() => (select.scrollTop = scrollTop));
	}
</script>

<select
	multiple
	aria-label={label}
	{disabled}
	{required}
	class="input form-multiselect {size} font-normal disabled:opacity-60"
	onmousedown={toggle}
	bind:value
>
	{#each options as role (role.id)}
		<option
			value={role.id}
			class="m-1 cursor-pointer rounded p-1"
			style={value?.includes(role.id) ? '' : role._style}
		>
			{role.unicodeEmoji || ''}
			{prefix}{role.name}
		</option>
	{/each}
</select>
{#if chosen.length > 0}
	<ul class="flex flex-wrap gap-1.5" aria-label="{label}: chosen">
		{#each chosen as role (role.id)}
			<li
				class="flex items-center gap-1.5 rounded-full bg-blurple/10 px-2.5 py-0.5 text-sm font-medium dark:bg-blurple/30"
			>
				{prefix}{role.name}
				{#if !disabled}
					<button
						type="button"
						class="text-gray-500 hover:text-red-500 dark:text-slate-400"
						aria-label="Remove {role.name} from {label}"
						onclick={() => (value = value.filter((id) => id !== role.id))}
					>
						<i class="fa-solid fa-xmark"></i>
					</button>
				{/if}
			</li>
		{/each}
	</ul>
{:else}
	<p class="text-sm font-normal text-gray-500 dark:text-slate-400">
		None chosen{disabled ? '' : '. Click one to add it, click again to remove it'}.
	</p>
{/if}
