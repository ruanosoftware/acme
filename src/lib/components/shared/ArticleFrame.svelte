<!-- Componente reutilizable: muestra el HTML de un artículo (con <style>, <script> e <iframe>) en un iframe con sandbox sin allow-same-origin,
así se ejecuta aislado, sin acceso a la sesión ni al almacenamiento de la app. El iframe ajusta su alto al contenido. -->
<script lang="ts">
	import { onMount } from 'svelte';

	let { html }: { html: string } = $props();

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

	onMount(() => {
		const onMessage = (e: MessageEvent<{ articleHeight?: unknown } | null>) => {
			const h = e.data?.articleHeight;
			if (e.source === frame?.contentWindow && typeof h === 'number') height = h;
		};
		window.addEventListener('message', onMessage);
		return () => window.removeEventListener('message', onMessage);
	});
</script>

<iframe
	bind:this={frame}
	title="Contenido del artículo"
	class="w-full border-0"
	style:height="{height}px"
	sandbox="allow-scripts allow-popups"
	{srcdoc}
></iframe>
