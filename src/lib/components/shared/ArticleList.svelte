<!-- Lista pública de todos los artículos vigentes (sin filtros por ahora). Por defecto, grilla de cards con el nombre (/articles); con `withImage`, columna vertical de cards con la imagen image1 y el título (home). -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { Card } from 'konsta/svelte';
	import { listArticles, type Article } from '#lib/features/articles/articles.ts';
	import { getFileUrl } from '#lib/features/storage/storage.ts';

	let { withImage = false }: { withImage?: boolean } = $props();

	let articles = $state<Article[]>([]);
	let loading = $state(true);
	let error = $state('');

	/** image1 del artículo: el archivo cuyo nombre empieza con "image1-" (no el primero de la lista, que no tiene orden definido). */
	const image1 = (a: Article) => a.files.find((f) => f.name.startsWith('image1-'));

	// Búsqueda del header (?q=): filtra por nombre o etiqueta, sin distinguir mayúsculas.
	const q = $derived((page.url.searchParams.get('q') ?? '').trim());
	const shown = $derived(
		q
			? articles.filter(
					(a) =>
						a.name.toLowerCase().includes(q.toLowerCase()) ||
						a.labels.some((l) => l.toLowerCase().includes(q.toLowerCase()))
				)
			: articles
	);

	onMount(() => {
		listArticles()
			.then((rows) => (articles = rows))
			.catch((e: Error) => (error = e.message))
			.finally(() => (loading = false));
	});
</script>

<main class="p-4">
	<h1 class="mb-4 text-xl font-semibold">{q ? `Resultados para «${q}»` : 'Artículos'}</h1>

	{#if error}
		<p class="text-danger">{error}</p>
	{:else if loading}
		<p class="text-ink-muted">Cargando…</p>
	{:else if shown.length === 0}
		<p>{q ? `No hay resultados para «${q}».` : 'No hay artículos.'}</p>
	{:else}
		<div
			class={withImage
				? 'mx-auto flex max-w-md flex-col gap-4'
				: 'grid grid-cols-[repeat(auto-fit,minmax(min(100%,16rem),20rem))] justify-center gap-4'}
		>
			{#each shown as article (article.id)}
				<a href={resolve('/articles/[id]', { id: article.id })}>
					<Card class="!m-0">
						{@const image = withImage ? image1(article) : undefined}
						{#if image}
							<img
								src={getFileUrl(image.path)}
								alt={article.name}
								class="mb-2 w-full rounded object-cover"
								loading="lazy"
							/>
						{/if}
						<span class="font-medium">{article.name}</span>
					</Card>
				</a>
			{/each}
		</div>
	{/if}
</main>
