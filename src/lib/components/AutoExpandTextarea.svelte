<script lang="ts">
	let {
		value = $bindable(''),
		placeholder = '',
		rows = 3,
		class: className = ''
	}: {
		value?: string;
		placeholder?: string;
		rows?: number;
		class?: string;
	} = $props();

	let el = $state<HTMLTextAreaElement | null>(null);

	function resize() {
		const t = el;
		if (!t) return;
		t.style.height = 'auto';
		t.style.height = `${Math.max(t.scrollHeight, (rows || 3) * 24)}px`;
	}

	$effect(() => {
		value;
		queueMicrotask(resize);
	});
</script>

<textarea
	bind:this={el}
	class="glass-input min-h-[80px] rounded-2xl {className}"
	{placeholder}
	{rows}
	bind:value
	oninput={resize}
></textarea>
