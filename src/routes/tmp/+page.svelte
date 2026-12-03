<!-- Ruta /tmp: página temporal para probar Supabase Storage. Lista pública de archivos; solo usuarios con sesión pueden subir (borrar cuando ya no haga falta). -->
<script lang="ts">
	import { onMount } from 'svelte';
	import FileUploader from '#lib/components/shared/FileUploader.svelte';
	import { auth } from '#lib/features/auth/auth.svelte.ts';
	import {
		uploadFile,
		getFileUrl,
		listFiles,
		type FileRow
	} from '#lib/features/storage/storage.ts';

	let files = $state<FileRow[]>([]);
	let error = $state('');

	const refresh = () =>
		listFiles().then(
			(rows) => (files = rows),
			(e) => (error = e instanceof Error ? e.message : 'Error al cargar los archivos')
		);

	onMount(refresh);

	async function onupload(file: File) {
		await uploadFile(file);
		await refresh();
	}
</script>

<div class="space-y-4 p-4">
	{#if auth.session}
		<FileUploader {onupload} />
	{:else if !auth.loading}
		<p>Inicia sesión para subir archivos.</p>
	{/if}
	{#if error}<p class="text-red-500">{error}</p>{/if}
	<ul class="space-y-1">
		{#each files as f (f.id)}
			<li>
				<a class="underline" href={getFileUrl(f.path)} target="_blank" rel="noreferrer">{f.name}</a>
			</li>
		{/each}
	</ul>
</div>
