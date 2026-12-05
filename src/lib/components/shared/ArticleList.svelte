<!-- Lista pública de todos los artículos vigentes (sin filtros por ahora) como cards con el nombre en una grilla; se usa en el home y en /articles. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { Card } from 'konsta/svelte';
	import { listArticles, type Article } from '#lib/features/articles/articles.ts';

	let articles = $state<Article[]>([]);
	let loading = $state(true);
	let error = $state('');

	onMount(() => {
		listArticles()
			.then((rows) => (articles = rows))
			.catch((e: Error) => (error = e.message))
			.finally(() => (loading = false));
	});
</script>

<main class="p-4">
	<h1 class="mb-4 text-xl font-semibold">Artículos</h1>

	{#if error}
		<p class="text-red-600">{error}</p>
	{:else if loading}
		<p class="text-gray-500">Cargando…</p>
	{:else if articles.length === 0}
		<p>No hay artículos.</p>
	{:else}
		<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
			{#each articles as article (article.id)}
				<a href={resolve('/articles/[id]', { id: article.id })}>
					<Card class="!m-0">
						<span class="font-medium">{article.name}</span>
					</Card>
				</a>
			{/each}
		</div>
	{/if}
</main>
