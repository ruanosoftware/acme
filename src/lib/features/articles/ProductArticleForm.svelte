<!-- Slice articles: formulario para crear (sin `article`) o editar (con `article`) un producto: nombre, tipo, expiración opcional,
etiquetas (pills), plantilla Liquid (switch Editar / Previsualizar), imagen "Vista 1" y archivos (se suben al momento; los quitados
se borran de verdad al guardar). Al guardar vuelve a /user/<user>/article. -->
<script lang="ts">
	import ArticleFrame from '#lib/components/shared/ArticleFrame.svelte';
	import ConfirmDialog from '#lib/components/shared/ConfirmDialog.svelte';
	import FileUploader from '#lib/components/shared/FileUploader.svelte';
	import TagInput from '#lib/components/shared/TagInput.svelte';
	import { auth } from '#lib/features/auth/auth.svelte.ts';
	import { getFileUrl, removeFile, uploadFile } from '#lib/features/storage/storage.ts';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import {
		Block,
		BlockTitle,
		Button,
		List,
		ListInput,
		Segmented,
		SegmentedButton
	} from 'konsta/svelte';
	import { createArticle, renderArticle, updateArticle, type Article } from './articles.ts';
	import { PRODUCT_TEMPLATE } from './templates.ts';

	// La imagen "Vista 1" es un archivo más del artículo (article_files) cuyo nombre empieza con este prefijo; el template la busca por él.
	const IMAGE_PREFIX = 'vista1-';
	const IMAGE_TYPES = 'image/jpeg,image/png,image/webp,image/gif,image/avif';
	const IMAGE_MAX_BYTES = 5 * 1024 * 1024;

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
	let template = $state(PRODUCT_TEMPLATE);
	// svelte-ignore state_referenced_locally
	let labels = $state<string[]>(article?.labels ?? []);
	// svelte-ignore state_referenced_locally
	let type = $state(article?.type ?? ''); // vacío = sin tipo (null)
	// svelte-ignore state_referenced_locally
	let files = $state<FileItem[]>(
		article?.files
			.filter((f) => !f.name.startsWith(IMAGE_PREFIX))
			.map(({ id, path, name }) => ({ id, path, name })) ?? []
	);
	// svelte-ignore state_referenced_locally
	let image = $state<FileItem | null>(
		article?.files.find((f) => f.name.startsWith(IMAGE_PREFIX)) ?? null
	);
	let removed = $state<FileItem[]>([]); // archivos quitados: se borran al guardar
	let toRemove = $state<FileItem | null>(null); // archivo pendiente de confirmar en el popup
	let busy = $state(false);
	let error = $state('');

	let mode = $state<'edit' | 'preview'>('edit'); // switch de la plantilla: texto o renderizada
	let preview = $state<{ html: string } | { error: string } | null>(null);

	// Campos del artículo según el estado actual del formulario (también sin guardar).
	const fields = () => ({
		name: name.trim(),
		expires_at: expires ? new Date(expires).getTime() : null,
		labels,
		template,
		type: type.trim() || null
	});
	const allFiles = () => (image ? [...files, image] : files); // archivos + imagen

	// En modo preview renderiza la plantilla con los valores actuales y se vuelve a renderizar si cambian.
	$effect(() => {
		if (mode !== 'preview') return;
		const draft = $state.snapshot({ ...article, ...fields(), files: allFiles() });
		let stale = false;
		renderArticle(draft).then(
			(html) => !stale && (preview = { html }),
			(err) =>
				!stale && (preview = { error: err instanceof Error ? err.message : 'Error inesperado' })
		);
		return () => (stale = true);
	});

	async function onupload(file: File) {
		const { id, path } = await uploadFile(file);
		files.push({ id, path, name: file.name });
	}

	// Sube la imagen con el prefijo en el nombre; la anterior (si había) se borra al guardar.
	async function onuploadImage(file: File) {
		if (file.size > IMAGE_MAX_BYTES) throw new Error('La imagen no puede superar 5 MB.');
		const { id, path } = await uploadFile(
			new File([file], IMAGE_PREFIX + file.name, { type: file.type })
		);
		if (image) removed.push(image);
		image = { id, path, name: IMAGE_PREFIX + file.name };
	}

	function removeImage() {
		if (image) removed.push(image);
		image = null;
	}

	function confirmRemove() {
		if (!toRemove) return;
		const file = toRemove;
		files = files.filter((f) => f.id !== file.id);
		removed.push(file);
		toRemove = null;
	}

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		busy = true;
		error = '';
		try {
			const values = { ...fields(), fileIds: allFiles().map((f) => f.id) };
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
	<BlockTitle>{article ? 'Editar producto' : 'Crear producto'}</BlockTitle>
	<List strongIos insetIos>
		<ListInput label="Nombre" type="text" bind:value={name} required />
		<ListInput label="Tipo (opcional)" type="text" bind:value={type} />
		<ListInput label="Expira (opcional)" type="datetime-local" bind:value={expires} />
		<TagInput bind:tags={labels} />
		<li class="px-4 pt-2">
			<Segmented strong>
				<SegmentedButton type="button" active={mode === 'edit'} onclick={() => (mode = 'edit')}>
					Editar
				</SegmentedButton>
				<SegmentedButton
					type="button"
					active={mode === 'preview'}
					onclick={() => (mode = 'preview')}
				>
					Previsualizar
				</SegmentedButton>
			</Segmented>
		</li>
		{#if mode === 'edit'}
			<ListInput
				label="Plantilla"
				type="textarea"
				inputStyle="height: 60vh"
				bind:value={template}
			/>
		{:else}
			<li class="px-4 py-2">
				{#if preview && 'error' in preview}
					<p class="text-red-600">{preview.error}</p>
				{:else if preview}
					<ArticleFrame html={preview.html} />
				{:else}
					<p class="text-sm">Cargando…</p>
				{/if}
			</li>
		{/if}
	</List>
	<Block class="space-y-2">
		<div class="space-y-2">
			<p class="text-sm font-semibold">Imagen del producto (Vista 1)</p>
			{#if image}
				<div class="flex items-center gap-3">
					<img
						src={getFileUrl(image.path)}
						alt="Vista 1"
						class="h-16 w-16 rounded border object-cover"
					/>
					<button type="button" class="text-sm text-red-600" onclick={removeImage}>
						Quitar imagen
					</button>
				</div>
			{/if}
			<FileUploader
				onupload={onuploadImage}
				accept={IMAGE_TYPES}
				label={image ? 'Cambiar imagen' : 'Subir imagen'}
			/>
		</div>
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
