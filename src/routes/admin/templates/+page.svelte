<!-- Ruta /admin/templates: tabla de templates de artículos (solo admin) con crear, editar, activar/desactivar y borrar. -->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Breadcrumb from '#lib/components/shared/Breadcrumb.svelte';
	import ConfirmDialog from '#lib/components/shared/ConfirmDialog.svelte';
	import DeleteButton from '#lib/components/shared/DeleteButton.svelte';
	import EditButton from '#lib/components/shared/EditButton.svelte';
	import { auth } from '#lib/features/auth/auth.svelte.ts';
	import {
		listTemplates,
		removeTemplate,
		updateTemplate,
		type Template
	} from '#lib/features/templates/templates.ts';

	let templates = $state<Template[]>([]);
	let loading = $state(true);
	let error = $state('');
	let toDelete = $state<Template | null>(null); // template pendiente de confirmar en el popup

	// Redirige cuando ya se sabe quién es el usuario: sin sesión a /login, sin rol admin a /.
	$effect(() => {
		if (auth.loading || auth.roleLoading) return;
		if (!auth.session) void goto(resolve('/login'));
		else if (auth.role !== 'admin') void goto(resolve('/'));
	});

	$effect(() => {
		if (auth.role === 'admin') void run();
	});

	// Ejecuta la acción (si hay) y recarga la tabla.
	async function run(action?: () => Promise<unknown>) {
		loading = true;
		error = '';
		try {
			await action?.();
			templates = await listTemplates();
		} catch (e) {
			error = e instanceof Error ? e.message : 'Error inesperado';
		} finally {
			loading = false;
		}
	}

	async function confirmDelete() {
		if (!toDelete) return;
		const { id } = toDelete;
		await run(() => removeTemplate(id));
		toDelete = null;
	}
</script>

{#if auth.role === 'admin'}
	<main class="mx-auto max-w-5xl p-4">
		<Breadcrumb items={[{ label: 'Admin', href: resolve('/admin') }, { label: 'Templates' }]} />
		<div class="mb-4 flex items-center justify-between gap-2">
			<h1 class="text-xl font-semibold">Templates</h1>
			<button
				type="button"
				class="rounded border px-3 py-1 text-sm"
				onclick={() => goto(resolve('/admin/templates/[id]', { id: 'new' }))}
			>
				Crear template
			</button>
		</div>

		{#if error}
			<p class="mb-2 text-danger">{error}</p>
		{/if}

		<div class="overflow-x-auto">
			<table class="w-full text-left text-sm">
				<thead class="border-b font-semibold">
					<tr>
						<th class="p-2">Nombre</th>
						<th class="p-2">Descripción</th>
						<th class="p-2">Campos</th>
						<th class="p-2">Activo</th>
						<th class="p-2"></th>
					</tr>
				</thead>
				<tbody class:opacity-50={loading}>
					{#each templates as template (template.id)}
						<tr class="border-b">
							<td class="p-2">{template.name}</td>
							<td class="p-2">{template.description || '—'}</td>
							<td class="p-2">{template.fields.length}</td>
							<td class="p-2">{template.active ? 'Sí' : 'No'}</td>
							<td class="space-x-2 p-2 text-right whitespace-nowrap">
								<button
									type="button"
									class="rounded border px-3 py-1"
									disabled={loading}
									onclick={() =>
										run(() => updateTemplate(template.id, { active: !template.active }))}
								>
									{template.active ? 'Desactivar' : 'Activar'}
								</button>
								<EditButton
									onclick={() => goto(resolve('/admin/templates/[id]', { id: template.id }))}
								/>
								<DeleteButton onclick={() => (toDelete = template)} />
							</td>
						</tr>
					{:else}
						{#if !loading}
							<tr><td class="p-2" colspan="5">No hay templates.</td></tr>
						{/if}
					{/each}
				</tbody>
			</table>
		</div>
	</main>
	<ConfirmDialog
		opened={toDelete !== null}
		title="Borrar template"
		message={`¿Seguro que quieres borrar "${toDelete?.name ?? ''}"? Los artículos creados con él no cambian.`}
		confirmLabel="Borrar"
		busy={loading}
		onconfirm={confirmDelete}
		oncancel={() => (toDelete = null)}
	/>
{/if}
