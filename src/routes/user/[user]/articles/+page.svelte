<!-- Ruta /user/<user>/articles: página protegida para su dueño (el usuario de la ruta) o un admin. Tabla con los artículos del usuario; solo el dueño puede crear. -->
<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Breadcrumb from '#lib/components/shared/Breadcrumb.svelte';
	import ArticleTable from '#lib/components/shared/ArticleTable.svelte';
	import { auth } from '#lib/features/auth/auth.svelte.ts';

	const isOwner = $derived(!!auth.session && auth.session.user.id === page.params.user);
	const allowed = $derived(isOwner || auth.role === 'admin');

	// Redirige cuando ya se sabe quién es el usuario: sin sesión a /login, si no es el dueño de la ruta ni admin a /.
	$effect(() => {
		if (auth.loading) return;
		if (!auth.session) void goto(resolve('/login'));
		else if (!allowed && !auth.roleLoading) void goto(resolve('/'));
	});
</script>

{#if allowed}
	<main class="mx-auto max-w-5xl p-4">
		<Breadcrumb items={[{ label: 'Inicio', href: resolve('/') }, { label: 'Artículos' }]} />
		<div class="mb-4 flex items-center justify-between gap-2">
			<h1 class="text-xl font-semibold">Artículos</h1>
			{#if isOwner}
				<button
					type="button"
					class="rounded border px-3 py-1 text-sm"
					onclick={() => goto(resolve('/user/[user]/articles/new', { user: page.params.user! }))}
				>
					Crear Articulo
				</button>
			{/if}
		</div>

		{#key page.params.user}
			<ArticleTable userId={page.params.user} />
		{/key}
	</main>
{/if}
