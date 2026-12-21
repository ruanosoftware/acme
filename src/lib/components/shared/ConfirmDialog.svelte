<!-- Componente reutilizable: popup propio de confirmación (reemplaza a confirm() del navegador).
Se muestra con `opened`; llama a `onconfirm` o `oncancel` (también al pulsar el fondo). -->
<script lang="ts">
	import { Dialog, DialogButton } from 'konsta/svelte';

	let {
		opened,
		title = 'Confirmar',
		message,
		confirmLabel = 'Aceptar',
		cancelLabel = 'Cancelar',
		busy = false,
		onconfirm,
		oncancel
	}: {
		opened: boolean;
		title?: string;
		message: string;
		confirmLabel?: string;
		cancelLabel?: string;
		busy?: boolean;
		onconfirm: () => unknown;
		oncancel: () => unknown;
	} = $props();
</script>

{#snippet titleText()}{title}{/snippet}

<!-- El título va como snippet: con un string, Dialog de Konsta llama a `printText`, que no está definido en su build. -->
<Dialog {opened} title={titleText} onBackdropClick={() => !busy && oncancel()}>
	{message}
	{#snippet buttons()}
		<DialogButton class="text-primary-700" onclick={oncancel} disabled={busy}>
			{cancelLabel}
		</DialogButton>
		<DialogButton strong class="text-danger" onclick={onconfirm} disabled={busy}>
			{busy ? 'Borrando…' : confirmLabel}
		</DialogButton>
	{/snippet}
</Dialog>
