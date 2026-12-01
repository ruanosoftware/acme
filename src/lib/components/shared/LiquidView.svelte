<!-- Componente reutilizable: renderiza una plantilla Liquid con datos y muestra el HTML sanitizado. -->
<script lang="ts">
	import DOMPurify from 'dompurify';
	import { render } from '../../shared/liquid';

	let {
		template,
		data = {},
		class: className = ''
	}: { template: string; data?: Record<string, unknown>; class?: string } = $props();

	let html = $state('');
	let error = $state('');

	$effect(() => {
		const t = template;
		const d = data;
		render(t, d)
			.then((out) => {
				html = DOMPurify.sanitize(out);
				error = '';
			})
			.catch((e: unknown) => {
				error = e instanceof Error ? e.message : String(e);
			});
	});
</script>

{#if error}
	<p class="text-red-600">{error}</p>
{:else}
	<!-- eslint-disable-next-line svelte/no-at-html-tags -->
	<div class={className}>{@html html}</div>
{/if}
