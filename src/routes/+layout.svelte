<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';
	import type { Path } from '$app/types';
	import { App, Page, Navbar, Link } from 'konsta/svelte';
	import { pwaInfo } from 'virtual:pwa-info';
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { auth, initAuth, signOut } from '#lib/features/auth/auth.svelte.ts';
	import AppFooter from '#lib/components/shared/AppFooter.svelte';
	import HeaderMenu from '#lib/components/shared/HeaderMenu.svelte';

	let { children }: LayoutProps = $props();

	// Header con el color principal del tema y texto blanco. Konsta 5.6 lee la prop `color` como objeto en tiempo de ejecución
	// pero la tipa como string, de ahí el cast.
	const navbarColors = {
		bgMaterial: 'bg-brand-primary',
		bgIos: 'bg-brand-primary',
		textMaterial: 'text-white',
		textIos: 'text-white'
	} as unknown as string;

	onMount(async () => {
		void initAuth();
		const { registerSW } = await import('virtual:pwa-register');
		registerSW({ immediate: true });
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	{#if pwaInfo}
		<!-- eslint-disable-next-line svelte/no-at-html-tags -->
		{@html pwaInfo.webManifest.linkTag}
	{/if}
	<meta name="theme-color" content="#ffffff" />
</svelte:head>

<App theme="material" safeAreas>
	<Page>
		<Navbar color={navbarColors}>
			{#snippet title()}
				<a href={resolve('/')}>Acme</a>
			{/snippet}
			{#snippet right()}
				{#if auth.session}
					<HeaderMenu
						items={[
							{
								label: 'Administra Artículos',
								href: `user/${auth.session.user.id}/article` as Path
							},
							...(auth.role === 'admin' ? [{ label: 'Admin', href: 'admin' as Path }] : [])
						]}
						onlogout={() => signOut()}
					/>
				{:else if !auth.loading}
					<Link href="/login">Entrar</Link>
				{/if}
			{/snippet}
		</Navbar>
		{@render children()}
		<AppFooter />
	</Page>
</App>
