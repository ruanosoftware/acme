<!-- Ruta /user/<user>/article/new: página protegida solo para su dueño (el usuario de la ruta) para crear un artículo: un dropdown elige la plantilla y muestra su formulario. -->
<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { auth } from '#lib/features/auth/auth.svelte.ts';
	import { ARTICLE_TEMPLATES } from '#lib/features/articles/templates/index.ts';
	import { List, ListInput } from 'konsta/svelte';

	let type = $state(ARTICLE_TEMPLATES[0].type);
	const Form = $derived(ARTICLE_TEMPLATES.find((t) => t.type === type)!.form);

	// Redirige cuando ya se sabe quién es el usuario: sin sesión a /login, si no es el dueño de la ruta a /.
	$effect(() => {
		if (auth.loading) return;
		if (!auth.session) void goto(resolve('/login'));
		else if (auth.session.user.id !== page.params.user) void goto(resolve('/'));
	});
</script>

{#if auth.session?.user.id === page.params.user}
	<div class="mx-auto w-full max-w-3xl">
		<List strongIos insetIos>
			<ListInput label="Plantilla" type="select" dropdown bind:value={type}>
				{#each ARTICLE_TEMPLATES as t (t.type)}
					<option value={t.type}>{t.label}</option>
				{/each}
			</ListInput>
		</List>
	</div>
	<Form />
{/if}
