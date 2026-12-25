<script>
	import Hint from './Hint.svelte';
	import { PERMISSIONS } from '$lib/util/permissions';

	/**
	 * Which roles can use the dashboard, and what each one can do: `[{ id, permissions }]`.
	 * `disabled` shows them read-only (only Manage Server can change them).
	 * @type {{ roles: any[], value: { id: string, permissions: string[] }[], disabled?: boolean, onmodified?: () => void }}
	 */
	let { roles, value = $bindable([]), disabled = false, onmodified = () => {} } = $props();

	const MAX = 25;
	const roleOf = (id) => roles.find((role) => role.id === id);
	const available = $derived(roles.filter((role) => !value.some(({ id }) => id === role.id)));

	const add = (event) => {
		const id = event.currentTarget.value;
		if (id) value.push({ id, permissions: [] });
		event.currentTarget.value = '';
	};
	const remove = (index) => {
		value.splice(index, 1);
		onmodified();
	};
</script>

<div class="flex flex-col gap-4">
	{#each value as entry, i (entry.id)}
		{@const name = roleOf(entry.id)?.name ?? 'Deleted role'}
		<fieldset class="rounded-lg border border-gray-200 p-4 dark:border-slate-600" {disabled}>
			<legend class="sr-only">What {name} can do</legend>
			<div class="mb-3 flex items-center justify-between gap-4">
				<p class="font-semibold" style={roleOf(entry.id)?._style}>@{name}</p>
				{#if !disabled}
					<button
						type="button"
						class="shrink-0 text-sm text-red-500 hover:underline"
						aria-label="Remove {name}"
						onclick={() => remove(i)}
					>
						Remove
					</button>
				{/if}
			</div>
			<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
				{#each PERMISSIONS as permission (permission.id)}
					<label class="flex items-start gap-3 font-medium">
						<input
							type="checkbox"
							class="form-checkbox mt-1 disabled:opacity-60"
							value={permission.id}
							bind:group={entry.permissions}
						/>
						<span>
							{permission.label}
							<Hint>{permission.hint}</Hint>
						</span>
					</label>
				{/each}
			</div>
			{#if entry.permissions.length === 0}
				<p class="mt-3 text-sm text-orange-600 dark:text-orange-400">
					Tick at least one thing this role can do.
				</p>
			{/if}
		</fieldset>
	{:else}
		<p class="text-gray-500 dark:text-slate-400">
			No roles yet, so only members with Manage Server can use the dashboard.
		</p>
	{/each}

	{#if disabled}
		<Hint>Only members with Manage Server can change this.</Hint>
	{:else}
		{#if value.length < MAX}
			<label class="font-medium">
				Add a role
				<select class="input form-multiselect font-normal" onchange={add}>
					<option value="">Choose a role…</option>
					{#each available as role (role.id)}
						<option value={role.id} style={role._style}>
							{role.unicodeEmoji || ''}
							{role.name}
						</option>
					{/each}
				</select>
			</label>
		{/if}
		<Hint>
			Members with several of these roles can do everything any of them allows. Whatever you tick,
			only Manage Server can read tickets and statistics here, choose staff and ping roles, set
			where transcripts, logs and webhook events go, delete a category that has tickets, reset the
			server or change this list. Only the server's owner can export or import.
		</Hint>
	{/if}
</div>
