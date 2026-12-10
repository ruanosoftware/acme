<!-- Botón de borrar reutilizable: icono de papelera (SVG inline). En desktop (sm y mayores) muestra icono + texto; en mobile solo el icono. Recibe `onclick` y opcionalmente `label`. -->
<script lang="ts">
	let { onclick, label = 'Borrar' }: { onclick: () => unknown; label?: string } = $props();
</script>

<button
	type="button"
	class="inline-flex items-center gap-1 rounded border px-3 py-1 text-red-600"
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
		<path d="M3 6h18" />
		<path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
		<path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
		<path d="M10 11v6" />
		<path d="M14 11v6" />
	</svg>
	<span class="hidden sm:inline">{label}</span>
</button>
