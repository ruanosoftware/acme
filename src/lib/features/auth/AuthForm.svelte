<!-- Slice auth: formulario único con modos login / registro / recuperar contraseña / nueva contraseña. -->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { Block, BlockTitle, List, ListInput } from 'konsta/svelte';
	import Button from '#lib/components/shared/AppButton.svelte';
	import { auth, sendPasswordReset, signIn, signUp, updatePassword } from './auth.svelte';

	type Mode = 'login' | 'register' | 'forgot';

	let mode = $state<Mode>('login');
	let firstname = $state('');
	let lastname = $state('');
	let email = $state('');
	let password = $state('');
	let busy = $state(false);
	let error = $state('');
	let info = $state('');

	const titles: Record<Mode, string> = {
		login: 'Iniciar sesión',
		register: 'Crear cuenta',
		forgot: 'Recuperar contraseña'
	};

	function setMode(m: Mode) {
		mode = m;
		error = info = '';
	}

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		busy = true;
		error = info = '';
		try {
			if (auth.recovering) {
				await updatePassword(password);
				await goto(resolve('/'));
			} else if (mode === 'login') {
				await signIn(email, password);
				await goto(resolve('/'));
			} else if (mode === 'register') {
				const needsConfirm = await signUp(email, password, { firstname, lastname });
				if (needsConfirm) info = 'Revisa tu email para confirmar la cuenta.';
				else await goto(resolve('/'));
			} else {
				await sendPasswordReset(email);
				info = 'Te enviamos un email para restablecer la contraseña.';
			}
		} catch (err) {
			error = err instanceof Error ? err.message : 'Error inesperado';
		} finally {
			busy = false;
		}
	}
</script>

<form onsubmit={submit} class="mx-auto w-full max-w-md">
	<BlockTitle>{auth.recovering ? 'Nueva contraseña' : titles[mode]}</BlockTitle>
	<List strongIos insetIos>
		{#if mode === 'register' && !auth.recovering}
			<ListInput
				label="Nombre"
				type="text"
				bind:value={firstname}
				required
				autocomplete="given-name"
			/>
			<ListInput
				label="Apellido"
				type="text"
				bind:value={lastname}
				required
				autocomplete="family-name"
			/>
		{/if}
		{#if !auth.recovering}
			<ListInput label="Email" type="email" bind:value={email} required autocomplete="email" />
		{/if}
		{#if auth.recovering || mode !== 'forgot'}
			<ListInput
				label={auth.recovering ? 'Nueva contraseña' : 'Contraseña'}
				type="password"
				bind:value={password}
				required
				minlength={6}
				autocomplete={mode === 'login' && !auth.recovering ? 'current-password' : 'new-password'}
			/>
		{/if}
	</List>

	{#if error}<Block class="text-danger">{error}</Block>{/if}
	{#if info}<Block class="text-success">{info}</Block>{/if}

	<Block>
		<Button type="submit" disabled={busy}>
			{auth.recovering ? 'Guardar contraseña' : titles[mode]}
		</Button>
	</Block>

	{#if !auth.recovering}
		<Block class="flex flex-col gap-2 text-sm">
			{#if mode !== 'login'}
				<Button type="button" clear onclick={() => setMode('login')}>Ya tengo cuenta</Button>
			{/if}
			{#if mode !== 'register'}
				<Button type="button" clear onclick={() => setMode('register')}>Crear cuenta</Button>
			{/if}
			{#if mode !== 'forgot'}
				<Button type="button" clear onclick={() => setMode('forgot')}>Olvidé mi contraseña</Button>
			{/if}
		</Block>
	{/if}
</form>
