<!-- Componente reutilizable: selector de archivo con estado de subida y error. Recibe la función que sube (onupload). -->
<script lang="ts">
	import { Button } from 'konsta/svelte';

	let {
		onupload,
		accept = '',
		label = 'Subir archivo'
	}: {
		onupload: (file: File) => Promise<unknown>;
		accept?: string;
		label?: string;
	} = $props();

	let input: HTMLInputElement;
	let busy = $state(false);
	let error = $state('');

	async function onchange() {
		const file = input.files?.[0];
		if (!file) return;
		busy = true;
		error = '';
		try {
			await onupload(file);
		} catch (e) {
			error = e instanceof Error ? e.message : 'Error al subir el archivo';
		} finally {
			busy = false;
			input.value = '';
		}
	}
</script>

<input bind:this={input} type="file" {accept} {onchange} hidden />
<Button type="button" onclick={() => input.click()} disabled={busy}>{busy ? 'Subiendo…' : label}</Button>
{#if error}<p class="text-red-500">{error}</p>{/if}
