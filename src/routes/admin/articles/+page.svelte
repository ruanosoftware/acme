<!-- Ruta /admin/articles: lista completa de artículos de todos los usuarios, incluidos los expirados (solo admin), con editar y borrar. -->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import ArticleTable from '#lib/components/shared/ArticleTable.svelte';
	import Breadcrumb from '#lib/components/shared/Breadcrumb.svelte';
	import { auth } from '#lib/features/auth/auth.svelte.ts';

	// Redirige cuando ya se sabe quién es el usuario: sin sesión a /login, sin rol admin a /.
	$effect(() => {
		if (auth.loading || auth.roleLoading) return;
		if (!auth.session) void goto(resolve('/login'));
		else if (auth.role !== 'admin') void goto(resolve('/'));
	});
</script>

{#if auth.role === 'admin'}
	<main class="mx-auto max-w-5xl p-4">
		<Breadcrumb items={[{ label: 'Admin', href: resolve('/admin') }, { label: 'Artículos' }]} />
		<h1 class="mb-4 text-xl font-semibold">Artículos</h1>
		<ArticleTable />
	</main>
{/if}
