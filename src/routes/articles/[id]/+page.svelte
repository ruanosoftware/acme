<!-- Ruta /articles/<id>: página pública que renderiza la plantilla (Liquid) del artículo completa, incluyendo <style>, <script> e <iframe>.
El HTML se muestra con ArticleFrame (iframe con sandbox, aislado de la sesión y del almacenamiento de la app).
Si el artículo no existe o expiró muestra "Artículo no encontrado". Arriba muestra un botón "Volver" (a la página anterior, o a la lista de artículos si se entró directo) y, si quien lo ve es su autor, un botón "Editar". El autor o un admin ven además "Borrar" (con confirmación), que elimina el artículo y vuelve a la lista. -->
<script lang="ts">
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import { afterNavigate, goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Button from '#lib/components/shared/AppButton.svelte';
	import { auth } from '#lib/features/auth/auth.svelte.ts';
	import ArticleFrame from '#lib/components/shared/ArticleFrame.svelte';
	import ConfirmDialog from '#lib/components/shared/ConfirmDialog.svelte';
	import {
		getArticle,
		isExpired,
		removeArticle,
		renderArticle
	} from '#lib/features/articles/articles.ts';

	let html = $state('');
	let authorId = $state(''); // dueño del artículo, para mostrar "Editar" solo a él
	let loading = $state(true);
	let notFound = $state(false);
	let error = $state('');

	// Volver: a la página anterior de la app; si se entró directo (sin historial propio), a la lista de artículos.
	let canGoBack = false;
	afterNavigate(({ from }) => (canGoBack = from !== null));
	const back = () => (canGoBack ? history.back() : goto(resolve('/articles')));

	const canDelete = $derived(
		!!authorId && (auth.session?.user.id === authorId || auth.role === 'admin')
	);
	let confirmingDelete = $state(false);
	let deleting = $state(false);

	async function confirmDelete() {
		deleting = true;
		try {
			await removeArticle(page.params.id!);
			await goto(resolve('/articles'));
		} catch (e) {
			error = e instanceof Error ? e.message : 'Error al borrar el artículo';
		} finally {
			confirmingDelete = false;
			deleting = false;
		}
	}

	onMount(() => {
		getArticle(page.params.id!)
			.then(async (article) => {
				if (!article || isExpired(article)) return (notFound = true);
				authorId = article.user_id;
				html = await renderArticle(article);
			})
			.catch((e: Error) => (error = e.message))
			.finally(() => (loading = false));
	});
</script>

<main class="p-4">
	<div class="mb-2 flex items-center justify-between gap-2">
		<Button small tonal class="inline-flex w-auto items-center" onClick={back}>
			<svg
				class="mr-1 h-4 w-4"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				stroke-linejoin="round"
				aria-hidden="true"
			>
				<path d="M19 12H5" />
				<path d="m12 19-7-7 7-7" />
			</svg>
			Volver
		</Button>
		<div class="flex items-center gap-2">
			{#if auth.session?.user.id === authorId && authorId}
				<Button
					small
					tonal
					class="inline-flex w-auto items-center"
					href={resolve('/user/[user]/article/[id]', { user: authorId, id: page.params.id! })}
				>
					<svg
						class="mr-1 h-4 w-4"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
						aria-hidden="true"
					>
						<path d="M12 20h9" />
						<path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
					</svg>
					Editar
				</Button>
			{/if}
			{#if canDelete}
				<Button
					small
					tonal
					class="inline-flex w-auto items-center text-danger"
					onClick={() => (confirmingDelete = true)}
				>
					Borrar
				</Button>
			{/if}
		</div>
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
	{#if error}
		<p class="text-danger">{error}</p>
	{:else if loading}
		<p class="text-ink-muted">Cargando…</p>
	{:else if notFound}
		<p>Artículo no encontrado.</p>
	{:else}
		<ArticleFrame {html} />
	{/if}
</main>
