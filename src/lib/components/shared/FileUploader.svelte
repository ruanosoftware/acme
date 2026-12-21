<!-- Componente reutilizable: selector de archivo con icono de subida (SVG inline), estado de subida y error. Recibe la función que sube (onupload). -->
<script lang="ts">
	import Button from '#lib/components/shared/AppButton.svelte';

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
<Button type="button" onclick={() => input.click()} disabled={busy}>
	<span class="inline-flex items-center justify-center gap-2">
		<svg
			xmlns="http://www.w3.org/2000/svg"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
			class="h-4 w-4 shrink-0"
			aria-hidden="true"
		>
			<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
			<path d="m17 8-5-5-5 5" />
			<path d="M12 3v12" />
		</svg>
		{busy ? 'Subiendo…' : label}
	</span>
</Button>
{#if error}<p class="text-danger">{error}</p>{/if}
