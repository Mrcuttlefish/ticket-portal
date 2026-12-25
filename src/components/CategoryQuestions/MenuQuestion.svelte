<script>
	import { modals } from 'svelte-modals';
	import OptionsModal from './OptionsModal.svelte';
	import Required from '../Required.svelte';
	import Hint from '../settings/Hint.svelte';
	/** @type {{question: any}} */
	let { question = $bindable() } = $props();

	// Discord allows at most 25 choices, and never more than there are options
	$effect(() => {
		const limit = Math.min(25, Math.max(1, question.options?.length ?? 0));
		if (question.maxLength > limit) question.maxLength = limit;
		if (question.minLength > question.maxLength) question.minLength = question.maxLength;
	});
</script>

<div>
	<label class="font-medium">
		Question
		<Required />
		<input
			type="text"
			class="input form-input text-sm"
			required
			maxlength="45"
			bind:value={question.label}
		/>
		<Hint>What members are asked. 45 characters at most.</Hint>
	</label>
</div>
<div>
	<label class="font-medium">
		Most choices
		<input
			type="number"
			class="input form-input text-sm"
			required
			min="1"
			max="25"
			bind:value={question.maxLength}
		/>
		<Hint>The most options a member can pick.</Hint>
	</label>
</div>
<div>
	<label class="font-medium">
		Fewest choices
		<input
			type="number"
			class="input form-input text-sm"
			default="1"
			required
			min="0"
			max="25"
			bind:value={question.minLength}
		/>
		<Hint>The fewest options a member must pick, if the question is required.</Hint>
	</label>
</div>
<div>
	<label class="font-medium">
		Required
		<input type="checkbox" class="form-checkbox" bind:checked={question.required} />
		<Hint>When off, members can skip this question.</Hint>
	</label>
</div>
<div>
	<div class="font-medium">
		Options ({question.options?.length ?? 0}/25)
		<Required />
		<button
			type="button"
			class="rounded-lg px-2 font-medium text-yellow-500 transition duration-300 hover:text-yellow-300 disabled:cursor-not-allowed dark:text-yellow-500 dark:hover:text-yellow-500/50"
			onclick={() => modals.open(OptionsModal, { question })}
		>
			<i class="fa-solid fa-pencil"></i>
			Edit
		</button>
	</div>
	<div>
		<ul class="list-inside list-disc">
			{#each question.options ?? [] as option}
				<li>{option.label}</li>
			{/each}
		</ul>
	</div>
</div>
<div>
	<div>
		<label class="font-medium">
			Placeholder
			<input
				type="text"
				class="input form-input text-sm"
				maxlength="100"
				bind:value={question.placeholder}
			/>
			<Hint>The text shown on the menu before anything is picked.</Hint>
		</label>
	</div>
</div>
