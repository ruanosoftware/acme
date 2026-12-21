<!-- Slice articles: formulario para crear (sin `article`) o editar (con `article`) un producto: nombre, tipo, expiración opcional,
etiquetas (pills), campos dinámicos de la plantilla (`fields`), plantilla Liquid (switch Editar / Previsualizar), imágenes "Vista 1-3" y archivos (se suben al momento; los quitados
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
	import { Block, BlockTitle, List, ListInput, Segmented, SegmentedButton } from 'konsta/svelte';
	import Button from '#lib/components/shared/AppButton.svelte';
	import {
		createArticle,
		normalizeFields,
		renderArticle,
		updateArticle,
		type Article
	} from './articles.ts';
	import { PRODUCT_TEMPLATE } from './templates.ts';

	// Las imágenes "Vista 1-3" son archivos más del artículo (article_files) cuyo nombre empieza con el prefijo de su slot; el template las busca por él.
	const IMAGE_PREFIXES = ['image1-', 'image2-', 'image3-'];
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
	let title = $state(article?.fields?.[0] ?? ''); // fields[0]
	// svelte-ignore state_referenced_locally
	const otherFields = article?.fields?.slice(1) ?? []; // fields[1..]: no se editan aquí, se conservan
	// svelte-ignore state_referenced_locally
	let type = $state(article?.type ?? ''); // vacío = sin tipo (null)
	// svelte-ignore state_referenced_locally
	let files = $state<FileItem[]>(
		article?.files
			.filter((f) => !IMAGE_PREFIXES.some((p) => f.name.startsWith(p)))
			.map(({ id, path, name }) => ({ id, path, name })) ?? []
	);
	let images = $state<(FileItem | null)[]>(
		IMAGE_PREFIXES.map((prefix) => article?.files.find((f) => f.name.startsWith(prefix)) ?? null)
	);
	let removed = $state<FileItem[]>([]); // archivos quitados: se borran al guardar
	let toRemove = $state<FileItem | null>(null); // archivo pendiente de confirmar en el popup
	let busy = $state(false);
	let error = $state('');

	let mode = $state<'edit' | 'preview'>('preview'); // switch de la plantilla: texto o renderizada
	let preview = $state<{ html: string } | { error: string } | null>(null);

	// Campos del artículo según el estado actual del formulario (también sin guardar).
	const values = () => ({
		name: name.trim(),
		expires_at: expires ? new Date(expires).getTime() : null,
		labels,
		fields: normalizeFields([title, ...otherFields]),
		template,
		type: type.trim() || null
	});
	const allFiles = () => [...files, ...images.filter((i) => i !== null)]; // archivos + imágenes

	// En modo preview renderiza la plantilla con los valores actuales y se vuelve a renderizar si cambian.
	$effect(() => {
		if (mode !== 'preview') return;
		const draft = $state.snapshot({ ...article, ...values(), files: allFiles() });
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

	// Sube la imagen del slot con su prefijo en el nombre; la anterior (si había) se borra al guardar.
	async function onuploadImage(slot: number, file: File) {
		if (file.size > IMAGE_MAX_BYTES) throw new Error('La imagen no puede superar 5 MB.');
		const { id, path } = await uploadFile(
			new File([file], IMAGE_PREFIXES[slot] + file.name, { type: file.type })
		);
		const old = images[slot];
		if (old) removed.push(old);
		images[slot] = { id, path, name: IMAGE_PREFIXES[slot] + file.name };
	}

	function removeImage(slot: number) {
		const old = images[slot];
		if (old) removed.push(old);
		images[slot] = null;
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
			const input = { ...values(), fileIds: allFiles().map((f) => f.id) };
			if (article) await updateArticle(article.id, input);
			else await createArticle(input);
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
		<ListInput label="Título" type="text" bind:value={title} />
		<li class="px-4 pt-2">
			<Segmented strong>
				<SegmentedButton
					type="button"
					active={mode === 'preview'}
					onclick={() => (mode = 'preview')}
				>
					Previsualizar
				</SegmentedButton>
				<SegmentedButton type="button" active={mode === 'edit'} onclick={() => (mode = 'edit')}>
					Editar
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
					<p class="text-danger">{preview.error}</p>
				{:else if preview}
					<ArticleFrame html={preview.html} showLoader={false} />
				{:else}
					<p class="text-sm">Cargando…</p>
				{/if}
			</li>
		{/if}
	</List>
	<BlockTitle>Imágenes</BlockTitle>
	<Block class="space-y-4">
		{#each images as image, i (i)}
			<div class="space-y-2">
				<div class="flex items-center justify-between gap-3">
					<p class="text-sm font-semibold">Imagen del producto (Vista {i + 1})</p>
					<div class="w-40 shrink-0">
						<FileUploader
							onupload={(file: File) => onuploadImage(i, file)}
							accept={IMAGE_TYPES}
							label={image ? 'Modificar' : 'Subir imagen'}
						/>
					</div>
				</div>
				{#if image}
					<div class="flex items-center gap-3">
						<img
							src={getFileUrl(image.path)}
							alt="Vista {i + 1}"
							class="h-16 w-16 rounded border object-cover"
						/>
						<button type="button" class="text-sm text-danger" onclick={() => removeImage(i)}>
							Quitar imagen
						</button>
					</div>
				{/if}
			</div>
		{/each}
	</Block>
	<BlockTitle>Archivos</BlockTitle>
	<Block class="space-y-2">
		<FileUploader {onupload} label="Agregar archivo" />
		<ul class="space-y-1 text-sm">
			{#each files as f (f.id)}
				<li class="flex items-center justify-between gap-2">
					<span class="truncate">{f.name}</span>
					<button type="button" class="text-danger" onclick={() => (toRemove = f)}>Quitar</button>
				</li>
			{/each}
		</ul>
		{#if error}<p class="text-danger">{error}</p>{/if}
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
