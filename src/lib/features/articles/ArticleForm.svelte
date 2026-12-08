<!-- Slice articles: formulario compartido para crear (sin `article`) o editar (con `article`) un artículo:
nombre, expiración opcional, etiquetas (pills) y archivos (se suben al momento; los quitados se borran de verdad al guardar).
Al guardar vuelve a /user/<user>/article. -->
<script lang="ts">
	import ArticleFrame from '#lib/components/shared/ArticleFrame.svelte';
	import ConfirmDialog from '#lib/components/shared/ConfirmDialog.svelte';
	import FileUploader from '#lib/components/shared/FileUploader.svelte';
	import TagInput from '#lib/components/shared/TagInput.svelte';
	import { auth } from '#lib/features/auth/auth.svelte.ts';
	import { removeFile, uploadFile } from '#lib/features/storage/storage.ts';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { Block, BlockTitle, Button, Link, List, ListInput, Navbar, Popup } from 'konsta/svelte';
	import { createArticle, renderArticle, updateArticle, type Article } from './articles.ts';

	let { article }: { article?: Article } = $props();

	// Valor inicial de datetime-local (hora local) a partir de ms epoch.
	const toLocalInput = (ms: number | null) =>
		ms === null
			? ''
			: new Date(ms - new Date(ms).getTimezoneOffset() * 60000).toISOString().slice(0, 16);

	type FileItem = { id: string; path: string; name: string };

	// svelte-ignore state_referenced_locally
	let name = $state(article?.name ?? '');
	// svelte-ignore state_referenced_locally
	let expires = $state(toLocalInput(article?.expires_at ?? null)); // vacío = no expira
	// svelte-ignore state_referenced_locally
	let template = $state(article?.template ?? '');
	// svelte-ignore state_referenced_locally
	let labels = $state<string[]>(article?.labels ?? []);
	// svelte-ignore state_referenced_locally
	let files = $state<FileItem[]>(
		article?.files.map(({ id, path, name }) => ({ id, path, name })) ?? []
	);
	let removed = $state<FileItem[]>([]); // archivos quitados: se borran al guardar
	let toRemove = $state<FileItem | null>(null); // archivo pendiente de confirmar en el popup
	let preview = $state<{ html: string } | { error: string } | null>(null); // popup de previsualización
	let busy = $state(false);
	let error = $state('');

	async function onupload(file: File) {
		const { id, path } = await uploadFile(file);
		files.push({ id, path, name: file.name });
	}

	function confirmRemove() {
		if (!toRemove) return;
		const file = toRemove;
		files = files.filter((f) => f.id !== file.id);
		removed.push(file);
		toRemove = null;
	}

	// Renderiza la plantilla con los valores actuales del formulario (aunque no estén guardados).
	async function openPreview() {
		try {
			const html = await renderArticle({
				...article,
				name: name.trim(),
				expires_at: expires ? new Date(expires).getTime() : null,
				labels,
				template,
				files
			});
			preview = { html };
		} catch (err) {
			preview = { error: err instanceof Error ? err.message : 'Error inesperado' };
		}
	}

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		busy = true;
		error = '';
		try {
			const values = {
				name: name.trim(),
				expires_at: expires ? new Date(expires).getTime() : null,
				labels,
				template,
				fileIds: files.map((f) => f.id)
			};
			if (article) await updateArticle(article.id, values);
			else await createArticle(values);
			// Ya desvinculados del artículo: se borran del bucket y de files_index.
			for (const f of removed) await removeFile(f.path);
			await goto(resolve('/user/[user]/article', { user: auth.session!.user.id }));
		} catch (err) {
			error = err instanceof Error ? err.message : 'Error inesperado';
		} finally {
			busy = false;
		}
	}
</script>

<form onsubmit={submit} class="mx-auto w-full max-w-3xl">
	<BlockTitle>{article ? 'Editar artículo' : 'Crear artículo'}</BlockTitle>
	<List strongIos insetIos>
		<ListInput label="Nombre" type="text" bind:value={name} required />
		<ListInput label="Expira (opcional)" type="datetime-local" bind:value={expires} />
		<TagInput bind:tags={labels} />
		<li class="px-4 pt-2">
			<Button type="button" small tonal onclick={openPreview}>Previsualizar</Button>
		</li>
		<ListInput label="Plantilla" type="textarea" inputStyle="height: 60vh" bind:value={template} />
	</List>
	<Block class="space-y-2">
		<FileUploader {onupload} label="Agregar archivo" />
		<ul class="space-y-1 text-sm">
			{#each files as f (f.id)}
				<li class="flex items-center justify-between gap-2">
					<span class="truncate">{f.name}</span>
					<button type="button" class="text-red-600" onclick={() => (toRemove = f)}>Quitar</button>
				</li>
			{/each}
		</ul>
		{#if error}<p class="text-red-500">{error}</p>{/if}
		<Button type="submit" disabled={busy}>{busy ? 'Guardando…' : 'Guardar'}</Button>
	</Block>
</form>

<ConfirmDialog
	opened={toRemove !== null}
	title="Quitar archivo"
	message={`¿Seguro que quieres quitar "${toRemove?.name ?? ''}"? Se borrará del almacenamiento al guardar.`}
	confirmLabel="Quitar"
	onconfirm={confirmRemove}
	oncancel={() => (toRemove = null)}
/>

<!-- Popup de pantalla completa (también en escritorio) con la plantilla renderizada. -->
<Popup
	opened={preview !== null}
	class="md:h-screen! md:w-screen! md:rounded-none!"
	onBackdropClick={() => (preview = null)}
>
	<Navbar title="Previsualización">
		{#snippet right()}
			<Link onclick={() => (preview = null)}>Cerrar</Link>
		{/snippet}
	</Navbar>
	<div class="h-[calc(100%-var(--k-navbar-height,3rem))] overflow-auto p-4">
		{#if preview && 'error' in preview}
			<p class="text-red-600">{preview.error}</p>
		{:else if preview}
			<ArticleFrame html={preview.html} />
		{/if}
	</div>
</Popup>
