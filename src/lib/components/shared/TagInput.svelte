<!-- Input de etiquetas como pills: `tags` (bindable) es la lista; Enter, coma o salir del campo agregan; ✕ o Backspace con el campo vacío quitan.
Cada etiqueta se normaliza al agregar (sin espacios en los extremos, MAYÚSCULAS, sin vacías ni duplicadas). -->
<script lang="ts">
	let {
		tags = $bindable([]),
		label = 'Etiquetas',
		placeholder = 'Escribe y presiona Enter'
	}: { tags?: string[]; label?: string; placeholder?: string } = $props();

	let text = $state('');

	function add(raw: string) {
		const tag = raw.trim().toUpperCase();
		if (tag && !tags.includes(tag)) tags.push(tag);
	}

	function commit() {
		add(text);
		text = '';
	}

	function onkeydown(e: KeyboardEvent) {
		if (e.key === 'Enter' || e.key === ',') {
			e.preventDefault(); // Enter no debe enviar el formulario
			commit();
		} else if (e.key === 'Backspace' && !text) {
			tags.pop();
		}
	}

	// Al pegar "a, b, c" se agregan todas de una vez.
	function onpaste(e: ClipboardEvent) {
		const pasted = e.clipboardData?.getData('text') ?? '';
		if (!pasted.includes(',')) return;
		e.preventDefault();
		pasted.split(',').forEach(add);
	}
</script>

<div class="px-4 py-2">
	<span class="mb-1 block text-xs opacity-60">{label}</span>
	<div class="flex flex-wrap items-center gap-2">
		{#each tags as tag (tag)}
			<span
				class="inline-flex items-center gap-1 rounded-full bg-secondary-50 px-3 py-1 text-sm text-secondary-700"
			>
				{tag}
				<button
					type="button"
					aria-label={`Quitar ${tag}`}
					class="leading-none"
					onclick={() => (tags = tags.filter((t) => t !== tag))}
				>
					✕
				</button>
			</span>
		{/each}
		<input
			type="text"
			class="min-w-32 flex-1 bg-transparent py-1 outline-none"
			{placeholder}
			bind:value={text}
			{onkeydown}
			{onpaste}
			onblur={commit}
		/>
	</div>
</div>
