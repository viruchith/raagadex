<script lang="ts">
	import { FILM_DECADES } from '$lib/data/decades';

	let {
		value = $bindable(''),
		label = 'Decade',
		required = false
	}: {
		value?: string;
		label?: string;
		required?: boolean;
	} = $props();

	const listId = $derived(`film-decades-${label.replace(/\W+/g, '-').toLowerCase()}`);
</script>

<div>
	<p class="label-caps mb-1 pl-1">{label}{required ? ' *' : ''}</p>
	<input
		class="glass-input"
		list={listId}
		bind:value
		placeholder={required ? 'Type or pick (e.g. 1990s)' : 'Optional — type or pick'}
		autocomplete="off"
	/>
	<datalist id={listId}>
		{#each FILM_DECADES as d (d)}
			<option value={d}></option>
		{/each}
	</datalist>
</div>
