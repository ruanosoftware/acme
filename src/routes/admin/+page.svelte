<!-- Ruta /admin: página protegida solo para usuarios con rol admin; enlaza a las secciones de administración (el header y footer vienen del layout). -->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { auth } from '#lib/features/auth/auth.svelte.ts';

	// Redirige cuando ya se sabe quién es el usuario: sin sesión a /login, sin rol admin a /.
	$effect(() => {
		if (auth.loading || auth.roleLoading) return;
		if (!auth.session) void goto(resolve('/login'));
		else if (auth.role !== 'admin') void goto(resolve('/'));
	});
</script>

{#if auth.role === 'admin'}
	<main class="mx-auto flex max-w-5xl flex-col gap-2 p-4">
		<a class="text-secondary-500 underline" href={resolve('/admin/articles')}>Artículos</a>
		<a class="text-secondary-500 underline" href={resolve('/admin/users')}>Usuarios</a>
		<a class="text-secondary-500 underline" href={resolve('/admin/templates')}>Templates</a>
	</main>
{/if}
