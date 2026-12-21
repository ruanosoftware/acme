<!-- Componente reutilizable: diálogo modal con los datos del usuario (nombre, email, rol) y botón de cerrar sesión.
Es presentacional: recibe los datos ya cargados; `loading` y `error` muestran el estado de la consulta. Se cierra con el fondo, "Cerrar" o Escape. -->
<script lang="ts">
	import { Dialog, DialogButton } from 'konsta/svelte';

	let {
		opened,
		loading = false,
		error = '',
		name = '',
		email = '',
		role = '',
		onclose,
		onlogout
	}: {
		opened: boolean;
		loading?: boolean;
		error?: string;
		name?: string;
		email?: string;
		role?: string;
		onclose: () => unknown;
		onlogout: () => unknown;
	} = $props();

	const rows = $derived([
		{ label: 'Nombre', value: name || '—' },
		{ label: 'Email', value: email || '—' },
		{ label: 'Rol', value: role === 'admin' ? 'Administrador' : role ? 'Usuario' : '—' }
	]);
</script>

<svelte:window onkeydown={(e) => opened && e.key === 'Escape' && onclose()} />

{#snippet titleText()}Mi cuenta{/snippet}

<!-- El título va como snippet: con un string, Dialog de Konsta llama a `printText`, que no está definido en su build. -->
<Dialog {opened} title={titleText} onBackdropClick={onclose}>
	{#if loading}
		<p class="text-ink-muted">Cargando…</p>
	{:else if error}
		<p class="text-danger" role="alert">{error}</p>
	{:else}
		<dl class="flex flex-col gap-2 text-left">
			{#each rows as row (row.label)}
				<div>
					<dt class="text-xs text-ink-muted">{row.label}</dt>
					<dd class="break-words text-ink">{row.value}</dd>
				</div>
			{/each}
		</dl>
	{/if}
	{#snippet buttons()}
		<DialogButton class="!border !border-primary-700 !text-primary-700" onclick={onclose}>Cerrar</DialogButton>
		<DialogButton strong class="!bg-danger !text-white" onclick={onlogout}>Cerrar sesión</DialogButton>
	{/snippet}
</Dialog>
