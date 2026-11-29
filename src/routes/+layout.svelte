<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';
	import { App, Page, Navbar } from 'konsta/svelte';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<App theme="material" safeAreas>
	<Page>
		<Navbar title="Acme" />
		{@render children()}
	</Page>
</App>
