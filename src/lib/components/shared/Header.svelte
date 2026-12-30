<!-- Header de la app (spec: docs/header_req.md): ícono + nombre a la izquierda, buscador (centro en escritorio, ícono que abre una barra en móvil) y, a la derecha, "Ingresar" sin sesión o avatar con iniciales y hamburguesa con sesión. El menú es un desplegable en escritorio (≥768px) y un panel lateral con overlay en móvil. Recibe los ítems del menú y las acciones; no conoce la sesión. -->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { Path } from '$app/types';
	import icon from '#lib/assets/icon.png';

	let {
		appName = 'Acme',
		items,
		initials = '',
		onprofile,
		onlogout
	}: {
		appName?: string;
		items: { label: string; href: Path }[];
		initials?: string; // vacío = sin sesión (se muestra "Ingresar" en lugar del avatar y la hamburguesa)
		onprofile?: () => unknown; // se pulsó el avatar (el padre muestra los datos del usuario)
		onlogout?: () => unknown;
	} = $props();

	let open = $state(false);
	let searchOpen = $state(false); // barra de búsqueda en móvil
	let query = $state(page.url.searchParams.get('q') ?? '');
	let desktopInput: HTMLInputElement | undefined = $state();
	let mobileInput: HTMLInputElement | undefined = $state();

	const isActive = (href: Path) => {
		const target = resolve(href);
		return target === '/' ? page.url.pathname === '/' : page.url.pathname.startsWith(target);
	};

	const ring = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300';

	/** Busca en el inicio por nombre o etiqueta (el filtro lo aplica la lista). */
	function search(e: SubmitEvent) {
		e.preventDefault();
		const q = query.trim();
		searchOpen = false;
		void goto(q ? resolve(`/?q=${encodeURIComponent(q)}`) : resolve('/'));
	}

	function openMobileSearch() {
		open = false;
		searchOpen = !searchOpen;
		if (searchOpen) setTimeout(() => mobileInput?.focus(), 0);
	}

	function onkeydown(e: KeyboardEvent) {
		if (e.key === 'Escape') {
			open = false;
			searchOpen = false;
		} else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
			// Ctrl/Cmd K enfoca el buscador (en móvil abre la barra)
			e.preventDefault();
			if (desktopInput?.offsetParent) desktopInput.focus();
			else openMobileSearch();
		}
	}
</script>

<svelte:window {onkeydown} />

