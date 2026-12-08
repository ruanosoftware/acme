<!-- Ruta /articles/<id>: página pública que renderiza la plantilla (Liquid) del artículo completa, incluyendo <style>, <script> e <iframe>.
El HTML se muestra con ArticleFrame (iframe con sandbox, aislado de la sesión y del almacenamiento de la app).
Si el artículo no existe o expiró muestra "Artículo no encontrado". -->
<script lang="ts">
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import ArticleFrame from '#lib/components/shared/ArticleFrame.svelte';
	import { getArticle, isExpired, renderArticle } from '#lib/features/articles/articles.ts';

	let html = $state('');
	let loading = $state(true);
	let notFound = $state(false);
	let error = $state('');

	onMount(() => {
		getArticle(page.params.id!)
			.then(async (article) => {
				if (!article || isExpired(article)) return (notFound = true);
				html = await renderArticle(article);
			})
			.catch((e: Error) => (error = e.message))
			.finally(() => (loading = false));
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
		<ArticleFrame {html} />
	{/if}
</main>
