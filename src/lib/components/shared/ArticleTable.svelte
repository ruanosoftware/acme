<!-- Tabla de gestión de artículos (incluye los expirados), con editar y borrar. Con `userId` muestra los de ese usuario; sin él, los de todos, con una columna de autor.
La página que la usa debe comprobar antes el acceso. -->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import DeleteButton from './DeleteButton.svelte';
	import EditButton from './EditButton.svelte';
	import ConfirmDialog from './ConfirmDialog.svelte';
	import {
		listArticles,
		removeArticle,
		isExpired,
		type ArticleSummary
	} from '#lib/features/articles/articles.ts';
	import { getUserNames } from '#lib/features/users/users.ts';

	let { userId }: { userId?: string } = $props();

	let articles = $state<ArticleSummary[]>([]);
	let authors = $state<Record<string, string>>({}); // nombre por id de usuario, solo sin `userId`
	let loading = $state(true);
	let error = $state('');

	$effect(() => {
		void load();
	});

	// Carga los artículos (incluye los expirados).
	function load() {
		loading = true;
		error = '';
		return listArticles({ userId, includeExpired: true })
			.then(async (rows) => {
				if (!userId) authors = await getUserNames([...new Set(rows.map((a) => a.user_id))]);
				articles = rows;
			})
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
		await load();
		if (failure) error = failure;
	}

	const formatDate = (ms: number | null) => (ms === null ? '—' : new Date(ms).toLocaleString());
</script>

{#if error}
	<p class="mb-2 text-danger">{error}</p>
{/if}

<div class="overflow-x-auto">
	<table class="w-full text-left text-sm">
		<thead class="border-b font-semibold">
			<tr>
				<th class="p-2">Título</th>
				{#if !userId}
					<th class="p-2">Autor</th>
				{/if}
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
					{#if !userId}
						<td class="p-2">{authors[article.user_id] ?? '—'}</td>
					{/if}
					<td class="p-2">{article.labels.join(', ') || '—'}</td>
					<td class="p-2">{Object.keys(article.images).length}</td>
					<td class="p-2" class:text-danger={isExpired(article)}>
						{formatDate(article.expires_at)}{isExpired(article) ? ' (expirado)' : ''}
					</td>
					<td class="space-x-2 p-2 text-right">
						<EditButton
							onclick={() =>
								goto(
									resolve('/user/[user]/articles/[id]', {
										user: article.user_id,
										id: article.id
									})
								)}
						/>
						<DeleteButton onclick={() => (toDelete = article)} />
					</td>
				</tr>
			{:else}
				{#if !loading}
					<tr><td class="p-2" colspan={userId ? 5 : 6}>No hay artículos.</td></tr>
				{/if}
			{/each}
		</tbody>
	</table>
</div>

<ConfirmDialog
	opened={toDelete !== null}
	title="Borrar artículo"
	message={`¿Seguro que quieres borrar "${toDelete?.title ?? ''}" y sus imágenes? No se puede deshacer.`}
	confirmLabel="Borrar"
	busy={deleting}
	onconfirm={confirmDelete}
	oncancel={() => (toDelete = null)}
/>
