<!-- Ruta /article: página protegida para usuarios con sesión (sin sesión redirige a /login). Tabla con los artículos del usuario. -->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { auth } from '#lib/features/auth/auth.svelte.ts';
	import { listArticles, isExpired, type Article } from '#lib/features/articles/articles.ts';

	let articles = $state<Article[]>([]);
	let loading = $state(true);
	let error = $state('');

	// Redirige cuando ya se sabe si hay sesión.
	$effect(() => {
		if (!auth.loading && !auth.session) void goto(resolve('/login'));
	});

	// Carga los artículos del usuario (incluye los expirados) al haber sesión.
	$effect(() => {
		const userId = auth.session?.user.id;
		if (!userId) return;
		loading = true;
		error = '';
		listArticles({ userId, includeExpired: true })
			.then((rows) => (articles = rows))
			.catch((e: Error) => (error = e.message))
			.finally(() => (loading = false));
	});

	const formatDate = (ms: number | null) => (ms === null ? '—' : new Date(ms).toLocaleString());
</script>

{#if auth.session}
	<main class="p-4">
		<div class="mb-4 flex items-center justify-between gap-2">
			<h1 class="text-xl font-semibold">Artículos</h1>
			<button
				type="button"
				class="rounded border px-3 py-1 text-sm"
				onclick={() => goto(resolve('/article/new'))}
			>
				Crear Articulo
			</button>
		</div>

		{#if error}
			<p class="mb-2 text-red-600">{error}</p>
		{/if}

		<div class="overflow-x-auto">
			<table class="w-full text-left text-sm">
				<thead class="border-b font-semibold">
					<tr>
						<th class="p-2">Nombre</th>
						<th class="p-2">Etiquetas</th>
						<th class="p-2">Archivos</th>
						<th class="p-2">Expira</th>
					</tr>
				</thead>
				<tbody class:opacity-50={loading}>
					{#each articles as article (article.id)}
						<tr class="border-b">
							<td class="p-2">{article.name}</td>
							<td class="p-2">{article.labels.join(', ') || '—'}</td>
							<td class="p-2">{article.files.length}</td>
							<td class="p-2" class:text-red-600={isExpired(article)}>
								{formatDate(article.expires_at)}{isExpired(article) ? ' (expirado)' : ''}
							</td>
						</tr>
					{:else}
						{#if !loading}
							<tr><td class="p-2" colspan="4">No tienes artículos.</td></tr>
						{/if}
					{/each}
				</tbody>
			</table>
		</div>
	</main>
{/if}
