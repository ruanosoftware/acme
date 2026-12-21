# Header de la aplicación — especificación

Instrucciones para el agente: implementá el header usando el componente `Header.svelte` que viene con este archivo, para SvelteKit con Svelte 5 (runes) y Tailwind CSS v4. Usá los tokens de color de `paleta-colores.md` y no colores por defecto de Tailwind.

## Requisitos previos

1. En `app.css` tienen que estar los tokens de `paleta-colores.md` (bloque `@theme`).
2. Agregá también el token de fuente para títulos y la fuente de cuerpo:

```css
@theme {
  --font-sans: "Inter", system-ui, sans-serif;
  --font-display: "Space Grotesk", "Inter", sans-serif;
}
```

3. Cargá las fuentes, por ejemplo en `src/app.html`:

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Space+Grotesk:wght@600&display=swap" rel="stylesheet">
```

(O instalarlas con `@fontsource/inter` y `@fontsource/space-grotesk` si preferís no depender de Google.)

4. Copiá `Header.svelte` a `src/lib/components/Header.svelte`.

## Uso

```svelte
<!-- src/routes/+layout.svelte -->
<script lang="ts">
  import Header from '$lib/components/Header.svelte';
  import { page } from '$app/state';
  let { children } = $props();

  const items = [
    { id: 'inicio', label: 'Inicio', href: '/' },
    { id: 'proyectos', label: 'Proyectos', href: '/proyectos' },
    { id: 'mensajes', label: 'Mensajes', href: '/mensajes', badge: 2 },
    { id: 'equipo', label: 'Equipo', href: '/equipo' },
    { id: 'ajustes', label: 'Ajustes', href: '/ajustes' }
  ];

  // El ítem activo sale de la ruta actual
  let active = $derived(
    items.find((i) => (i.href === '/' ? page.url.pathname === '/' : page.url.pathname.startsWith(i.href)))?.id ?? ''
  );
</script>

<div class="min-h-dvh bg-bg text-ink font-sans">
  <Header appName="Tu app" initials="RU" notifications={3} {items} {active} oncreate={() => {/* abrir modal, navegar, etc. */}} />
  <main>{@render children()}</main>
</div>
```

## Props

| Prop | Tipo | Default | Descripción |
|---|---|---|---|
| `appName` | `string` | `'Tu app'` | Nombre que aparece junto al ícono |
| `initials` | `string` | `'RU'` | Iniciales del avatar |
| `notifications` | `number` | `0` | Cantidad de notificaciones nuevas. Si es 0 no se muestra insignia |
| `items` | `NavItem[]` | 5 ítems de ejemplo | `{ id, label, href, badge? }` |
| `active` | `string` (bindable) | `'inicio'` | `id` del ítem activo |
| `oncreate` | `() => void` | no-op | Acción del botón "Crear" |

## Diseño

### Escritorio (≥ 768 px, breakpoint `md`)
- Alto 72 px, fondo `surface` (blanco), borde inferior `border`, `sticky top-0`.
- **Izquierda:** botón hamburguesa (44×44, radio 12 px, ícono violeta 700) + ícono de la app (36 px) + nombre en Space Grotesk 20 px semibold.
- **Centro:** buscador de hasta 440 px de ancho, fondo `bg`, borde `border`, con indicador `Ctrl K` (el atajo enfoca el campo; también funciona `Cmd K` en Mac).
- **Derecha:** campana con insignia naranja (`accent-500`, texto `ink`), botón "Crear" violeta (`primary-500`, hover `primary-700`) y avatar circular azul claro (`secondary-50` con texto `secondary-700`).
- **Menú:** desplegable flotante de 280 px bajo la hamburguesa (top 84 px, left 24 px), radio 16 px, borde y sombra suave.

### Móvil (< 768 px)
- Alto 64 px. Se ocultan el buscador, la campana y "Crear".
- Derecha: ícono de búsqueda + avatar con un punto naranja si hay notificaciones.
- **Menú:** panel lateral de 300 px a alto completo bajo el header, con overlay `ink` al 35% que cierra al tocarlo. El botón "Crear" va al pie del panel.

### Ícono de la app
Cuadrado de esquinas redondeadas (radio 10 de 36) en `primary-500`, con una "M" blanca de trazo redondeado y un punto `accent-500` con borde blanco en la esquina superior derecha. Está como SVG inline en el componente; reemplazalo por el logo real si existe.

### Hamburguesa
Tres líneas: la del medio más corta (`M4 7h16 M4 12h11 M4 17h16`). Al abrir se convierte en una X y el botón toma fondo `primary-50`.

### Ítems del menú
- Alto 44 px (escritorio) / 48 px (móvil), radio 10–12 px.
- Activo: fondo `primary-50`, texto `primary-700` semibold, punto `primary-500` a la izquierda, `aria-current="page"`.
- Hover: fondo `primary-50`.
- Contador: píldora `accent-50` con texto `accent-700`.
- Al final, link "Ayuda y soporte" en `secondary-500`.

## Comportamiento y accesibilidad
- La hamburguesa tiene `aria-expanded`, `aria-controls="menu-principal"` y su `aria-label` cambia entre "Abrir menú" y "Cerrar menú".
- `Escape` cierra el menú. Elegir un ítem también lo cierra.
- Todos los botones de solo ícono llevan `aria-label`; los SVG decorativos, `aria-hidden="true"`.
- Áreas táctiles de al menos 44 px.
- Foco visible con anillo `primary-300`.

## Pendiente de definir
- Los ítems del menú y sus rutas reales.
- Qué hace "Crear" (`oncreate`).
- Menú del avatar (perfil, cerrar sesión) y panel de notificaciones: no están incluidos.
- Buscador en móvil: hoy el ícono no hace nada; definir si abre una barra o una pantalla de búsqueda.