{#snippet searchField(setInput: (el: HTMLInputElement) => void, label: string)}
	<form role="search" onsubmit={search} class="relative w-full">
		<svg
			class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-muted"
			width="20"
			height="20"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="2"
			stroke-linecap="round"
			aria-hidden="true"
		>
			<circle cx="11" cy="11" r="7" />
			<path d="M20 20l-3.5-3.5" />
		</svg>
		<input
			type="search"
			name="q"
			aria-label={label}
			placeholder="Buscar artículos"
			bind:value={query}
			{@attach setInput}
			class="h-11 w-full rounded-xl border border-border bg-bg pr-16 pl-10 text-ink placeholder:text-ink-muted {ring}"
		/>
		<kbd
			class="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded-md border border-border px-1.5 py-0.5 text-xs text-ink-muted md:block"
		>
			Ctrl K
		</kbd>
	</form>
{/snippet}

<header class="sticky top-0 z-40 border-b border-border bg-surface">
	<div class="flex h-16 items-center gap-3 px-4 md:h-[72px] md:px-6">
		<a href={resolve('/')} class="flex items-center gap-2.5 rounded-lg {ring}">
			<img src={icon} alt="" width="36" height="36" class="size-9" />
			<span class="font-display text-xl font-semibold text-ink">{appName}</span>
		</a>

		<!-- Buscador de escritorio (centro) -->
		<div class="mx-auto hidden w-full max-w-[440px] md:block">
			{@render searchField((el) => (desktopInput = el), 'Buscar')}
		</div>

		<div class="ml-auto flex items-center gap-3 md:ml-0">
			<!-- Buscador en móvil: el ícono abre una barra bajo el header -->
			<button
				type="button"
				aria-label="Buscar"
				aria-expanded={searchOpen}
				class="flex size-11 items-center justify-center rounded-xl text-primary-700 hover:bg-primary-50 md:hidden {ring} {searchOpen
					? 'bg-primary-50'
					: ''}"
				onclick={openMobileSearch}
			>
				<svg
					width="24"
					height="24"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
					aria-hidden="true"
				>
					<circle cx="11" cy="11" r="7" />
					<path d="M20 20l-3.5-3.5" />
				</svg>
			</button>
			{#if initials}
				<button
					type="button"
					class="hover:bg-secondary-100 flex size-10 items-center justify-center rounded-full bg-secondary-50 text-sm font-semibold text-secondary-700 {ring}"
					aria-label="Ver datos del usuario"
					aria-haspopup="dialog"
					onclick={() => {
						open = false;
						searchOpen = false;
						onprofile?.();
					}}
				>
					{initials}
				</button>
				<button
					type="button"
					aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
					aria-expanded={open}
					aria-controls="menu-principal"
					class="flex size-11 shrink-0 items-center justify-center rounded-xl text-primary-700 hover:bg-primary-50 {ring} {open
						? 'bg-primary-50'
						: ''}"
					onclick={() => {
						searchOpen = false;
						open = !open;
					}}
				>
					<svg
						width="24"
						height="24"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						aria-hidden="true"
					>
						<path d={open ? 'M6 6l12 12M18 6L6 18' : 'M4 7h16M4 12h11M4 17h16'} />
					</svg>
				</button>
			{:else}
				<a
					href={resolve('/login')}
					aria-label="Ingresar"
					class="inline-flex size-11 items-center justify-center rounded-xl bg-primary-500 font-medium text-ink hover:bg-primary-700 hover:text-white md:w-auto md:px-5 {ring}"
				>
					<!-- En móvil solo el ícono; desde md, el texto -->
					<svg
						class="md:hidden"
						width="24"
						height="24"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
						aria-hidden="true"
					>
						<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3" />
					</svg>
					<span class="hidden md:inline">Ingresar</span>
				</a>
			{/if}
		</div>
	</div>

	{#if searchOpen}
		<div class="px-4 pb-3 md:hidden">
			{@render searchField((el) => (mobileInput = el), 'Buscar')}
		</div>
	{/if}
</header>

{#if open && initials}
	<!-- Overlay: cierra el menú al tocarlo (tinte solo en móvil) -->
	<button
		type="button"
		aria-label="Cerrar menú"
		tabindex="-1"
		class="fixed inset-x-0 top-16 bottom-0 z-40 cursor-default bg-ink/35 md:top-0 md:bg-transparent"
		onclick={() => (open = false)}
	></button>
	<nav
		id="menu-principal"
		aria-label="Menú principal"
		class="fixed top-16 right-0 bottom-0 z-50 flex w-[300px] flex-col gap-1 overflow-y-auto border-l border-border bg-surface p-3 md:top-[84px] md:right-6 md:bottom-auto md:w-[280px] md:rounded-2xl md:border md:shadow-lg"
	>
		{#each items as item (item.href)}
			{@const active = isActive(item.href)}
			<a
				href={resolve(item.href)}
				aria-current={active ? 'page' : undefined}
				class="flex h-12 items-center gap-3 rounded-xl px-3 hover:bg-primary-50 md:h-11 md:rounded-[10px] {ring} {active
					? 'bg-primary-50 font-semibold text-primary-700'
					: 'text-ink'}"
				onclick={() => (open = false)}
			>
				<span class="size-2 rounded-full {active ? 'bg-primary-500' : 'bg-transparent'}"></span>
				{item.label}
			</a>
		{/each}

		{#if initials}
			<div class="mt-auto flex flex-col gap-2 border-t border-border pt-3">
				<button
					type="button"
					class="flex h-12 items-center rounded-xl px-3 text-left text-ink-muted hover:bg-primary-50 md:h-11 {ring}"
					onclick={() => {
						open = false;
						onlogout?.();
					}}
				>
					Salir
				</button>
			</div>
		{/if}
	</nav>
{/if}
