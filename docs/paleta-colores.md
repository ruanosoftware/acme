# Paleta de colores de la aplicación

Instrucciones para el agente: usá exclusivamente estos colores en la interfaz. No inventes colores nuevos ni uses los colores por defecto de Tailwind (`violet-*`, `blue-*`, `orange-*`, `gray-*`). Usá siempre los tokens definidos abajo.

## Concepto

Paleta viva pero agradable, con tres colores con roles claros:

- **Naranja (primario):** identidad de la marca, acciones principales, estados activos y seleccionados, insignias, destacados, barras de progreso.
- **Azul (secundario):** links, acciones secundarias, información, etiquetas informativas.
- **Violeta (terciario):** detalles y acentos puntuales; úsalo poco.
- **Neutros:** fondos, bordes y texto.

## Colores

| Token | Hex | Uso |
|---|---|---|
| `primary-50` | `#FFF1E8` | Fondos suaves, hover de filas, avisos y destacados suaves, pista de barras de progreso |
| `primary-300` | `#FFB27A` | Bordes de foco, ilustraciones, detalles decorativos |
| `primary-500` | `#FF7A1A` | Insignias, destacados, progreso, elementos activos (siempre con texto oscuro) |
| `primary-700` | `#C2410C` | Botón principal (texto blanco), hover y pressed, texto naranja sobre fondo claro |
| `secondary-50` | `#EAF2FF` | Fondo de etiquetas y mensajes informativos |
| `secondary-300` | `#7FB0FF` | Bordes, ilustraciones |
| `secondary-500` | `#2563EB` | Links, botón secundario (outline), íconos informativos |
| `secondary-700` | `#1E40AF` | Hover de links, texto azul sobre fondo `secondary-50` |
| `tertiary-50` | `#F3EEFF` | Fondos suaves de detalle |
| `tertiary-300` | `#B79CFF` | Ilustraciones, detalles decorativos |
| `tertiary-500` | `#7C3AED` | Acentos puntuales |
| `tertiary-700` | `#5B21B6` | Texto violeta sobre fondo claro |
| `bg` | `#FFFFFF` | Fondo general de la página |
| `surface` | `#FFFFFF` | Tarjetas, modales, paneles |
| `border` | `#ECE8F2` | Bordes y divisores |
| `ink` | `#1C1730` | Texto principal (en lugar de negro puro) |
| `ink-muted` | `#6B6680` | Texto secundario, descripciones, metadatos |

## Reglas de uso

1. **Proporción 60-30-10:** ~60% neutros (fondo y superficies), ~30% naranja y azul, ~10% violeta.
2. **Una sola acción principal por vista** en `primary-700` (naranja). Las demás acciones van en outline azul (`secondary-500`) o como botones neutros.
3. **El violeta no es para todo:** no lo uses para botones comunes, fondos grandes ni texto largo.
4. **Texto:** usá `ink` para el texto principal y `ink-muted` para el secundario. Nunca `#000000`.
5. **Texto sobre fondos de color claro** (`*-50`): usá el tono 700 del mismo color (ej. etiqueta con fondo `secondary-50` y texto `secondary-700`).

## Contraste (accesibilidad)

- `primary-700`, `secondary-500`, `secondary-700`, `tertiary-500` y `tertiary-700` → texto **blanco** OK.
- `primary-500` (`#FF7A1A`) → texto blanco **NO** cumple contraste. Usar texto `ink` (`#1C1730`).
- Los tonos 50 y 300 → siempre texto oscuro (`ink` o el 700 del mismo color).

## Tailwind CSS v4 (`app.css`)

```css
@import "tailwindcss";

@theme {
  --color-primary-50: #FFF1E8;
  --color-primary-300: #FFB27A;
  --color-primary-500: #FF7A1A;
  --color-primary-700: #C2410C;

  --color-secondary-50: #EAF2FF;
  --color-secondary-300: #7FB0FF;
  --color-secondary-500: #2563EB;
  --color-secondary-700: #1E40AF;

  --color-tertiary-50: #F3EEFF;
  --color-tertiary-300: #B79CFF;
  --color-tertiary-500: #7C3AED;
  --color-tertiary-700: #5B21B6;

  --color-bg: #FFFFFF;
  --color-surface: #FFFFFF;
  --color-border: #ECE8F2;
  --color-ink: #1C1730;
  --color-ink-muted: #6B6680;
}
```

## CSS puro (variables, si no se usa Tailwind)

```css
:root {
  --primary-50: #FFF1E8;   --primary-300: #FFB27A;
  --primary-500: #FF7A1A;  --primary-700: #C2410C;
  --secondary-50: #EAF2FF; --secondary-300: #7FB0FF;
  --secondary-500: #2563EB; --secondary-700: #1E40AF;
  --tertiary-50: #F3EEFF;  --tertiary-300: #B79CFF;
  --tertiary-500: #7C3AED; --tertiary-700: #5B21B6;
  --bg: #FFFFFF; --surface: #FFFFFF; --border: #ECE8F2;
  --ink: #1C1730; --ink-muted: #6B6680;
}
```

## Ejemplos de componentes (Tailwind)

```html
<!-- Página -->
<body class="bg-bg text-ink">

<!-- Tarjeta -->
<div class="bg-surface border border-border rounded-xl p-5">
  <h3 class="text-ink font-medium">Título</h3>
  <p class="text-ink-muted text-sm">Descripción</p>
</div>

<!-- Botón principal -->
<button class="bg-primary-700 hover:bg-primary-500 hover:text-ink text-white rounded-lg px-4 py-2 focus-visible:ring-2 focus-visible:ring-primary-300">
  Continuar
</button>

<!-- Botón secundario -->
<button class="border border-secondary-500 text-secondary-500 hover:bg-secondary-50 rounded-lg px-4 py-2">
  Detalles
</button>

<!-- Link -->
<a class="text-secondary-500 hover:text-secondary-700 underline-offset-2 hover:underline">Ver más</a>

<!-- Insignia destacada -->
<span class="bg-primary-500 text-ink text-xs font-medium rounded-full px-2.5 py-0.5">Nuevo</span>

<!-- Etiqueta informativa -->
<span class="bg-secondary-50 text-secondary-700 text-xs rounded-full px-2.5 py-0.5">Frontend</span>

<!-- Barra de progreso -->
<div class="h-1.5 bg-primary-50 rounded">
  <div class="h-1.5 bg-primary-500 rounded" style="width: 62%"></div>
</div>
```

## Estados semánticos

Para éxito, error y advertencia, no reutilices estos colores de marca. Si hacen falta, agregá tokens aparte (por ejemplo un verde para éxito y un rojo para error). El naranja primario no debe usarse como color de "advertencia" para no confundir significados.
