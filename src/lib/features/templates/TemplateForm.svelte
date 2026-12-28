<!-- Slice templates: formulario del admin para crear (sin `template`) o editar (con `template`) un template: nombre, descripción, activo,
lista ordenada de campos (texto o imagen) y Liquid con vista previa (usa los textos de ejemplo). Al guardar vuelve a /admin/templates. -->
<script lang="ts">
	import { untrack } from 'svelte';
	import Button from '#lib/components/shared/AppButton.svelte';
	import TemplateEditor from '#lib/components/shared/TemplateEditor.svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { Block, BlockTitle, List, ListInput } from 'konsta/svelte';
	import {
		createTemplate,
		renderExample,
		updateTemplate,
		validateFields,
		type Template,
		type TemplateField
	} from './templates.ts';

	let props: { template?: Template } = $props();
	const template = untrack(() => props.template); // se lee una sola vez, al montar

	let name = $state(template?.name ?? '');
	let description = $state(template?.description ?? '');
	let active = $state(template?.active ?? false);
	let liquid = $state(template?.liquid ?? '');
	let fields = $state<TemplateField[]>(structuredClone(template?.fields ?? []));
	let busy = $state(false);
	let error = $state('');

	const inputClass = 'w-full rounded border border-border bg-transparent px-2 py-1';

	function addField() {
		fields.push({
			key: '',
			label: '',
			type: 'text',
			multiline: false,
			required: false,
			example: ''
		});
	}

	function move(i: number, by: number) {
		const [field] = fields.splice(i, 1);
		fields.splice(i + by, 0, field);
	}

	// Propone la clave a partir de la etiqueta ("Precio anterior" → precio_anterior) si todavía está vacía.
	function suggestKey(field: TemplateField) {
		field.key ||= field.label
			.normalize('NFD')
			.replace(/[\u0300-\u036f]/g, '')
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, '_')
			.replace(/^[^a-z]+|_+$/g, '');
	}

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		error = name.trim() ? (validateFields(fields) ?? '') : 'El nombre es obligatorio.';
		if (error) return;
		busy = true;
		try {
			const input = {
				name: name.trim(),
				description: description.trim(),
				active,
				liquid,
				fields: $state.snapshot(fields).map((f) => ({ ...f, label: f.label.trim() }))
			};
			await renderExample(input); // un Liquid con errores no se guarda
			if (template) await updateTemplate(template.id, input);
			else await createTemplate(input);
			await goto(resolve('/admin/templates'));
		} catch (err) {
			error = err instanceof Error ? err.message : 'Error inesperado';
		} finally {
			busy = false;
		}
	}
</script>

<form onsubmit={submit} class="mx-auto w-full max-w-3xl">
	<BlockTitle>{template ? 'Editar template' : 'Crear template'}</BlockTitle>
	{#if template}
		<Block>
			<p class="text-sm text-ink-muted">
				Los cambios se aplican a los artículos nuevos; los ya creados no cambian.
			</p>
		</Block>
	{/if}
	<List strongIos insetIos>
		<ListInput label="Nombre *" type="text" bind:value={name} required />
		<ListInput label="Descripción" type="text" bind:value={description} />
		<li class="px-4 py-2">
			<label class="flex items-center gap-2 text-sm">
				<input type="checkbox" bind:checked={active} />
				Activo (se ofrece al crear artículos)
			</label>
		</li>
	</List>

	<BlockTitle>Campos</BlockTitle>
	<Block class="space-y-3">
		<p class="text-sm text-ink-muted">
			Título, etiquetas y expiración ya están en todos los artículos: no hace falta agregarlos.
		</p>
		{#each fields as field, i (field)}
			<fieldset class="space-y-2 rounded border border-border p-3 text-sm">
				<div class="grid gap-2 sm:grid-cols-3">
					<label>
						<span class="text-xs opacity-60">Etiqueta</span>
						<input
							type="text"
							class={inputClass}
							bind:value={field.label}
							onblur={() => suggestKey(field)}
						/>
					</label>
					<label>
						<span class="text-xs opacity-60">Clave</span>
						<input type="text" class={inputClass} bind:value={field.key} autocapitalize="none" />
					</label>
					<label>
						<span class="text-xs opacity-60">Tipo</span>
						<select class={inputClass} bind:value={field.type}>
							<option value="text">Texto</option>
							<option value="image">Imagen</option>
						</select>
					</label>
				</div>
				{#if field.type === 'text'}
					<label class="block">
						<span class="text-xs opacity-60">Ejemplo</span>
						<textarea class={inputClass} rows={field.multiline ? 3 : 1} bind:value={field.example}
						></textarea>
					</label>
				{/if}
				<div class="flex flex-wrap items-center gap-4">
					<label class="flex items-center gap-1">
						<input type="checkbox" bind:checked={field.required} /> Obligatorio
					</label>
					{#if field.type === 'text'}
						<label class="flex items-center gap-1">
							<input type="checkbox" bind:checked={field.multiline} /> Varias líneas
						</label>
					{/if}
					{#if field.key}
						<code class="text-xs text-ink-muted">
							{`{{ data.${field.key}${field.type === 'image' ? '.url' : ''} }}`}
						</code>
					{/if}
					<span class="ml-auto flex items-center gap-3">
						<button
							type="button"
							class="disabled:opacity-40"
							aria-label="Subir campo {field.label}"
							disabled={i === 0}
							onclick={() => move(i, -1)}
						>
							↑
						</button>
						<button
							type="button"
							class="disabled:opacity-40"
							aria-label="Bajar campo {field.label}"
							disabled={i === fields.length - 1}
							onclick={() => move(i, 1)}
						>
							↓
						</button>
						<button type="button" class="text-danger" onclick={() => fields.splice(i, 1)}>
							Quitar
						</button>
					</span>
				</div>
			</fieldset>
		{/each}
		<button type="button" class="text-sm text-secondary-500" onclick={addField}>
			+ Agregar campo
		</button>
	</Block>

	<BlockTitle>Estructura</BlockTitle>
	<List strongIos insetIos>
		<TemplateEditor
			bind:value={liquid}
			label="Liquid"
			render={(text: string) => renderExample({ liquid: text, fields })}
		/>
	</List>

	<Block class="space-y-2">
		{#if error}<p class="text-danger" role="alert">{error}</p>{/if}
		<Button type="submit" disabled={busy}>{busy ? 'Guardando…' : 'Guardar'}</Button>
	</Block>
</form>
