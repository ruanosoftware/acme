<!-- Componente reutilizable: muestra el HTML de un artículo (con <style>, <script> e <iframe>) en un iframe con sandbox sin allow-same-origin,
así se ejecuta aislado, sin acceso a la sesión ni al almacenamiento de la app. El iframe ajusta su alto al contenido.
Mientras el contenido (incluidas sus imágenes) carga, muestra un indicador de carga; se puede desactivar con `showLoader={false}`. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { Preloader } from 'konsta/svelte';

	let { html, showLoader = true }: { html: string; showLoader?: boolean } = $props();

	// true hasta que el iframe dispara `load` (el documento y sus imágenes terminaron de cargar).
	let loading = $state(true);

	let height = $state(300);
	let frame = $state<HTMLIFrameElement>();

	// Script inyectado en el iframe: avisa a la página de la altura de su contenido para ajustar el iframe.
	const resizer =
		`<script>
		new ResizeObserver(() => parent.postMessage({ articleHeight: document.documentElement.scrollHeight }, '*'))
			.observe(document.documentElement);
	</scr` + `ipt>`;

	const srcdoc = $derived(
		`<!doctype html><html><head><meta charset="utf-8"><base target="_blank"></head><body>${html}${resizer}</body></html>`
	);

	// Cada vez que cambia el HTML el iframe se recarga: vuelve a mostrar el indicador.
	$effect.pre(() => {
		void srcdoc;
		loading = true;
	});

	onMount(() => {
		const onMessage = (e: MessageEvent<{ articleHeight?: unknown } | null>) => {
			const h = e.data?.articleHeight;
			if (e.source === frame?.contentWindow && typeof h === 'number') height = h;
		};
		window.addEventListener('message', onMessage);
		return () => window.removeEventListener('message', onMessage);
	});
</script>

<div class="relative">
	<iframe
		bind:this={frame}
		title="Contenido del artículo"
		class="w-full border-0 transition-opacity"
		class:opacity-0={showLoader && loading}
		style:height="{height}px"
		sandbox="allow-scripts allow-popups"
		{srcdoc}
		onload={() => (loading = false)}
	></iframe>
	{#if showLoader && loading}
		<div class="absolute inset-0 flex items-start justify-center pt-12" role="status" aria-live="polite">
			<Preloader />
			<span class="sr-only">Cargando contenido…</span>
		</div>
	{/if}
</div>
