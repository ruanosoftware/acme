<!-- Ruta /user/<user>/article/<id>: página protegida solo para su dueño (el usuario de la ruta) para editar un artículo propio.
Si el artículo no existe o no es del usuario, vuelve a /user/<user>/article. -->
<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { auth } from '#lib/features/auth/auth.svelte.ts';
	import { getArticle, type Article } from '#lib/features/articles/articles.ts';
	import Breadcrumb from '#lib/components/shared/Breadcrumb.svelte';
	import ArticleForm from '#lib/features/articles/ArticleForm.svelte';
	import ProductArticleForm from '#lib/features/articles/ProductArticleForm.svelte';

	let article = $state<Article | null>(null);
	let error = $state('');

	// Redirige cuando ya se sabe quién es el usuario: sin sesión a /login, si no es el dueño de la ruta a /.
	$effect(() => {
		if (auth.loading) return;
		if (!auth.session) void goto(resolve('/login'));
		else if (auth.session.user.id !== page.params.user) void goto(resolve('/'));
	});

	// Carga el artículo al haber sesión.
	$effect(() => {
		const userId = auth.session?.user.id === page.params.user ? auth.session?.user.id : undefined;
		if (!userId) return;
		getArticle(page.params.id!).then(
			(a) => {
				if (a && a.user_id === userId) article = a;
				else void goto(resolve('/user/[user]/article', { user: page.params.user! }));
			},
			(e: Error) => (error = e.message)
		);
	});
</script>

{#if error}
	<p class="p-4 text-red-600">{error}</p>
{:else if article}
	<div class="mx-auto w-full max-w-3xl px-4 pt-4">
		<Breadcrumb
			items={[
				{ label: 'Inicio', href: resolve('/') },
				{ label: 'Artículos', href: resolve('/user/[user]/article', { user: page.params.user! }) },
				{ label: article.name }
			]}
		/>
	</div>
	{#if article.type === 'product'}
		<ProductArticleForm {article} />
	{:else}
		<ArticleForm {article} />
	{/if}
{/if}
