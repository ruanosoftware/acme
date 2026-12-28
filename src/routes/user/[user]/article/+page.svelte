<!-- Ruta /user/<user>/article: página protegida solo para su dueño (el usuario de la ruta). Tabla con los artículos del usuario. -->
<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Breadcrumb from '#lib/components/shared/Breadcrumb.svelte';
	import DeleteButton from '#lib/components/shared/DeleteButton.svelte';
	import EditButton from '#lib/components/shared/EditButton.svelte';
	import ConfirmDialog from '#lib/components/shared/ConfirmDialog.svelte';
	import { auth } from '#lib/features/auth/auth.svelte.ts';
	import {
		listArticles,
		removeArticle,
		isExpired,
		type ArticleSummary
	} from '#lib/features/articles/articles.ts';

	let articles = $state<ArticleSummary[]>([]);
	let loading = $state(true);
	let error = $state('');

	// Redirige cuando ya se sabe quién es el usuario: sin sesión a /login, si no es el dueño de la ruta a /.
	$effect(() => {
		if (auth.loading) return;
		if (!auth.session) void goto(resolve('/login'));
		else if (auth.session.user.id !== page.params.user) void goto(resolve('/'));
	});

	// Carga los artículos del usuario (incluye los expirados) al haber sesión.
	$effect(() => {
		const userId = auth.session?.user.id === page.params.user ? auth.session?.user.id : undefined;
		if (!userId) return;
		void load(userId);
	});

	// Carga los artículos del usuario (incluye los expirados).
	function load(userId: string) {
		loading = true;
		error = '';
		return listArticles({ userId, includeExpired: true })
			.then((rows) => (articles = rows))
			.catch((e: Error) => (error = e.message))
			.finally(() => (loading = false));
	}

	let toDelete = $state<ArticleSummary | null>(null); // artículo pendiente de confirmar en el popup
	let deleting = $state(false);

	async function confirmDelete() {
		if (!toDelete) return;
		deleting = true;
		let failure = '';
		try {
			await removeArticle(toDelete.id);
		} catch (e) {
			failure = e instanceof Error ? e.message : 'Error al borrar el artículo';
		}
		toDelete = null;
		deleting = false;
		if (auth.session) await load(auth.session.user.id);
		if (failure) error = failure;
	}

	const formatDate = (ms: number | null) => (ms === null ? '—' : new Date(ms).toLocaleString());
</script>

{#if auth.session?.user.id === page.params.user}
	<main class="mx-auto max-w-5xl p-4">
		<Breadcrumb items={[{ label: 'Inicio', href: resolve('/') }, { label: 'Artículos' }]} />
		<div class="mb-4 flex items-center justify-between gap-2">
			<h1 class="text-xl font-semibold">Artículos</h1>
			<button
				type="button"
				class="rounded border px-3 py-1 text-sm"
				onclick={() => goto(resolve('/user/[user]/article/new', { user: page.params.user! }))}
			>
				Crear Articulo
			</button>
		</div>

		{#if error}
			<p class="mb-2 text-danger">{error}</p>
		{/if}

		<div class="overflow-x-auto">
			<table class="w-full text-left text-sm">
				<thead class="border-b font-semibold">
					<tr>
						<th class="p-2">Título</th>
						<th class="p-2">Etiquetas</th>
						<th class="p-2">Imágenes</th>
						<th class="p-2">Expira</th>
						<th class="p-2"></th>
					</tr>
				</thead>
				<tbody class:opacity-50={loading}>
					{#each articles as article (article.id)}
						<tr class="border-b">
							<td class="p-2">{article.title}</td>
							<td class="p-2">{article.labels.join(', ') || '—'}</td>
							<td class="p-2">{Object.keys(article.images).length}</td>
							<td class="p-2" class:text-danger={isExpired(article)}>
								{formatDate(article.expires_at)}{isExpired(article) ? ' (expirado)' : ''}
							</td>
							<td class="space-x-2 p-2 text-right">
								<EditButton
									onclick={() =>
										goto(
											resolve('/user/[user]/article/[id]', {
												user: page.params.user!,
												id: article.id
											})
										)}
								/>
								<DeleteButton onclick={() => (toDelete = article)} />
							</td>
						</tr>
					{:else}
						{#if !loading}
							<tr><td class="p-2" colspan="5">No tienes artículos.</td></tr>
						{/if}
					{/each}
				</tbody>
			</table>
		</div>
	</main>
	<ConfirmDialog
		opened={toDelete !== null}
		title="Borrar artículo"
		message={`¿Seguro que quieres borrar "${toDelete?.title ?? ''}" y sus imágenes? No se puede deshacer.`}
		confirmLabel="Borrar"
		busy={deleting}
		onconfirm={confirmDelete}
		oncancel={() => (toDelete = null)}
	/>
{/if}
