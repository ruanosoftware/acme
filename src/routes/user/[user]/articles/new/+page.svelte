<!-- Ruta /user/<user>/articles/new: página protegida solo para su dueño (el usuario de la ruta) para crear un artículo: un dropdown elige el template (activo) y muestra su formulario. -->
<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { auth } from '#lib/features/auth/auth.svelte.ts';
	import ArticleForm from '#lib/features/articles/ArticleForm.svelte';
	import { listTemplates, type Template } from '#lib/features/templates/templates.ts';
	import { List, ListInput } from 'konsta/svelte';

	let templates = $state.raw<Template[]>([]);
	let templateId = $state('');
	let loading = $state(true);
	let error = $state('');
	const template = $derived(templates.find((t) => t.id === templateId));
	const isOwner = $derived(!!auth.session && auth.session.user.id === page.params.user);

	// Redirige cuando ya se sabe quién es el usuario: sin sesión a /login, si no es el dueño de la ruta a /.
	$effect(() => {
		if (auth.loading) return;
		if (!auth.session) void goto(resolve('/login'));
		else if (auth.session.user.id !== page.params.user) void goto(resolve('/'));
	});

	// Los templates solo se pueden leer con sesión.
	$effect(() => {
		if (!isOwner) return;
		listTemplates({ activeOnly: true })
			.then((rows) => {
				templates = rows;
				templateId = rows[0]?.id ?? '';
			})
			.catch((e: Error) => (error = e.message))
			.finally(() => (loading = false));
	});
</script>

{#if isOwner}
	{#if error}
		<p class="p-4 text-danger">{error}</p>
	{:else if loading}
		<p class="p-4 text-ink-muted">Cargando…</p>
	{:else if !template}
		<p class="p-4">Todavía no hay templates disponibles para crear artículos.</p>
	{:else}
		<div class="mx-auto w-full max-w-3xl">
			<List strongIos insetIos>
				<ListInput
					label="Template"
					type="select"
					dropdown
					info={template.description}
					bind:value={templateId}
				>
					{#each templates as t (t.id)}
						<option value={t.id}>{t.name}</option>
					{/each}
				</ListInput>
			</List>
		</div>
		<!-- Cada template tiene sus campos: al cambiarlo se empieza un formulario nuevo. -->
		{#key template.id}
			<ArticleForm {template} />
		{/key}
	{/if}
{/if}
