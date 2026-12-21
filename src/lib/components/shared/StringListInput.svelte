<!-- Componente reutilizable: edita una lista ordenada de textos (`values`, bindable), un input por valor, con botones para agregar y quitar.
No normaliza mientras se escribe (permite filas vacías); quien guarda debe normalizar (por ejemplo, recortar y descartar vacíos). -->
<script lang="ts">
	let {
		values = $bindable([]),
		label = 'Campos',
		addLabel = 'Agregar campo'
	}: { values?: string[]; label?: string; addLabel?: string } = $props();
</script>

<div class="space-y-2 px-4 py-2">
	<span class="block text-xs opacity-60">{label}</span>
	{#each values, i (i)}
		<div class="flex items-center gap-2">
			<span class="w-6 shrink-0 text-right text-xs opacity-60">{i}</span>
			<input
				type="text"
				class="min-w-0 flex-1 rounded border border-border bg-transparent px-2 py-1"
				aria-label={`${label} ${i}`}
				bind:value={values[i]}
			/>
			<button
				type="button"
				class="text-sm text-danger"
				aria-label={`Quitar ${label} ${i}`}
				onclick={() => values.splice(i, 1)}
			>
				✕
			</button>
		</div>
	{/each}
	<button type="button" class="text-sm text-secondary-500" onclick={() => values.push('')}>
		+ {addLabel}
	</button>
</div>
