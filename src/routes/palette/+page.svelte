<!-- Ruta /palette: showcase de la paleta de colores (docs/paleta-colores.md). Solo para admins y sin enlaces desde la app: se entra escribiendo la URL.
Las clases de color van completas en cada entrada para que Tailwind las detecte. -->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { auth } from '#lib/features/auth/auth.svelte.ts';
	import Button from '#lib/components/shared/AppButton.svelte';

	// Redirige cuando ya se sabe quién es el usuario: sin sesión a /login, sin rol admin a /.
	$effect(() => {
		if (auth.loading || auth.roleLoading) return;
		if (!auth.session) void goto(resolve('/login'));
		else if (auth.role !== 'admin') void goto(resolve('/'));
	});

	type Swatch = { token: string; hex: string; use: string; bg: string; fg: string };
	const groups: { title: string; swatches: Swatch[] }[] = [
		{
			title: 'Primario (naranja)',
			swatches: [
				{
					token: 'primary-50',
					hex: '#FFF1E8',
					use: 'Fondos suaves, hover, avisos',
					bg: 'bg-primary-50',
					fg: 'text-ink'
				},
				{
					token: 'primary-300',
					hex: '#FFB27A',
					use: 'Bordes de foco, detalles',
					bg: 'bg-primary-300',
					fg: 'text-ink'
				},
				{
					token: 'primary-500',
					hex: '#FF7A1A',
					use: 'Insignias, destacados (texto oscuro)',
					bg: 'bg-primary-500',
					fg: 'text-ink'
				},
				{
					token: 'primary-700',
					hex: '#C2410C',
					use: 'Botón principal (texto blanco), activos',
					bg: 'bg-primary-700',
					fg: 'text-white'
				}
			]
		},
		{
			title: 'Secundario (azul)',
			swatches: [
				{
					token: 'secondary-50',
					hex: '#EAF2FF',
					use: 'Fondo de etiquetas informativas',
					bg: 'bg-secondary-50',
					fg: 'text-ink'
				},
				{
					token: 'secondary-300',
					hex: '#7FB0FF',
					use: 'Bordes, ilustraciones',
					bg: 'bg-secondary-300',
					fg: 'text-ink'
				},
				{
					token: 'secondary-500',
					hex: '#2563EB',
					use: 'Links, botón outline',
					bg: 'bg-secondary-500',
					fg: 'text-white'
				},
				{
					token: 'secondary-700',
					hex: '#1E40AF',
					use: 'Hover de links, texto sobre -50',
					bg: 'bg-secondary-700',
					fg: 'text-white'
				}
			]
		},
		{
			title: 'Terciario (violeta)',
			swatches: [
				{
					token: 'tertiary-50',
					hex: '#F3EEFF',
					use: 'Fondos suaves de detalle',
					bg: 'bg-tertiary-50',
					fg: 'text-ink'
				},
				{
					token: 'tertiary-300',
					hex: '#B79CFF',
					use: 'Ilustraciones, decorativos',
					bg: 'bg-tertiary-300',
					fg: 'text-ink'
				},
				{
					token: 'tertiary-500',
					hex: '#7C3AED',
					use: 'Acentos puntuales',
					bg: 'bg-tertiary-500',
					fg: 'text-white'
				},
				{
					token: 'tertiary-700',
					hex: '#5B21B6',
					use: 'Texto violeta sobre fondo claro',
					bg: 'bg-tertiary-700',
					fg: 'text-white'
				}
			]
		},
		{
			title: 'Neutros',
			swatches: [
				{
					token: 'bg',
					hex: '#FFFFFF',
					use: 'Fondo general de la página',
					bg: 'bg-bg',
					fg: 'text-ink'
				},
				{
					token: 'surface',
					hex: '#FFFFFF',
					use: 'Tarjetas, modales, paneles',
					bg: 'bg-surface',
					fg: 'text-ink'
				},
				{
					token: 'border',
					hex: '#ECE8F2',
					use: 'Bordes y divisores',
					bg: 'bg-border',
					fg: 'text-ink'
				},
				{ token: 'ink', hex: '#1C1730', use: 'Texto principal', bg: 'bg-ink', fg: 'text-white' },
				{
					token: 'ink-muted',
					hex: '#6B6680',
					use: 'Texto secundario',
					bg: 'bg-ink-muted',
					fg: 'text-white'
				}
			]
		},
		{
			title: 'Estados',
			swatches: [
				{
					token: 'danger',
					hex: '#DC2626',
					use: 'Errores y acciones destructivas',
					bg: 'bg-danger',
					fg: 'text-white'
				},
				{
					token: 'success',
					hex: '#15803D',
					use: 'Mensajes de éxito',
					bg: 'bg-success',
					fg: 'text-white'
				}
			]
		}
	];
</script>

{#if auth.role === 'admin'}
	<main class="mx-auto max-w-5xl p-4">
		<h1 class="font-display text-2xl font-semibold">Paleta de colores</h1>
		<p class="mb-6 text-ink-muted">
			Tokens definidos en <code>layout.css</code> (fuente: <code>docs/paleta-colores.md</code>).
		</p>

		{#each groups as group (group.title)}
			<section class="mb-8">
				<h2 class="mb-3 text-lg font-semibold">{group.title}</h2>
				<div class="grid grid-cols-2 gap-3 md:grid-cols-4">
					{#each group.swatches as s (s.token)}
						<div class="overflow-hidden rounded-xl border border-border bg-surface">
							<div class="flex h-20 items-end p-2 text-sm font-medium {s.bg} {s.fg}">{s.token}</div>
							<div class="p-2 text-xs">
								<div class="font-mono">{s.hex}</div>
								<div class="text-ink-muted">{s.use}</div>
							</div>
						</div>
					{/each}
				</div>
			</section>
		{/each}

		<section class="mb-8">
			<h2 class="mb-3 text-lg font-semibold">Ejemplos de uso</h2>
			<div class="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-surface p-4">
				<Button class="w-auto">Botón</Button>
				<Button class="w-auto" tonal>Tonal</Button>
				<Button class="w-auto" outline>Outline</Button>
				<Button class="w-auto" clear>Clear</Button>
				<span class="bg-primary-500 rounded-full px-2.5 py-0.5 text-xs font-medium text-ink">
					Nuevo
				</span>
				<span class="rounded-full bg-secondary-50 px-2.5 py-0.5 text-xs text-secondary-700">
					Etiqueta
				</span>
				<a class="text-secondary-500 hover:text-secondary-700 hover:underline" href={resolve('/')}>
					Link
				</a>
				<span class="text-danger">Error</span>
				<span class="text-success">Éxito</span>
				<div class="h-1.5 w-40 rounded bg-primary-50">
					<div class="h-1.5 w-3/5 rounded bg-primary-500"></div>
				</div>
			</div>
		</section>
	</main>
{/if}
