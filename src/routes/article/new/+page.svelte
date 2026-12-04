<!-- Ruta /article/new: página protegida (sin sesión redirige a /login) con el formulario para crear un artículo:
nombre, expiración opcional, etiquetas separadas por comas y archivos subidos en el momento. Al guardar vuelve a /article. -->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { Block, BlockTitle, Button, List, ListInput } from 'konsta/svelte';
	import FileUploader from '#lib/components/shared/FileUploader.svelte';
	import { auth } from '#lib/features/auth/auth.svelte.ts';
	import { createArticle } from '#lib/features/articles/articles.ts';
	import { uploadFile } from '#lib/features/storage/storage.ts';

	let name = $state('');
	let expires = $state(''); // valor de datetime-local; vacío = no expira
	let labelsText = $state('');
	let files = $state<{ id: string; name: string }[]>([]);
	let busy = $state(false);
	let error = $state('');

	// Redirige cuando ya se sabe si hay sesión.
	$effect(() => {
		if (!auth.loading && !auth.session) void goto(resolve('/login'));
	});

	async function onupload(file: File) {
		const { id } = await uploadFile(file);
		files.push({ id, name: file.name });
	}

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		busy = true;
		error = '';
		try {
			const labels = [
				...new Set(
					labelsText
						.split(',')
						.map((l) => l.trim())
						.filter(Boolean)
				)
			];
			await createArticle({
				name: name.trim(),
				expires_at: expires ? new Date(expires).getTime() : null,
				labels,
				fileIds: files.map((f) => f.id)
			});
			await goto(resolve('/article'));
		} catch (err) {
			error = err instanceof Error ? err.message : 'Error inesperado';
		} finally {
			busy = false;
		}
	}
</script>

{#if auth.session}
	<form onsubmit={submit} class="mx-auto w-full max-w-md">
		<BlockTitle>Crear artículo</BlockTitle>
		<List strongIos insetIos>
			<ListInput label="Nombre" type="text" bind:value={name} required />
			<ListInput label="Expira (opcional)" type="datetime-local" bind:value={expires} />
			<ListInput
				label="Etiquetas"
				type="text"
				placeholder="separadas por comas"
				bind:value={labelsText}
			/>
		</List>
		<Block class="space-y-2">
			<FileUploader {onupload} label="Agregar archivo" />
			<ul class="list-disc pl-5 text-sm">
				{#each files as f (f.id)}<li>{f.name}</li>{/each}
			</ul>
			{#if error}<p class="text-red-500">{error}</p>{/if}
			<Button type="submit" disabled={busy}>{busy ? 'Guardando…' : 'Guardar'}</Button>
		</Block>
	</form>
{/if}
