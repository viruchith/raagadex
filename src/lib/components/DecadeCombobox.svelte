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
</script>

<div>
	<p class="label-caps mb-1 pl-1">{label}{required ? ' *' : ''}</p>
	<select class="glass-input" bind:value>
		<option value="" disabled={required}>Select {label.toLowerCase()}</option>
		{#each FILM_DECADES as d (d)}
			<option value={d}>{d}</option>
		{/each}
	</select>
</div>
