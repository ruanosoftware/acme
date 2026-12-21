<!-- Componente reutilizable: editor de plantilla Liquid con botón "Previsualizar" y su popup de pantalla completa (autocontenido).
Va dentro de un <List> de Konsta (renderiza dos <li>). `value` es bindable; `render` convierte la plantilla en HTML
(por defecto Liquid sin datos; pasa tu propia función para inyectar variables). El HTML se muestra con ArticleFrame (iframe aislado). -->
<script lang="ts">
	import { ListInput, Popup } from 'konsta/svelte';
	import Button from '#lib/components/shared/AppButton.svelte';
	import ArticleFrame from './ArticleFrame.svelte';
	import { render as liquid } from '#lib/shared/liquid.ts';

	let {
		value = $bindable(''),
		label = 'Plantilla',
		render = (template: string) => liquid(template)
	}: { value?: string; label?: string; render?: (template: string) => Promise<string> } = $props();

	// El popup se mueve a <body>: dentro de <Page> quedaba por debajo del header de la página (contextos de apilamiento).
	function portal(node: HTMLElement) {
		document.body.appendChild(node);
		return { destroy: () => node.remove() };
	}

	let preview = $state<{ html: string } | { error: string } | null>(null);

	async function openPreview() {
		try {
			preview = { html: await render(value) };
		} catch (err) {
			preview = { error: err instanceof Error ? err.message : 'Error inesperado' };
		}
	}
</script>

<li class="px-4 pt-2">
	<Button type="button" small tonal onclick={openPreview}>Previsualizar</Button>
</li>
<ListInput {label} type="textarea" inputStyle="height: 60vh" bind:value />

<!-- Popup de pantalla completa (también en escritorio) con la plantilla renderizada. -->
<div use:portal>
	<Popup
		opened={preview !== null}
		class="md:h-screen! md:w-screen! md:rounded-none!"
		onBackdropClick={() => (preview = null)}
	>
		<div class="flex h-full flex-col">
			<header class="flex shrink-0 items-center justify-between border-b border-border px-4 py-3">
				<h2 class="text-lg font-medium">Previsualización</h2>
				<button
					type="button"
					class="rounded-lg bg-primary-50 px-4 py-2 font-medium text-ink"
					onclick={() => (preview = null)}
				>
					Cerrar
				</button>
			</header>
			<div class="min-h-0 flex-1 overflow-auto p-4">
				{#if preview && 'error' in preview}
					<p class="text-danger">{preview.error}</p>
				{:else if preview}
					<ArticleFrame html={preview.html} showLoader={false} />
				{/if}
			</div>
		</div>
	</Popup>
</div>
