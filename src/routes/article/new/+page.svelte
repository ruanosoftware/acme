<!-- Ruta /article/new: página protegida (sin sesión redirige a /login) con el formulario para crear un artículo. -->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { auth } from '#lib/features/auth/auth.svelte.ts';
	import ArticleForm from '#lib/features/articles/ArticleForm.svelte';

	// Redirige cuando ya se sabe si hay sesión.
	$effect(() => {
		if (!auth.loading && !auth.session) void goto(resolve('/login'));
	});
</script>

{#if auth.session}
	<ArticleForm />
{/if}
