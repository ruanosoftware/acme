<!-- Ruta /article/<id>: página protegida (sin sesión redirige a /login) para editar un artículo propio.
Si el artículo no existe o no es del usuario, vuelve a /article. -->
<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { auth } from '#lib/features/auth/auth.svelte.ts';
	import { getArticle, type Article } from '#lib/features/articles/articles.ts';
	import ArticleForm from '#lib/features/articles/ArticleForm.svelte';

	let article = $state<Article | null>(null);
	let error = $state('');

	// Redirige cuando ya se sabe si hay sesión.
	$effect(() => {
		if (!auth.loading && !auth.session) void goto(resolve('/login'));
	});

	// Carga el artículo al haber sesión.
	$effect(() => {
		const userId = auth.session?.user.id;
		if (!userId) return;
		getArticle(page.params.id!).then(
			(a) => {
				if (a && a.user_id === userId) article = a;
				else void goto(resolve('/article'));
			},
			(e: Error) => (error = e.message)
		);
	});
</script>

{#if error}
	<p class="p-4 text-red-600">{error}</p>
{:else if article}
	<ArticleForm {article} />
{/if}
