<!-- Ruta /admin/templates/<id> (solo admin): editar un template, o crearlo si <id> es "new". Si no existe, vuelve a /admin/templates. -->
<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Breadcrumb from '#lib/components/shared/Breadcrumb.svelte';
	import { auth } from '#lib/features/auth/auth.svelte.ts';
	import TemplateForm from '#lib/features/templates/TemplateForm.svelte';
	import { getTemplate, type Template } from '#lib/features/templates/templates.ts';

	const isNew = $derived(page.params.id === 'new');
	let template = $state.raw<Template | null>(null);
	let error = $state('');

	// Redirige cuando ya se sabe quién es el usuario: sin sesión a /login, sin rol admin a /.
	$effect(() => {
		if (auth.loading || auth.roleLoading) return;
		if (!auth.session) void goto(resolve('/login'));
		else if (auth.role !== 'admin') void goto(resolve('/'));
	});

	$effect(() => {
		if (auth.role !== 'admin' || isNew) return;
		getTemplate(page.params.id!).then(
			(t) => {
				if (t) template = t;
				else void goto(resolve('/admin/templates'));
			},
			(e: Error) => (error = e.message)
		);
	});
</script>

{#if auth.role === 'admin'}
	{#if error}
		<p class="p-4 text-danger">{error}</p>
	{:else if isNew || template}
		<div class="mx-auto w-full max-w-3xl px-4 pt-4">
			<Breadcrumb
				items={[
					{ label: 'Admin', href: resolve('/admin') },
					{ label: 'Templates', href: resolve('/admin/templates') },
					{ label: template?.name ?? 'Nuevo' }
				]}
			/>
		</div>
		<TemplateForm template={template ?? undefined} />
	{/if}
{/if}
