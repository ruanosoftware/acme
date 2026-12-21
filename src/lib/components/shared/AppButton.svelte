<!-- Botón de la app: el Button de Konsta con los colores primarios (naranja) de la paleta por defecto, para todas sus variantes
(relleno, tonal, outline y clear). Acepta las mismas props que Button de Konsta. -->
<script lang="ts">
	import { Button } from 'konsta/svelte';
	import type { Snippet } from 'svelte';

	// Las props se pasan tal cual a Button (Konsta no exporta tipos de props utilizables).
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	let { children, ...props }: { children?: Snippet; [key: string]: any } = $props();

	const colors = {
		textMaterial: 'text-primary-700',
		fillTextMaterial: 'text-white',
		fillBgMaterial: 'bg-primary-700',
		fillTouchRipple: 'touch-ripple-white',
		outlineBorderMaterial: 'border-primary-700',
		tonalBgMaterial: 'bg-primary-50',
		tonalTextMaterial: 'text-primary-700',
		touchRipple: 'touch-ripple-primary-700'
	};
</script>

<Button {colors} {...props}>{@render children?.()}</Button>
