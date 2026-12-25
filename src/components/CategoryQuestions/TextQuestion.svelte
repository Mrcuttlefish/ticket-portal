<script>
	let { question = $bindable() } = $props();
	import Required from '../Required.svelte';
	import Hint from '../settings/Hint.svelte';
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
		Maximum length
		<input
			type="number"
			class="input form-input text-sm"
			required
			min="1"
			max="1000"
			bind:value={question.maxLength}
		/>
		<Hint>The most characters members can write. 1000 at most.</Hint>
	</label>
</div>
<div>
	<label class="font-medium">
		Minimum length
		<input
			type="number"
			class="input form-input text-sm"
			required
			min="0"
			max="1000"
			bind:value={question.minLength}
		/>
		<Hint>The fewest characters members must write. 0 means any length.</Hint>
	</label>
</div>
<div>
	<label class="font-medium">
		Placeholder
		<input
			type="text"
			class="input form-input text-sm"
			maxlength="100"
			bind:value={question.placeholder}
		/>
		<Hint>Example text shown in the empty box. It disappears when members start writing.</Hint>
	</label>
</div>
<div>
	<label for="required-{question.id}" class="font-medium">
		Required
		<input
			type="checkbox"
			id="required-{question.id}"
			class="form-checkbox"
			bind:checked={question.required}
		/>
		<Hint>When off, members can skip this question.</Hint>
	</label>
</div>
<div>
	<label class="font-medium">
		Size of the box
		<select class="input form-multiselect" required bind:value={question.style}>
			<option value={1} class="p-1">
				<!-- <i class="fa-solid fa-hashtag text-gray-500 dark:text-slate-400" /> -->
				Short (single-line)
			</option>
			<option value={2} class="p-1">
				<!-- <i class="fa-solid fa-hashtag text-gray-500 dark:text-slate-400" /> -->
				Long (multi-line)
			</option>
		</select>
	</label>
</div>
<div>
	<label class="font-medium">
		Already filled in with
		<textarea class="input form-input text-sm" maxlength="1000" bind:value={question.value}
		></textarea>
		<Hint>Text that is already in the box. Members can change it.</Hint>
	</label>
</div>
