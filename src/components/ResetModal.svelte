<script>
	import { page } from '$app/stores';
	import ExportButton from './ExportButton.svelte';
	import { canManageData } from '$lib/util/export';
	import { fly } from 'svelte/transition';
	import { onBeforeClose } from 'svelte-modals';

	let { isOpen, close, guild } = $props();

	let allowClose = $state(true);
	onBeforeClose(() => allowClose);

	let loading = $state(false);
	let typed = $state('');
	let error = $state('');

	async function reset() {
		if (typed.trim() !== guild.name.trim()) return;
		error = '';
		loading = true;
		const response = await fetch(`/api/admin/guilds/${$page.params.guild}`, {
			method: 'DELETE'
		}).catch(() => null);
		if (!response?.ok) {
			loading = false;
			error = "The server couldn't be reset. Nothing was deleted.";
			return;
		}
		window.location = window.location;
	}
</script>

{#if isOpen}
	<div
		role="dialog"
		class="modal mx-auto my-4 max-w-lg sm:my-12 md:my-24 lg:my-32"
		transition:fly|global={{ y: 50 }}
	>
		<div
			class="pointer-events-auto max-h-full w-full overflow-y-auto rounded-xl bg-white p-4 text-slate-800 shadow-sm dark:bg-slate-700 dark:text-slate-300"
		>
			<div class="m-2 flex flex-col gap-6 sm:m-4">
				<div class="text-center">
					<h2 class="text-2xl font-bold">Reset</h2>
					<p class="mt-1">
						This deletes all settings, categories, tags and tickets in
						<span class="font-semibold">{guild.name}</span>, including saved messages. It can't be
						undone.
					</p>
					<p class="mt-2 text-sm">
						Who anonymous people were is still stored privately, in case it's needed for safety or
						legal reasons.
					</p>
				</div>

				{#if canManageData(guild, $page.data.user)}
					<ExportButton
						class="rounded-xl bg-red-500 p-4 px-8 font-medium text-white duration-300 hover:bg-red-500/25 hover:text-red-500"
					>
						<div class="flex items-center gap-8">
							<i class="fa-solid fa-triangle-exclamation text-5xl"></i>
							<div>
								<p class="text-lg font-bold">Do you want to export a backup first?</p>
							</div>
						</div>
					</ExportButton>
				{/if}
				<label class="font-medium">
					Type the server's name to confirm
					<input
						type="text"
						class="input form-input"
						autocomplete="off"
						placeholder={guild.name}
						bind:value={typed}
					/>
				</label>
				{#if error}<p role="alert" class="text-red-600 dark:text-red-400">{error}</p>{/if}
				<div class="text-center">
					<button
						type="button"
						disabled={loading || typed.trim() !== guild.name.trim()}
						class="rounded-lg bg-red-500 p-2 px-5 font-semibold text-white duration-300 hover:bg-red-500/25 hover:text-red-500 disabled:cursor-not-allowed disabled:bg-red-500/25"
						onclick={reset}
					>
						{#if loading}
							<i class="fa-solid fa-spinner animate-spin"></i>
						{:else}
							<i class="fa-solid fa-trash"></i>
						{/if}
						Reset this server
					</button>
				</div>
				<div class="flex justify-center gap-8">
					<button
						class="rounded-lg p-2 px-5 font-semibold transition duration-300 hover:text-black dark:hover:text-white"
						onclick={() => close()}
					>
						Cancel
					</button>
				</div>
			</div>
		</div>
	</div>
{/if}
