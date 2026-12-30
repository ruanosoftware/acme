<!-- Slice articles: formulario para crear (con `template`) o editar (con `article`) un artículo. Los inputs salen de los campos del template
(texto o imagen); título, etiquetas y expiración son comunes a todos. Muestra una vista previa con los valores actuales.
Las imágenes se suben al momento: las que no terminan en el artículo se borran al guardar o al salir. Al guardar vuelve a /user/<user>/articles. -->
<script lang="ts">
	import { onDestroy, untrack } from 'svelte';
	import ArticleFrame from '#lib/components/shared/ArticleFrame.svelte';
	import Button from '#lib/components/shared/AppButton.svelte';
	import FileUploader from '#lib/components/shared/FileUploader.svelte';
	import TagInput from '#lib/components/shared/TagInput.svelte';
	import { auth } from '#lib/features/auth/auth.svelte.ts';
	import { getFileUrl, IMAGE_TYPES, uploadFile } from '#lib/features/storage/storage.ts';
	import type { Template } from '#lib/features/templates/templates.ts';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { Block, BlockTitle, List, ListInput } from 'konsta/svelte';
	import {
		createArticle,
		removeUnlinkedFiles,
		renderArticle,
		updateArticle,
		type Article,
		type ArticleImages
	} from './articles.ts';

	let props: { template: Template; article?: never } | { article: Article; template?: never } =
		$props();

	// Valor inicial de datetime-local (hora local) a partir de ms epoch.
	const toLocalInput = (ms: number | null) =>
		ms === null
			? ''
			: new Date(ms - new Date(ms).getTimezoneOffset() * 60000).toISOString().slice(0, 16);

	// Se leen una sola vez: la página vuelve a montar el formulario si cambia el template o el artículo.
	const { template, article } = untrack(() => ({ ...props }));
	const { liquid, fields } = article ?? template;
	const textFields = fields.filter((f) => f.type === 'text');
	const imageFields = fields.filter((f) => f.type === 'image');

	let title = $state(article?.title ?? '');
	let expires = $state(toLocalInput(article?.expires_at ?? null)); // vacío = no expira
	let labels = $state<string[]>([...(article?.labels ?? [])]);
	let texts = $state<Record<string, string>>(
		Object.fromEntries(textFields.map((f) => [f.key, article?.data[f.key] ?? '']))
	);
	let images = $state<ArticleImages>({ ...article?.images });
	let busy = $state(false);
	let error = $state('');

	// Archivos que pueden quedar sin uso: los que ya tenía el artículo y los subidos en esta edición.
	const original = Object.values(article?.images ?? {});
	const uploaded: ArticleImages[string][] = [];
	let saved = false;
	let destroyed = false;

	const values = () => ({
		title: title.trim(),
		expires_at: expires ? new Date(expires).getTime() : null,
		labels: $state.snapshot(labels),
		data: Object.fromEntries(
			Object.entries(texts)
				.map(([key, text]) => [key, text.trim()])
				.filter(([, text]) => text)
		) as Record<string, string>,
		images: $state.snapshot(images)
	});

	// Vista previa: se renderiza con los valores actuales poco después de dejar de escribir.
	let preview = $state<{ html: string } | { error: string } | null>(null);
	$effect(() => {
		const draft = {
			...values(),
			liquid,
			fields,
			created_at: article?.created_at ?? new Date().toISOString()
		};
		let stale = false;
		const timer = setTimeout(() => {
			renderArticle(draft).then(
				(html) => !stale && (preview = { html }),
				(err) =>
					!stale && (preview = { error: err instanceof Error ? err.message : 'Error inesperado' })
			);
		}, 300);
		return () => {
			stale = true;
			clearTimeout(timer);
		};
	});

	async function onupload(key: string, file: File) {
		const image = await uploadFile(file, article?.user_id);
		uploaded.push(image);
		// Si se salió del formulario durante la subida, ya no hay dónde usarla.
		if (destroyed) await removeUnlinkedFiles([image]);
		else images[key] = image;
	}

	// Al salir sin guardar se borran las subidas de esta edición (si se está guardando, lo decide `submit`).
	onDestroy(() => {
		destroyed = true;
		if (!saved && !busy) void removeUnlinkedFiles(uploaded).catch(() => {});
	});

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		error = '';
		const input = values();
		const missing = fields.filter((f) => f.required && !input.data[f.key] && !input.images[f.key]);
		if (!input.title) error = 'El título es obligatorio.';
		else if (missing.length) error = `Falta completar: ${missing.map((f) => f.label).join(', ')}.`;
		if (error) return;
		busy = true;
		try {
			if (article) await updateArticle(article.id, input);
			else await createArticle(template.id, input);
			saved = true;
			// Las imágenes reemplazadas o quitadas. Si falla no se avisa: el artículo ya está guardado y las borra la Limpieza.
			await removeUnlinkedFiles([...original, ...uploaded]).catch(() => {});
			if (!destroyed)
				await goto(
					resolve('/user/[user]/articles', { user: article?.user_id ?? auth.session!.user.id })
				);
		} catch (err) {
			error = err instanceof Error ? err.message : 'Error inesperado';
			if (destroyed && !saved) await removeUnlinkedFiles(uploaded).catch(() => {});
		} finally {
			busy = false;
		}
	}
