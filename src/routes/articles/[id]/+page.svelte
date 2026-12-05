<!-- Ruta /articles/<id>: página pública que renderiza la plantilla (Liquid) del artículo completa, incluyendo <style>, <script> e <iframe>.
El HTML va en un iframe con sandbox sin allow-same-origin: se ejecuta aislado, sin acceso a la sesión ni al almacenamiento de la app.
Si el artículo no existe o expiró muestra "Artículo no encontrado". -->
<script lang="ts">
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import { render } from '#lib/shared/liquid.ts';
	import { getArticle, isExpired } from '#lib/features/articles/articles.ts';
	import { getFileUrl } from '#lib/features/storage/storage.ts';

	let srcdoc = $state('');
	let height = $state(300);
	let frame = $state<HTMLIFrameElement>();
	let loading = $state(true);
	let notFound = $state(false);
	let error = $state('');

	// Script inyectado en el iframe: avisa a la página de la altura de su contenido para ajustar el iframe.
	const resizer =
		`<script>
		new ResizeObserver(() => parent.postMessage({ articleHeight: document.documentElement.scrollHeight }, '*'))
			.observe(document.documentElement);
	</scr` + `ipt>`;

	onMount(() => {
		const onMessage = (e: MessageEvent<{ articleHeight?: unknown } | null>) => {
			const h = e.data?.articleHeight;
			if (e.source === frame?.contentWindow && typeof h === 'number') height = h;
		};
		window.addEventListener('message', onMessage);

		getArticle(page.params.id!)
			.then(async (article) => {
				if (!article || isExpired(article)) return (notFound = true);
				const html = await render(article.template, {
					article: {
						...article,
						files: article.files.map((f) => ({ ...f, url: getFileUrl(f.path) })) // url pública de cada archivo
					}
				});
				srcdoc = `<!doctype html><html><head><meta charset="utf-8"><base target="_blank"></head><body>${html}${resizer}</body></html>`;
			})
			.catch((e: Error) => (error = e.message))
			.finally(() => (loading = false));

		return () => window.removeEventListener('message', onMessage);
	});
</script>

<main class="p-4">
	{#if error}
		<p class="text-red-600">{error}</p>
	{:else if loading}
		<p class="text-gray-500">Cargando…</p>
	{:else if notFound}
		<p>Artículo no encontrado.</p>
	{:else}
		<iframe
			bind:this={frame}
			title="Contenido del artículo"
			class="w-full border-0"
			style:height="{height}px"
			sandbox="allow-scripts allow-popups"
			{srcdoc}
		></iframe>
	{/if}
</main>
