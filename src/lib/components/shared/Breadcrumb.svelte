<!-- Breadcrumb reutilizable. Recibe `items` ({ label, href? }) con href ya resuelto (resolve()); el último ítem (o cualquiera sin href) se muestra como texto sin enlace. -->
<script lang="ts">
	let { items }: { items: { label: string; href?: string }[] } = $props();
</script>

<nav aria-label="Breadcrumb" class="mb-3 text-sm text-gray-500">
	<ol class="flex flex-wrap items-center gap-1">
		{#each items as item, i (i)}
			<li class="flex items-center gap-1">
				{#if item.href && i < items.length - 1}
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- el href ya llega resuelto desde la página -->
					<a href={item.href} class="hover:underline">{item.label}</a>
					<span aria-hidden="true">›</span>
				{:else}
					<span aria-current="page" class="text-gray-900">{item.label}</span>
				{/if}
			</li>
		{/each}
	</ol>
</nav>