</script>

<form onsubmit={submit} class="mx-auto w-full max-w-3xl">
	<BlockTitle>
		{article ? 'Editar artículo' : 'Crear artículo'}
		{#if article?.template_name}
			<span class="ml-2 rounded-full border px-2 py-0.5 text-xs font-normal">
				{article.template_name}
			</span>
		{/if}
	</BlockTitle>
	<List strongIos insetIos>
		<ListInput label="Título *" type="text" bind:value={title} required />
		{#each textFields as field (field.key)}
			<ListInput
				label={field.required ? `${field.label} *` : field.label}
				type={field.multiline ? 'textarea' : 'text'}
				inputStyle={field.multiline ? 'height: 8rem' : ''}
				placeholder={field.example}
				bind:value={texts[field.key]}
				required={field.required}
			/>
		{/each}
		<TagInput bind:tags={labels} />
		<ListInput label="Expira (opcional)" type="datetime-local" bind:value={expires} />
	</List>

	{#if imageFields.length}
		<BlockTitle>Imágenes</BlockTitle>
		<Block class="space-y-4">
			{#each imageFields as field (field.key)}
				{@const image = images[field.key]}
				<div class="space-y-2">
					<div class="flex items-center justify-between gap-3">
						<p class="text-sm font-semibold">{field.label}{field.required ? ' *' : ''}</p>
						<div class="w-40 shrink-0">
							<FileUploader
								onupload={(file: File) => onupload(field.key, file)}
								accept={IMAGE_TYPES.join(',')}
								label={image ? 'Modificar' : 'Subir imagen'}
							/>
						</div>
					</div>
					{#if image}
						<div class="flex items-center gap-3">
							<img
								src={getFileUrl(image.path)}
								alt={field.label}
								class="h-16 w-16 rounded border object-cover"
							/>
							<button
								type="button"
								class="text-sm text-danger"
								onclick={() => delete images[field.key]}
							>
								Quitar imagen
							</button>
						</div>
					{/if}
				</div>
			{/each}
		</Block>
	{/if}

	<BlockTitle>Vista previa</BlockTitle>
	<Block>
		{#if preview && 'error' in preview}
			<p class="text-danger">{preview.error}</p>
		{:else if preview}
			<ArticleFrame html={preview.html} showLoader={false} />
		{:else}
			<p class="text-sm">Cargando…</p>
		{/if}
	</Block>

	<Block class="space-y-2">
		{#if error}<p class="text-danger" role="alert">{error}</p>{/if}
		<Button type="submit" disabled={busy}>{busy ? 'Guardando…' : 'Guardar'}</Button>
	</Block>
</form>
