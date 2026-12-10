<!-- Botón de editar reutilizable: icono de lápiz (SVG inline). En desktop (sm y mayores) muestra icono + texto; en mobile solo el icono. Recibe `onclick` y opcionalmente `label`. -->
<script lang="ts">
	let { onclick, label = 'Editar' }: { onclick: () => unknown; label?: string } = $props();
</script>

<button
	type="button"
	class="inline-flex items-center gap-1 rounded border px-3 py-1"
	aria-label={label}
	title={label}
	{onclick}
>
	<svg
		xmlns="http://www.w3.org/2000/svg"
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		stroke-width="2"
		stroke-linecap="round"
		stroke-linejoin="round"
		class="h-4 w-4"
		aria-hidden="true"
	>
		<path d="M12 20h9" />
		<path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" />
	</svg>
	<span class="hidden sm:inline">{label}</span>
</button>
