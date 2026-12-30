<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/icon.png';
	import type { LayoutProps } from './$types';
	import type { Path } from '$app/types';
	import { App, Page } from 'konsta/svelte';
	import { pwaInfo } from 'virtual:pwa-info';
	import { onMount } from 'svelte';
	import { auth, initAuth, signOut } from '#lib/features/auth/auth.svelte.ts';
	import AppFooter from '#lib/components/shared/AppFooter.svelte';
	import Header from '#lib/components/shared/Header.svelte';
	import UserDialog from '#lib/components/shared/UserDialog.svelte';
	import { getMyProfile, type UserProfile } from '#lib/features/users/users.ts';

	let { children }: LayoutProps = $props();

	// Ítems del menú del header; los de gestión solo con sesión y "Admin" solo para admins.
	const items = $derived([
		{ label: 'Inicio', href: '/' as Path },
		{ label: 'Artículos', href: '/articles' as Path },
		...(auth.session
			? [{ label: 'Administra Artículos', href: `/user/${auth.session.user.id}/articles` as Path }]
			: []),
		...(auth.role === 'admin' ? [{ label: 'Admin', href: '/admin' as Path }] : [])
	]);

	// Iniciales del avatar: nombre y apellido del registro; si faltan, la inicial del email.
	const initials = $derived.by(() => {
		const user = auth.session?.user;
		if (!user) return '';
		const { firstname = '', lastname = '' } = user.user_metadata as Record<string, string>;
		return ((firstname[0] ?? '') + (lastname[0] ?? '') || (user.email?.[0] ?? '?')).toUpperCase();
	});

	// Diálogo con los datos del usuario: el perfil se consulta cada vez que se abre.
	let profileOpen = $state(false);
	let profileLoading = $state(false);
	let profileError = $state('');
	let profile = $state<UserProfile | null>(null);

	async function openProfile() {
		profileOpen = true;
		profileLoading = true;
		profileError = '';
		try {
			profile = await getMyProfile();
		} catch (e) {
			profileError = e instanceof Error ? e.message : 'No se pudo cargar el perfil.';
		} finally {
			profileLoading = false;
		}
	}

	function logout() {
		profileOpen = false;
		void signOut();
	}

	onMount(async () => {
		void initAuth();
		const { registerSW } = await import('virtual:pwa-register');
		registerSW({ immediate: true });
	});
</script>

<svelte:head>
	<link rel="icon" type="image/png" href={favicon} />
	<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
	{#if pwaInfo}
		<!-- eslint-disable-next-line svelte/no-at-html-tags -->
		{@html pwaInfo.webManifest.linkTag}
	{/if}
	<meta name="theme-color" content="#ffffff" />
</svelte:head>

<App theme="material" safeAreas>
	<Page class="!bg-bg">
		<Header {items} {initials} onprofile={openProfile} onlogout={logout} />
		<UserDialog
			opened={profileOpen && !!auth.session}
			loading={profileLoading}
			error={profileError}
			name={[profile?.firstname, profile?.lastname].filter(Boolean).join(' ')}
			email={auth.session?.user.email ?? ''}
			role={profile?.role ?? ''}
			onclose={() => (profileOpen = false)}
			onlogout={logout}
		/>
		{@render children()}
		<AppFooter />
	</Page>
</App>
