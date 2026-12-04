<!-- Ruta /admin/users: tabla de usuarios (solo admin), paginada en servidor de 20 en 20. -->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { auth } from '#lib/features/auth/auth.svelte.ts';
	import { listUsersPage, USERS_PAGE_SIZE, type UserProfile } from '#lib/features/users/users.ts';

	let page = $state(0);
	let users = $state<UserProfile[]>([]);
	let total = $state(0);
	let loading = $state(false);
	let error = $state('');

	const pages = $derived(Math.max(1, Math.ceil(total / USERS_PAGE_SIZE)));

	// Redirige cuando ya se sabe quién es el usuario: sin sesión a /login, sin rol admin a /.
	$effect(() => {
		if (auth.loading || auth.roleLoading) return;
		if (!auth.session) void goto(resolve('/login'));
		else if (auth.role !== 'admin') void goto(resolve('/'));
	});

	// Carga la página actual al entrar y cada vez que cambia `page`.
	$effect(() => {
		if (auth.role !== 'admin') return;
		const current = page;
		loading = true;
		error = '';
		listUsersPage(current)
			.then((res) => {
				if (current !== page) return;
				users = res.users;
				total = res.total;
			})
			.catch((e: Error) => {
				if (current === page) error = e.message;
			})
			.finally(() => {
				if (current === page) loading = false;
			});
	});
</script>

{#if auth.role === 'admin'}
	<main class="p-4">
		<h1 class="mb-4 text-xl font-semibold">Usuarios</h1>

		{#if error}
			<p class="mb-2 text-red-600">{error}</p>
		{/if}

		<div class="overflow-x-auto">
			<table class="w-full text-left text-sm">
				<thead class="border-b font-semibold">
					<tr>
						<th class="p-2">Nombre</th>
						<th class="p-2">Apellido</th>
						<th class="p-2">Rol</th>
					</tr>
				</thead>
				<tbody class:opacity-50={loading}>
					{#each users as user (user.id)}
						<tr class="border-b">
							<td class="p-2">{user.firstname || '—'}</td>
							<td class="p-2">{user.lastname || '—'}</td>
							<td class="p-2">{user.role}</td>
						</tr>
					{:else}
						{#if !loading}
							<tr><td class="p-2" colspan="3">No hay usuarios.</td></tr>
						{/if}
					{/each}
				</tbody>
			</table>
		</div>

		<div class="mt-4 flex items-center justify-between gap-2 text-sm">
			<button
				type="button"
				class="rounded border px-3 py-1 disabled:opacity-40"
				disabled={page === 0 || loading}
				onclick={() => page--}
			>
				Anterior
			</button>
			<span>Página {page + 1} de {pages} · {total} usuarios</span>
			<button
				type="button"
				class="rounded border px-3 py-1 disabled:opacity-40"
				disabled={page + 1 >= pages || loading}
				onclick={() => page++}
			>
				Siguiente
			</button>
		</div>
	</main>
{/if}
