<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';
	import { App, Page, Navbar } from 'konsta/svelte';
	import { pwaInfo } from 'virtual:pwa-info';
	import { onMount } from 'svelte';

	let { children }: LayoutProps = $props();

	onMount(async () => {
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
		<Navbar title="Acme" />
		{@render children()}
		<footer class="py-2 text-center text-[10px] opacity-30">v{__APP_VERSION__}</footer>
	</Page>
</App>
