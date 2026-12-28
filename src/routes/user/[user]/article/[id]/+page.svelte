<!-- Ruta /user/<user>/article/<id>: página protegida solo para su dueño (el usuario de la ruta) para editar un artículo propio. Incluye un botón "Borrar" (con confirmación) que elimina el artículo y vuelve a la lista.
Si el artículo no existe o no es del usuario, vuelve a /user/<user>/article. -->
<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { auth } from '#lib/features/auth/auth.svelte.ts';
	import { getArticle, removeArticle, type Article } from '#lib/features/articles/articles.ts';
	import AppButton from '#lib/components/shared/AppButton.svelte';
	import ConfirmDialog from '#lib/components/shared/ConfirmDialog.svelte';
	import Breadcrumb from '#lib/components/shared/Breadcrumb.svelte';
	import ArticleForm from '#lib/features/articles/ArticleForm.svelte';
	import { ARTICLE_TEMPLATES } from '#lib/features/articles/templates/index.ts';

	let article = $state<Article | null>(null);
	let error = $state('');
	let confirmingDelete = $state(false);
	let deleting = $state(false);
	// Sin plantilla conocida se usa el formulario genérico.
	const Form = $derived(
		ARTICLE_TEMPLATES.find((t) => t.type === article?.type)?.form ?? ArticleForm
	);

	async function confirmDelete() {
		deleting = true;
		try {
			await removeArticle(page.params.id!);
			await goto(resolve('/user/[user]/article', { user: page.params.user! }));
		} catch (e) {
			error = e instanceof Error ? e.message : 'Error al borrar el artículo';
		} finally {
			confirmingDelete = false;
			deleting = false;
		}
	}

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
	<p class="p-4 text-danger">{error}</p>
{:else if article}
	<div class="mx-auto flex w-full max-w-3xl items-center justify-between gap-2 px-4 pt-4">
		<Breadcrumb
			items={[
				{ label: 'Inicio', href: resolve('/') },
				{ label: 'Artículos', href: resolve('/user/[user]/article', { user: page.params.user! }) },
				{ label: article.name }
			]}
		/>
		<AppButton
			small
			tonal
			class="inline-flex w-auto items-center text-danger"
			onClick={() => (confirmingDelete = true)}
		>
			Borrar
		</AppButton>
	</div>
	<ConfirmDialog
		opened={confirmingDelete}
		title="Borrar artículo"
		message="Se borrará el artículo y todos sus archivos. Esta acción no se puede deshacer."
		confirmLabel="Borrar"
		busy={deleting}
		onconfirm={confirmDelete}
		oncancel={() => (confirmingDelete = false)}
	/>
	<Form {article} />
{/if}
