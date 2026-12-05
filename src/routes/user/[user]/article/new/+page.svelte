<!-- Ruta /user/<user>/article/new: página protegida solo para su dueño (el usuario de la ruta) con el formulario para crear un artículo. -->
<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { auth } from '#lib/features/auth/auth.svelte.ts';
	import ArticleForm from '#lib/features/articles/ArticleForm.svelte';

	// Redirige cuando ya se sabe quién es el usuario: sin sesión a /login, si no es el dueño de la ruta a /.
	$effect(() => {
		if (auth.loading) return;
		if (!auth.session) void goto(resolve('/login'));
		else if (auth.session.user.id !== page.params.user) void goto(resolve('/'));
	});
</script>

{#if auth.session?.user.id === page.params.user}
	<ArticleForm />
{/if}
