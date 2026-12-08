<!-- Menú desplegable del header (botón hamburguesa). Recibe los enlaces en `items` y una acción de cerrar sesión (onlogout). -->
<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Path } from '$app/types';

	let { items, onlogout }: { items: { label: string; href: Path }[]; onlogout: () => unknown } =
		$props();

	let open = $state(false);
	let button: HTMLButtonElement;
	let top = $state(0);
	let right = $state(0);

	// El Navbar recorta su contenido (overflow), así que el menú se mueve a <body> y se posiciona con coordenadas fijas.
	function portal(node: HTMLElement) {
		document.body.appendChild(node);
		return { destroy: () => node.remove() };
	}

	function toggle(e: MouseEvent) {
		e.stopPropagation();
		if (!open) {
			const r = button.getBoundingClientRect();
			top = r.bottom + 4;
			right = window.innerWidth - r.right;
		}
		open = !open;
	}
</script>

<svelte:window onclick={() => (open = false)} />

<div>
	<button
		type="button"
		aria-label="Menú"
		aria-expanded={open}
		class="p-2 text-2xl leading-none"
		bind:this={button}
		onclick={toggle}
	>
		☰
	</button>
	{#if open}
		<nav
			use:portal
			style="top: {top}px; right: {right}px"
			class="fixed z-50 flex min-w-40 flex-col rounded-lg bg-white py-1 text-black shadow-lg"
		>
			{#each items as item (item.href)}
				<a class="px-4 py-2 hover:bg-gray-100" href={resolve(item.href)}>{item.label}</a>
			{/each}
			<button type="button" class="px-4 py-2 text-left hover:bg-gray-100" onclick={onlogout}>
				Cerrar
			</button>
		</nav>
	{/if}
</div>
